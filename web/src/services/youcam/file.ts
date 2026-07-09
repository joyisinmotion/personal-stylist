import { youcamFetch } from "./client";

interface FileUploadResponse {
  result: {
    file_id: string;
    files: Array<{ url: string; content_type: string }>;
  };
}

/**
 * Uploads a selfie image via the YouCam File API 2-step flow: request an
 * upload slot (file_id + presigned PUT url), then PUT the raw bytes to it.
 *
 * NOTE: field names here are best-effort from the YouCam S2S docs (PLAN.md's
 * research) — confirm against the real response during the phase-0-style
 * "spend ~20 credits to confirm response shape" verification pass before
 * relying on this in production, per PLAN.md's validation plan.
 */
export async function uploadSkinToneFile(buffer: Buffer, contentType: string): Promise<string> {
  const created = await youcamFetch<FileUploadResponse>("/s2s/v2.0/file/skin-tone-analysis", {
    method: "POST",
    body: JSON.stringify({
      files: [{ content_type: contentType, file_name: "selfie", file_size: buffer.byteLength }],
    }),
  });

  const target = created.result.files[0];
  if (!target) {
    throw new Error("YouCam file upload response did not include an upload target");
  }

  const putRes = await fetch(target.url, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: new Uint8Array(buffer),
  });
  if (!putRes.ok) {
    throw new Error(`Failed to upload selfie bytes to YouCam: ${putRes.status}`);
  }

  return created.result.file_id;
}
