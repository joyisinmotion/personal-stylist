import type { cookies } from "next/headers";
import type { AuthTokens } from "@personal-stylist/shared";

type CookieStore = Awaited<ReturnType<typeof cookies>>;

const ACCESS_COOKIE = "access_token";
const REFRESH_COOKIE = "refresh_token";

const baseOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export function setAuthCookies(store: CookieStore, tokens: AuthTokens) {
  store.set(ACCESS_COOKIE, tokens.accessToken, { ...baseOptions, maxAge: 15 * 60 });
  store.set(REFRESH_COOKIE, tokens.refreshToken, { ...baseOptions, maxAge: 30 * 24 * 60 * 60 });
}

export function clearAuthCookies(store: CookieStore) {
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export function getRefreshCookie(store: CookieStore): string | undefined {
  return store.get(REFRESH_COOKIE)?.value;
}
