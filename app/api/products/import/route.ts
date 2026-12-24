import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field.length === 0) quoted = true;
    else if (c === ",") { row.push(field.trim()); field = ""; }
    else if (c === "\n") { row.push(field.trim()); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (quoted) throw new Error("CSV 存在未闭合的引号。");
  if (field.length || row.length) { row.push(field.trim()); rows.push(row); }
  return rows.filter(r => r.some(v => v.length));
}

export async function POST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role === "VIEWER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = await request.json();
    if (typeof body.csv !== "string" || body.csv.length > 2_000_000)
      return NextResponse.json({ error: "请提供不超过 2MB 的 CSV 文本。" }, { status: 400 });
    const rows = parseCsv(body.csv.replace(/^\uFEFF/, ""));
    if (rows.length < 2) return NextResponse.json({ error: "文件没有可导入的数据行。" }, { status: 400 });
    if (rows.length > 501) return NextResponse.json({ error: "单次最多导入 500 条商品。" }, { status: 400 });
    const headers = rows[0].map(h => h.toLowerCase());
    const index = (...names: string[]) => headers.findIndex(h => names.includes(h));
    const skuI = index("商品编号","sku","code");
    const nameI = index("商品名称","name","product");
    const categoryI = index("分类","category");
    const costI = index("成本价","cost");
    const priceI = index("销售价","price");
    const stockI = index("库存","stock");
    const minI = index("预警值","minstock","min_stock");
    if (skuI < 0 || nameI < 0) return NextResponse.json({ error: "表头必须包含商品编号（SKU）和商品名称。" }, { status: 400 });

    const parsed = rows.slice(1).map((r, i) => {
      const sku = (r[skuI] || "").trim(), name = (r[nameI] || "").trim();
      const cost = costI < 0 ? 0 : Number(r[costI] || 0);
      const price = priceI < 0 ? 0 : Number(r[priceI] || 0);
      const stock = stockI < 0 ? 0 : Number(r[stockI] || 0);
      const minStock = minI < 0 ? 0 : Number(r[minI] || 0);
      const errors: string[] = [];
      if (!sku || sku.length > 80) errors.push("商品编号必填且不超过80字符");
      if (!name || name.length > 160) errors.push("商品名称必填且不超过160字符");
      if (![cost,price].every(v => Number.isFinite(v) && v >= 0)) errors.push("价格必须是非负数字");
      if (![stock,minStock].every(v => Number.isSafeInteger(v) && v >= 0)) errors.push("库存和预警值必须是非负整数");
      return { row: i + 2, sku, name, category: categoryI < 0 ? "其他" : (r[categoryI] || "其他"), cost, price, stock, minStock, errors };
    });
    const seen = new Set<string>();
    for (const item of parsed) {
      if (seen.has(item.sku)) item.errors.push("文件内商品编号重复");
      seen.add(item.sku);
    }
    const existing = await prisma.product.findMany({
      where: { organizationId: session.organizationId, sku: { in: parsed.map(p => p.sku) } },
      select: { sku: true }
    });
    const existingSkus = new Set(existing.map(p => p.sku));
    for (const item of parsed) if (existingSkus.has(item.sku)) item.errors.push("系统中已存在该商品编号");
    const invalid = parsed.filter(p => p.errors.length);
    if (invalid.length) return NextResponse.json({
      imported: 0, rejected: invalid.length,
      errors: invalid.map(p => ({ row: p.row, sku: p.sku, errors: p.errors })),
      message: "发现错误，未导入任何数据。请修正后重新上传。"
    }, { status: 422 });

    await prisma.$transaction(async tx => {
      for (const item of parsed) {
        const product = await tx.product.create({
          data: { organizationId: session.organizationId, sku: item.sku, name: item.name,
            category: item.category || "其他", cost: item.cost, price: item.price,
            stock: item.stock, minStock: item.minStock }
        });
        if (item.stock > 0) await tx.stockMovement.create({
          data: { organizationId: session.organizationId, productId: product.id,
            type: "ADJUSTMENT_IN", quantity: item.stock, unitPrice: new Prisma.Decimal(item.cost),
            amount: new Prisma.Decimal(item.cost).mul(item.stock), stockBefore: 0,
            stockAfter: item.stock, note: "CSV 批量导入初始库存" }
        });
      }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ imported: parsed.length, rejected: 0 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("CSV")) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "导入失败，数据库未接受本批数据。" }, { status: 500 });
  }
}
