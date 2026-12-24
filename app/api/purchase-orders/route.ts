import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PURCHASE = true;

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const orders = await prisma.purchaseOrder.findMany({
      where:{organizationId:session.organizationId},
      include:{supplier:{select:{id:true,name:true}},lines:{include:{product:{select:{sku:true,name:true}}}}},
      orderBy:{createdAt:"desc"},take:200
    });
    return NextResponse.json({orders});
  } catch { return NextResponse.json({error:"Unable to load orders."},{status:500}); }
}

export async function POST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({error:"Unauthorized"},{status:401});
  if (session.role === "VIEWER") return NextResponse.json({error:"Forbidden"},{status:403});
  try {
    const body = await request.json();
    const partyId = typeof body.supplierId === "string" ? body.supplierId : null;
    if (!Array.isArray(body.lines) || body.lines.length < 1 || body.lines.length > 100)
      return NextResponse.json({error:"订单必须包含 1 至 100 条商品明细。"},{status:400});
    const lines = body.lines.map((line: any) => ({
      productId: typeof line.productId === "string" ? line.productId : "",
      quantity: Number(line.quantity), unitPrice: Number(line.unitPrice)
    }));
    if (lines.some((line: any) => !line.productId || !Number.isSafeInteger(line.quantity) || line.quantity < 1 ||
      !Number.isFinite(line.unitPrice) || line.unitPrice < 0))
      return NextResponse.json({error:"商品、数量或单价格式无效。"},{status:400});
    if (new Set(lines.map((line: any) => line.productId)).size !== lines.length)
      return NextResponse.json({error:"同一订单中不能重复添加同一商品，请合并数量。"},{status:400});
    const orderNo = "PO-" + new Date().toISOString().replace(/[-:TZ.]/g,"").slice(0,14) + "-" + crypto.randomUUID().slice(0,8).toUpperCase();
    const order = await prisma.$transaction(async tx => {
      if (partyId) {
        const party = await tx.supplier.findFirst({where:{id:partyId,organizationId:session.organizationId,active:true},select:{id:true}});
        if (!party) throw new Error("PARTY_NOT_FOUND");
      }
      const productIds = [...new Set(lines.map((line: any) => line.productId))];
      const products = await tx.product.findMany({where:{id:{in:productIds},organizationId:session.organizationId,active:true}});
      if (products.length !== productIds.length) throw new Error("PRODUCT_NOT_FOUND");
      const productMap = new Map(products.map(p => [p.id,p]));
      const total = lines.reduce((sum: Prisma.Decimal,line: any) => sum.add(new Prisma.Decimal(line.unitPrice).mul(line.quantity)),new Prisma.Decimal(0));
      const created = await tx.purchaseOrder.create({
        data:{organizationId:session.organizationId,supplierId:partyId,orderNo,status:"COMPLETED",total,
          note:typeof body.note === "string" ? body.note.slice(0,500) : null,
          lines:{create:lines.map((line: any)=>({productId:line.productId,quantity:line.quantity,unitPrice:new Prisma.Decimal(line.unitPrice),amount:new Prisma.Decimal(line.unitPrice).mul(line.quantity)}))}
        }
      });
      for (const line of lines) {
        const product = productMap.get(line.productId)!;
        const incoming = PURCHASE;
        const nextStock = product.stock + (incoming ? line.quantity : -line.quantity);
        if (!incoming && nextStock < 0) throw new Error("INSUFFICIENT_STOCK");
        const updated = await tx.product.update({where:{id:product.id},data:{stock:nextStock,...(incoming?{cost:new Prisma.Decimal(line.unitPrice)}:{})}});
        await tx.stockMovement.create({data:{
          organizationId:session.organizationId,productId:product.id,type:incoming?"PURCHASE":"SALE",
          quantity:line.quantity,unitPrice:new Prisma.Decimal(line.unitPrice),
          amount:new Prisma.Decimal(line.unitPrice).mul(line.quantity),
          stockBefore:product.stock,stockAfter:updated.stock,note:"订单 " + orderNo
        }});
        product.stock = updated.stock;
      }
      return tx.purchaseOrder.findUnique({
        where:{id:created.id},include:{supplier:{select:{id:true,name:true}},lines:{include:{product:{select:{sku:true,name:true}}}}}
      });
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    return NextResponse.json({order},{status:201});
  } catch(error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "PARTY_NOT_FOUND") return NextResponse.json({error:"客户或供应商不存在。"},{status:404});
    if (message === "PRODUCT_NOT_FOUND") return NextResponse.json({error:"订单中包含不存在或已停用的商品。"},{status:404});
    if (message === "INSUFFICIENT_STOCK") return NextResponse.json({error:"销售订单库存不足，未创建订单。"},{status:409});
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034")
      return NextResponse.json({error:"库存并发冲突，请刷新后重试。"},{status:409});
    return NextResponse.json({error:"无法创建订单。"},{status:500});
  }
}
