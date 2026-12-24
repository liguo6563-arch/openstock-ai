import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ status: "not_configured", database: "PostgreSQL" }, { status: 503 });
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "PostgreSQL" });
  } catch {
    return NextResponse.json({ status: "unavailable", database: "PostgreSQL" }, { status: 503 });
  }
}