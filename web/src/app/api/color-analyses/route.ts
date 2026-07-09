import { NextResponse, type NextRequest } from "next/server";
import { createColorAnalysisSchema } from "@personal-stylist/shared";
import { requireAuth } from "@/lib/auth-context";
import { createColorAnalysis, listColorAnalyses } from "@/services/color-analysis.service";
import { handleApiError } from "@/lib/api-response";
import { ServiceError } from "@/services/service-error";

export async function POST(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    const form = await req.formData();

    const { clientRequestId } = createColorAnalysisSchema.parse({
      clientRequestId: form.get("clientRequestId"),
    });

    const image = form.get("image");
    if (!(image instanceof File)) {
      throw ServiceError.badRequest("MISSING_IMAGE", "A selfie image file is required.");
    }

    const buffer = Buffer.from(await image.arrayBuffer());
    const analysis = await createColorAnalysis(auth.sub, clientRequestId, buffer, image.type);

    return NextResponse.json({ id: analysis.id, status: analysis.status }, { status: 202 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = requireAuth(req);
    const analyses = await listColorAnalyses(auth.sub);
    return NextResponse.json(analyses);
  } catch (error) {
    return handleApiError(error);
  }
}
