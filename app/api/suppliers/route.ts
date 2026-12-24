import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const records = await prisma.supplier.findMany({where:{organizationId:session.organizationId,active:true},orderBy:{name:"asc"}});
    return NextResponse.json({suppliers:records});
  } catch { return NextResponse.json({error:"Unable to load suppliers."},{status:500}); }
}
export async function POST(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({error:"Unauthorized"},{status:401});
  if (session.role === "VIEWER") return NextResponse.json({error:"Forbidden"},{status:403});
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 160) return NextResponse.json({error:"Name is required and must be at most 160 characters."},{status:400});
    const record = await prisma.supplier.create({data:{
      organizationId:session.organizationId,name,
      contactName:typeof body.contactName === "string" ? body.contactName.slice(0,120) : null,
      phone:typeof body.phone === "string" ? body.phone.slice(0,40) : null,
      email:typeof body.email === "string" ? body.email.slice(0,254) : null,
      address:typeof body.address === "string" ? body.address.slice(0,500) : null,
      notes:typeof body.notes === "string" ? body.notes.slice(0,1000) : null
    }});
    return NextResponse.json({record},{status:201});
  } catch { return NextResponse.json({error:"Unable to create record."},{status:500}); }
}
