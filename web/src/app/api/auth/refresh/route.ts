import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { refreshSchema } from "@personal-stylist/shared";
import { refresh } from "@/services/auth.service";
import { setAuthCookies, getRefreshCookie } from "@/lib/auth-cookies";
import { handleApiError } from "@/lib/api-response";
import { ServiceError } from "@/services/service-error";

export async function POST(req: NextRequest) {
  try {
    const store = await cookies();
    const body = await req.json().catch(() => ({}));
    const parsed = refreshSchema.safeParse(body);
    const refreshToken = parsed.success ? parsed.data.refreshToken : getRefreshCookie(store);

    if (!refreshToken) {
      throw ServiceError.unauthorized("MISSING_REFRESH_TOKEN", "No refresh token provided.");
    }

    const session = await refresh(refreshToken);
    setAuthCookies(store, session.tokens);
    return NextResponse.json(session);
  } catch (error) {
    return handleApiError(error);
  }
}
