import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function authorize(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (session.role === "VIEWER") return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { session };
}

export async function PATCH(request: NextRequest, context: Context) {
  const auth = await authorize(request);
  if (!auth.session) return auth.response;
  const { id } = await context.params;
  try {
    const body = await request.json();
    const data: {
      sku?: string; name?: string; category?: string;
      cost?: number; price?: number; minStock?: number;
    } = {};

    if (body.sku !== undefined) {
      if (typeof body.sku !== "string" || !body.sku.trim() || body.sku.trim().length > 80)
        return NextResponse.json({ error: "SKU must be 1–80 characters." }, { status: 400 });
      data.sku = body.sku.trim();
    }
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 160)
        return NextResponse.json({ error: "Product name must be 1–160 characters." }, { status: 400 });
      data.name = body.name.trim();
    }
    if (body.category !== undefined) {
      if (typeof body.category !== "string" || body.category.trim().length > 80)
        return NextResponse.json({ error: "Invalid product category." }, { status: 400 });
      data.category = body.category.trim() || "其他";
    }
    for (const field of ["cost", "price"] as const) {
      if (body[field] !== undefined) {
        const value = Number(body[field]);
        if (!Number.isFinite(value) || value < 0 || value > 9999999999)
          return NextResponse.json({ error: field + " must be a valid non-negative amount." }, { status: 400 });
        data[field] = value;
      }
    }
    if (body.minStock !== undefined) {
      const value = Number(body.minStock);
      if (!Number.isSafeInteger(value) || value < 0)
        return NextResponse.json({ error: "minStock must be a non-negative integer." }, { status: 400 });
      data.minStock = value;
    }
    if (Object.keys(data).length === 0)
      return NextResponse.json({ error: "No editable fields supplied." }, { status: 400 });

    const existing = await prisma.product.findFirst({
      where: { id, organizationId: auth.session.organizationId, active: true },
      select: { id: true }
    });
    if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const product = await prisma.product.update({
      where: { id: existing.id },
      data
    });
    return NextResponse.json({ product });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002")
      return NextResponse.json({ error: "This SKU already exists in the organization." }, { status: 409 });
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  const auth = await authorize(request);
  if (!auth.session) return auth.response;
  const { id } = await context.params;
  try {
    const result = await prisma.product.updateMany({
      where: { id, organizationId: auth.session.organizationId, active: true },
      data: { active: false }
    });
    if (result.count === 0)
      return NextResponse.json({ error: "Product not found or already archived." }, { status: 404 });
    return NextResponse.json({ success: true, archived: true });
  } catch {
    return NextResponse.json({ error: "Unable to archive product." }, { status: 500 });
  }
}
