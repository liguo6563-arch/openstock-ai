import { MovementType, Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.organizationId;
  if (!process.env.DATABASE_URL || !orgId) {
    return NextResponse.json({ error: "Database is not configured. Set DATABASE_URL and OPENSTOCK_ORGANIZATION_ID." }, { status: 503 });
  }
  try {
    const movements = await prisma.stockMovement.findMany({
      where: { organizationId: orgId },
      include: { product: { select: { sku: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 500
    });
    return NextResponse.json({ movements });
  } catch {
    return NextResponse.json({ error: "Unable to load stock movements." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role === "VIEWER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const orgId = session.organizationId;
  if (!process.env.DATABASE_URL || !orgId) {
    return NextResponse.json({ error: "Database is not configured. Set DATABASE_URL and OPENSTOCK_ORGANIZATION_ID." }, { status: 503 });
  }
  try {
    const body = await request.json();
    const productId = typeof body.productId === "string" ? body.productId : "";
    const quantity = Number(body.quantity);
    const unitPrice = Number(body.unitPrice);
    const allowedTypes: string[] = [MovementType.PURCHASE, MovementType.SALE, MovementType.ADJUSTMENT_IN, MovementType.ADJUSTMENT_OUT];
    const type = typeof body.type === "string" && allowedTypes.includes(body.type) ? body.type as MovementType : null;

    if (!productId || !type || !Number.isSafeInteger(quantity) || quantity <= 0 ||
        !Number.isFinite(unitPrice) || unitPrice < 0) {
      return NextResponse.json({ error: "Invalid product, movement type, quantity, or unit price." }, { status: 400 });
    }

    const result = await prisma.$transaction(async tx => {
      const product = await tx.product.findFirst({
        where: { id: productId, organizationId: orgId, active: true }
      });
      if (!product) throw new Error("PRODUCT_NOT_FOUND");

      const incoming = type === MovementType.PURCHASE || type === MovementType.ADJUSTMENT_IN;
      const outgoing = type === MovementType.SALE || type === MovementType.ADJUSTMENT_OUT;
      const nextStock = product.stock + (incoming ? quantity : -quantity);
      if (outgoing && nextStock < 0) throw new Error("INSUFFICIENT_STOCK");

      const updated = await tx.product.update({
        where: { id: product.id },
        data: {
          stock: nextStock,
          ...(type === MovementType.PURCHASE ? { cost: new Prisma.Decimal(unitPrice) } : {})
        }
      });
      const movement = await tx.stockMovement.create({
        data: {
          organizationId: orgId,
          productId: product.id,
          type,
          quantity,
          unitPrice: new Prisma.Decimal(unitPrice),
          amount: new Prisma.Decimal(unitPrice).mul(quantity),
          stockBefore: product.stock,
          stockAfter: updated.stock,
          note: typeof body.note === "string" ? body.note.slice(0, 500) : null
        }
      });
      return { product: updated, movement };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json({ error: "Product not found in this organization." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") {
      return NextResponse.json({ error: "Insufficient stock for this outgoing movement." }, { status: 409 });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return NextResponse.json({ error: "Concurrent stock update detected. Please retry." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to record stock movement." }, { status: 500 });
  }
}