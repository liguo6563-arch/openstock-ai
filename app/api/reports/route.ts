import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({error:"Unauthorized"},{status:401});
  const now = new Date();
  const fromParam = request.nextUrl.searchParams.get("from");
  const toParam = request.nextUrl.searchParams.get("to");
  const from = fromParam ? new Date(fromParam) : new Date(now.getFullYear(),now.getMonth(),1);
  const to = toParam ? new Date(toParam) : now;
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from > to)
    return NextResponse.json({error:"Invalid report date range."},{status:400});
  try {
    const [products,movements] = await Promise.all([
      prisma.product.findMany({where:{organizationId:session.organizationId,active:true},select:{id:true,stock:true,cost:true,minStock:true}}),
      prisma.stockMovement.findMany({where:{organizationId:session.organizationId,createdAt:{gte:from,lte:to}},select:{type:true,quantity:true,unitPrice:true,amount:true,productId:true}})
    ]);
    const sales = movements.filter(m=>m.type==="SALE");
    const purchases = movements.filter(m=>m.type==="PURCHASE");
    const adjustmentsIn = movements.filter(m=>m.type==="ADJUSTMENT_IN");
    const adjustmentsOut = movements.filter(m=>m.type==="ADJUSTMENT_OUT");
    const sum = (items: typeof movements) => items.reduce((n,m)=>n.add(m.amount),new Prisma.Decimal(0));
    const productCost = new Map(products.map(p=>[p.id,p.cost]));
    const revenue = sum(sales);
    const estimatedCogs = sales.reduce((n,m)=>n.add(new Prisma.Decimal(productCost.get(m.productId) ?? 0).mul(m.quantity)),new Prisma.Decimal(0));
    return NextResponse.json({
      period:{from:from.toISOString(),to:to.toISOString()},
      inventory:{activeSkus:products.length,totalUnits:products.reduce((n,p)=>n+p.stock,0),
        costValue:products.reduce((n,p)=>n.add(new Prisma.Decimal(p.cost).mul(p.stock)),new Prisma.Decimal(0)).toString(),
        lowStock:products.filter(p=>p.stock>0&&p.stock<=p.minStock).length,
        outOfStock:products.filter(p=>p.stock===0).length},
      operations:{salesOrders:sales.length,purchaseReceipts:purchases.length,
        salesRevenue:revenue.toString(),purchaseSpend:sum(purchases).toString(),
        adjustmentIn:sum(adjustmentsIn).toString(),adjustmentOut:sum(adjustmentsOut).toString()},
      profitability:{estimatedCostOfGoodsSold:estimatedCogs.toString(),estimatedGrossProfit:revenue.sub(estimatedCogs).toString(),
        note:"估算毛利使用商品当前成本价回算历史销售，不等同于严格的历史成本核算。"}
    });
  } catch { return NextResponse.json({error:"Unable to calculate reports."},{status:500}); }
}
