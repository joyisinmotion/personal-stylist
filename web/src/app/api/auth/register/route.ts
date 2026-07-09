import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { registerSchema } from "@personal-stylist/shared";
import { register } from "@/services/auth.service";
import { setAuthCookies } from "@/lib/auth-cookies";
import { handleApiError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = registerSchema.parse(await req.json());
    const session = await register(body);
    setAuthCookies(await cookies(), session.tokens);
    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
