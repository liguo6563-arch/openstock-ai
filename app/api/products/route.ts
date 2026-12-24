import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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
    const products = await prisma.product.findMany({
      where: { organizationId: orgId, active: true },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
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
    const sku = typeof body.sku === "string" ? body.sku.trim() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "其他";
    const cost = Number(body.cost ?? 0);
    const price = Number(body.price ?? 0);
    const stock = Number(body.stock ?? 0);
    const minStock = Number(body.minStock ?? 0);

    if (!sku || !name || sku.length > 80 || name.length > 160) {
      return NextResponse.json({ error: "SKU and product name are required (maximum 80 and 160 characters)." }, { status: 400 });
    }
    if (![cost, price].every(v => Number.isFinite(v) && v >= 0) ||
        ![stock, minStock].every(v => Number.isSafeInteger(v) && v >= 0)) {
      return NextResponse.json({ error: "Prices must be non-negative numbers and stock values must be non-negative integers." }, { status: 400 });
    }
    const product = await prisma.$transaction(async tx => {
      const created = await tx.product.create({
        data: { organizationId: orgId, sku, name, category, cost, price, stock: 0, minStock }
      });
      if (stock > 0) {
        await tx.stockMovement.create({
          data: {
            organizationId: orgId,
            productId: created.id,
            type: "ADJUSTMENT_IN",
            quantity: stock,
            unitPrice: cost,
            amount: new Prisma.Decimal(cost).mul(stock),
            stockBefore: 0,
            stockAfter: stock,
            note: "商品建档初始库存"
          }
        });
        return tx.product.update({ where: { id: created.id }, data: { stock } });
      }
      return created;
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "This SKU already exists in the organization." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
  }
}