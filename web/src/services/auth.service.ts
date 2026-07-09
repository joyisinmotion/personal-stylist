import { randomUUID, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users, refreshTokens } from "@/db/schema";
import { ServiceError } from "./service-error";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/jwt";
import type {
  RegisterInput,
  LoginInput,
  User,
  AuthSession,
} from "@personal-stylist/shared";

const BCRYPT_ROUNDS = 12;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toPublicUser(row: typeof users.$inferSelect): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
  };
}

function refreshExpiresAt(): Date {
  const ttl = process.env.JWT_REFRESH_TTL ?? "30d";
  const match = /^(\d+)([smhd])$/.exec(ttl);
  const amount = match ? Number(match[1]) : 30;
  const unit = match ? match[2] : "d";
  const unitMs: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return new Date(Date.now() + amount * (unitMs[unit] ?? unitMs.d));
}

async function issueSession(row: typeof users.$inferSelect): Promise<AuthSession> {
  const accessToken = signAccessToken({ sub: row.id, email: row.email, role: row.role });
  const jti = randomUUID();
  const refreshToken = signRefreshToken({ sub: row.id, jti });

  await db.insert(refreshTokens).values({
    id: jti,
    userId: row.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: refreshExpiresAt(),
  });

  return {
    user: toPublicUser(row),
    tokens: { accessToken, refreshToken },
  };
}

export async function register(input: RegisterInput): Promise<AuthSession> {
  const existing = await db.query.users.findFirst({ where: eq(users.email, input.email) });
  if (existing) {
    throw ServiceError.conflict("EMAIL_TAKEN", "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const [row] = await db
    .insert(users)
    .values({ email: input.email, passwordHash, name: input.name ?? null })
    .returning();

  return issueSession(row);
}

export async function login(input: LoginInput): Promise<AuthSession> {
  const row = await db.query.users.findFirst({ where: eq(users.email, input.email) });
  if (!row || !row.isActive) {
    throw ServiceError.unauthorized("INVALID_CREDENTIALS", "Invalid email or password.");
  }

  const valid = await bcrypt.compare(input.password, row.passwordHash);
  if (!valid) {
    throw ServiceError.unauthorized("INVALID_CREDENTIALS", "Invalid email or password.");
  }

  return issueSession(row);
}

export async function refresh(refreshToken: string): Promise<AuthSession> {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ServiceError.unauthorized("INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
  }

  const stored = await db.query.refreshTokens.findFirst({
    where: eq(refreshTokens.id, payload.jti),
  });

  if (
    !stored ||
    stored.revokedAt ||
    stored.tokenHash !== hashToken(refreshToken) ||
    stored.expiresAt.getTime() < Date.now()
  ) {
    throw ServiceError.unauthorized("INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
  }

  const row = await db.query.users.findFirst({ where: eq(users.id, stored.userId) });
  if (!row || !row.isActive) {
    throw ServiceError.unauthorized("INVALID_REFRESH_TOKEN", "Refresh token is invalid or expired.");
  }

  await db.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.id, stored.id));

  return issueSession(row);
}

export async function logout(refreshToken: string): Promise<void> {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    return;
  }

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.id, payload.jti));
}
