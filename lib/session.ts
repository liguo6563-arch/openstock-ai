import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "openstock_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export type SessionClaims = {
  userId: string;
  organizationId: string;
  role: "OWNER" | "ADMIN" | "STAFF" | "VIEWER";
};

export async function createSession(response: NextResponse, claims: SessionClaims) {
  const token = await new SignJWT({ organizationId: claims.organizationId, role: claims.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secretKey());

  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS
  });
}

export async function getSession(request: NextRequest): Promise<SessionClaims | null> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.organizationId !== "string" ||
        !["OWNER", "ADMIN", "STAFF", "VIEWER"].includes(String(payload.role))) return null;
    return {
      userId: payload.sub,
      organizationId: payload.organizationId,
      role: payload.role as SessionClaims["role"]
    };
  } catch {
    return null;
  }
}

export function clearSession(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0
  });
}
