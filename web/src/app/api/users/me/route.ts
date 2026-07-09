import { NextResponse, type NextRequest } from "next/server";
import { updateProfileSchema } from "@personal-stylist/shared";
import { requireAuth } from "@/lib/auth-context";
import { getUserById, updateUser } from "@/services/user.service";
import { handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    const user = await getUserById(auth.sub);
    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    const body = updateProfileSchema.parse(await req.json());
    const user = await updateUser(auth.sub, body);
    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}
