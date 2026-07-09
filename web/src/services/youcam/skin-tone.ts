import { randomUUID } from "node:crypto";
import { youcamFetch } from "./client";

interface CreateTaskResponse {
  result: { task_id: string };
}

export interface SkinToneDetectedColors {
  skin_tone_hex: string;
  eye_color_hex: string;
  hair_color_hex: string;
  lip_color_hex: string;
  eyebrow_color_hex?: string;
}

export interface SkinToneTaskStatus {
  status: "pending" | "processing" | "success" | "error";
  error_message?: string;
  detected?: SkinToneDetectedColors;
}

interface TaskStatusResponse {
  result: SkinToneTaskStatus;
}

/** See file.ts NOTE — payload shape is best-effort pending real-API verification. */
export async function createSkinToneAnalysisTask(fileId: string): Promise<string> {
  const created = await youcamFetch<CreateTaskResponse>("/s2s/v2.0/task/skin-tone-analysis", {
    method: "POST",
    body: JSON.stringify({ request_id: randomUUID(), payload: { file_id: fileId } }),
  });
  return created.result.task_id;
}

export async function getSkinToneAnalysisStatus(taskId: string): Promise<SkinToneTaskStatus> {
  const res = await youcamFetch<TaskStatusResponse>(`/s2s/v2.0/task/skin-tone-analysis/${taskId}`, {
    method: "GET",
  });
  return res.result;
}
