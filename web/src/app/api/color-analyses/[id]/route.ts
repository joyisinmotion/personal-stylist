import { NextResponse, type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth-context";
import { getColorAnalysis, deleteColorAnalysis } from "@/services/color-analysis.service";
import { handleApiError } from "@/lib/api-response";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const auth = requireAuth(req);
    const { id } = await params;
    const analysis = await getColorAnalysis(auth.sub, id);
    return NextResponse.json(analysis);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  try {
    const auth = requireAuth(req);
    const { id } = await params;
    await deleteColorAnalysis(auth.sub, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
