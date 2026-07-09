import { createHash } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { deriveSeasonPalette } from "@personal-stylist/shared";
import type { ColorAnalysis } from "@personal-stylist/shared";
import { db } from "@/db/client";
import { colorAnalyses, creditLedger } from "@/db/schema";
import { ServiceError } from "./service-error";
import * as r2 from "./r2.service";
import { isYouCamDisabled } from "./youcam/client";
import { uploadSkinToneFile } from "./youcam/file";
import { createSkinToneAnalysisTask, getSkinToneAnalysisStatus } from "./youcam/skin-tone";

type ColorAnalysisRow = typeof colorAnalyses.$inferSelect;

const ALLOWED_CONTENT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function toPublicAnalysis(row: ColorAnalysisRow): ColorAnalysis {
  return {
    id: row.id,
    status: row.status,
    detectedSkinToneHex: row.detectedSkinToneHex,
    detectedEyeColorHex: row.detectedEyeColorHex,
    detectedHairColorHex: row.detectedHairColorHex,
    detectedLipColorHex: row.detectedLipColorHex,
    undertone: row.detectedUndertone,
    undertoneConfidence: row.undertoneConfidence,
    season: row.season,
    contrastScore: row.contrastScore,
    subSeason: row.subSeason,
    recommendedPalette: row.recommendedPalette ?? null,
    complementaryPalette: row.complementaryPalette ?? null,
    avoidPalette: row.avoidPalette ?? null,
    algorithmVersion: row.algorithmVersion,
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
  };
}

async function findOwned(userId: string, id: string): Promise<ColorAnalysisRow> {
  const row = await db.query.colorAnalyses.findFirst({
    where: and(eq(colorAnalyses.id, id), eq(colorAnalyses.userId, userId)),
  });
  if (!row) throw ServiceError.notFound("ANALYSIS_NOT_FOUND", "Color analysis not found.");
  return row;
}

export async function createColorAnalysis(
  userId: string,
  clientRequestId: string,
  file: Buffer,
  contentType: string,
): Promise<ColorAnalysis> {
  const extension = ALLOWED_CONTENT_TYPES[contentType];
  if (!extension) {
    throw ServiceError.badRequest("UNSUPPORTED_FILE_TYPE", "Selfie must be a JPEG, PNG, or WebP image.");
  }

  const existingByRequest = await db.query.colorAnalyses.findFirst({
    where: and(eq(colorAnalyses.userId, userId), eq(colorAnalyses.clientRequestId, clientRequestId)),
  });
  if (existingByRequest) return toPublicAnalysis(existingByRequest);

  const hash = createHash("sha256").update(file).digest("hex");
  const existingByHash = await db.query.colorAnalyses.findFirst({
    where: and(eq(colorAnalyses.userId, userId), eq(colorAnalyses.selfieImageHash, hash)),
  });
  if (existingByHash) return toPublicAnalysis(existingByHash);

  if (isYouCamDisabled()) {
    throw new ServiceError(503, "YOUCAM_DISABLED", "Color analysis is temporarily disabled.");
  }

  const key = `selfies/${userId}/${clientRequestId}.${extension}`;
  await r2.uploadObject(key, file, contentType);

  const [row] = await db
    .insert(colorAnalyses)
    .values({
      userId,
      clientRequestId,
      selfieImageKey: key,
      selfieImageHash: hash,
      status: "pending",
    })
    .returning();

  try {
    const fileId = await uploadSkinToneFile(file, contentType);
    const taskId = await createSkinToneAnalysisTask(fileId);

    const [updated] = await db
      .update(colorAnalyses)
      .set({ youcamTaskId: taskId, status: "processing", updatedAt: new Date() })
      .where(eq(colorAnalyses.id, row.id))
      .returning();

    await db.insert(creditLedger).values({ userId, feature: "color-analysis", youcamTaskId: taskId });

    return toPublicAnalysis(updated);
  } catch (error) {
    const [failed] = await db
      .update(colorAnalyses)
      .set({
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Failed to start color analysis.",
        updatedAt: new Date(),
      })
      .where(eq(colorAnalyses.id, row.id))
      .returning();
    return toPublicAnalysis(failed);
  }
}

export async function getColorAnalysisStatus(userId: string, id: string): Promise<ColorAnalysis> {
  const row = await findOwned(userId, id);
  if (row.status === "succeeded" || row.status === "failed") {
    return toPublicAnalysis(row);
  }
  if (!row.youcamTaskId) {
    return toPublicAnalysis(row);
  }

  const status = await getSkinToneAnalysisStatus(row.youcamTaskId);

  if (status.status === "pending" || status.status === "processing") {
    return toPublicAnalysis(row);
  }

  if (status.status === "error") {
    const [updated] = await db
      .update(colorAnalyses)
      .set({
        status: "failed",
        errorMessage: status.error_message ?? "YouCam analysis failed.",
        updatedAt: new Date(),
      })
      .where(eq(colorAnalyses.id, row.id))
      .returning();
    return toPublicAnalysis(updated);
  }

  if (!status.detected) {
    const [updated] = await db
      .update(colorAnalyses)
      .set({ status: "failed", errorMessage: "YouCam reported success with no detected colors.", updatedAt: new Date() })
      .where(eq(colorAnalyses.id, row.id))
      .returning();
    return toPublicAnalysis(updated);
  }

  const palette = deriveSeasonPalette({
    skinToneHex: status.detected.skin_tone_hex,
    eyeColorHex: status.detected.eye_color_hex,
    hairColorHex: status.detected.hair_color_hex,
    lipColorHex: status.detected.lip_color_hex,
    eyebrowColorHex: status.detected.eyebrow_color_hex,
  });

  const [updated] = await db
    .update(colorAnalyses)
    .set({
      status: "succeeded",
      youcamRawResult: status as unknown as Record<string, unknown>,
      detectedSkinToneHex: status.detected.skin_tone_hex,
      detectedEyeColorHex: status.detected.eye_color_hex,
      detectedHairColorHex: status.detected.hair_color_hex,
      detectedLipColorHex: status.detected.lip_color_hex,
      detectedUndertone: palette.undertone,
      undertoneConfidence: palette.undertoneConfidence,
      season: palette.season,
      contrastScore: palette.contrastScore,
      subSeason: palette.subSeason,
      recommendedPalette: palette.recommended,
      complementaryPalette: palette.complementary,
      avoidPalette: palette.avoid,
      algorithmVersion: palette.algorithmVersion,
      updatedAt: new Date(),
    })
    .where(eq(colorAnalyses.id, row.id))
    .returning();

  return toPublicAnalysis(updated);
}

export async function getColorAnalysis(userId: string, id: string): Promise<ColorAnalysis> {
  return toPublicAnalysis(await findOwned(userId, id));
}

export async function listColorAnalyses(userId: string): Promise<ColorAnalysis[]> {
  const rows = await db.query.colorAnalyses.findMany({
    where: eq(colorAnalyses.userId, userId),
    orderBy: desc(colorAnalyses.createdAt),
  });
  return rows.map(toPublicAnalysis);
}

export async function deleteColorAnalysis(userId: string, id: string): Promise<void> {
  const row = await findOwned(userId, id);
  await db.delete(colorAnalyses).where(eq(colorAnalyses.id, row.id));
  await r2.deleteObject(row.selfieImageKey).catch(() => undefined);
}
