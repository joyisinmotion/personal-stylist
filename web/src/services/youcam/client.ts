function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/**
 * Defaults to disabled unless explicitly set to "false" — matches
 * .env.example's `YOUCAM_CALLS_DISABLED=true` default so a missing env var
 * never accidentally burns real credits.
 */
export function isYouCamDisabled(): boolean {
  return process.env.YOUCAM_CALLS_DISABLED !== "false";
}

export class YouCamApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "YouCamApiError";
  }
}

export async function youcamFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = process.env.YOUCAM_API_BASE ?? "https://yce-api-01.makeupar.com";
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${requireEnv("YOUCAM_API_KEY")}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new YouCamApiError(res.status, `YouCam API error ${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}
