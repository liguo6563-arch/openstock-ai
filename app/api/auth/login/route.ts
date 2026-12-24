import { compare } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password || email.length > 254 || password.length > 200) {
      return NextResponse.json({ error: "邮箱或密码不正确。" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { memberships: { include: { organization: true }, take: 1 } }
    });
    if (!user || !user.active || !await compare(password, user.passwordHash) || user.memberships.length === 0) {
      return NextResponse.json({ error: "邮箱或密码不正确。" }, { status: 401 });
    }

    const membership = user.memberships[0];
    const response = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name },
      organization: { id: membership.organizationId, name: membership.organization.name },
      role: membership.role
    });
    await createSession(response, {
      userId: user.id,
      organizationId: membership.organizationId,
      role: membership.role
    });
    return response;
  } catch {
    return NextResponse.json({ error: "登录服务暂时不可用。" }, { status: 500 });
  }
}
