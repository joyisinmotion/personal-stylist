import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { refreshSchema } from "@personal-stylist/shared";
import { logout } from "@/services/auth.service";
import { clearAuthCookies, getRefreshCookie } from "@/lib/auth-cookies";
import { handleApiError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const store = await cookies();
    const body = await req.json().catch(() => ({}));
    const parsed = refreshSchema.safeParse(body);
    const refreshToken = parsed.success ? parsed.data.refreshToken : getRefreshCookie(store);

    if (refreshToken) {
      await logout(refreshToken);
    }
    clearAuthCookies(store);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
