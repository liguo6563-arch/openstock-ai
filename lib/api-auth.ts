import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

export function hasValidApiToken(request: NextRequest): boolean {
  const expected = process.env.OPENSTOCK_API_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!expected || !supplied) return false;
  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  return expectedBuffer.length === suppliedBuffer.length &&
    timingSafeEqual(expectedBuffer, suppliedBuffer);
}
