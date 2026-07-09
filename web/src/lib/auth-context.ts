import type { NextRequest } from "next/server";
import { verifyAccessToken } from "@/lib/jwt";
import { ServiceError } from "@/services/service-error";

export function requireAuth(req: NextRequest) {
  const header = req.headers.get("authorization");
  const bearer = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  const token = bearer ?? req.cookies.get("access_token")?.value;

  if (!token) {
    throw ServiceError.unauthorized("UNAUTHENTICATED", "Missing access token.");
  }

  try {
    return verifyAccessToken(token);
  } catch {
    throw ServiceError.unauthorized("INVALID_ACCESS_TOKEN", "Access token is invalid or expired.");
  }
}
