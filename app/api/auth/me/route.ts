import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, active: true }
  });
  if (!user || !user.active) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ user, organizationId: session.organizationId, role: session.role });
}
