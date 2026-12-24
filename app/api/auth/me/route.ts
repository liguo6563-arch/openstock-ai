import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await getSession(request);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.userId,
      organizationId: session.organizationId,
      user: { active: true }
    },
    select: {
      role: true,
      organization: { select: { id: true, name: true } },
      user: { select: { id: true, email: true, name: true } }
    }
  });
  if (!membership) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  return NextResponse.json({
    user: membership.user,
    organization: membership.organization,
    role: membership.role
  });
}
