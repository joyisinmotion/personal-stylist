import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { loginSchema } from "@personal-stylist/shared";
import { login } from "@/services/auth.service";
import { setAuthCookies } from "@/lib/auth-cookies";
import { handleApiError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = loginSchema.parse(await req.json());
    const session = await login(body);
    setAuthCookies(await cookies(), session.tokens);
    return NextResponse.json(session);
  } catch (error) {
    return handleApiError(error);
  }
}
