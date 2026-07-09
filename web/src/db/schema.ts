import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  real,
  integer,
  jsonb,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const undertoneEnum = pgEnum("undertone", ["warm", "cool", "neutral"]);
export const seasonEnum = pgEnum("season", ["spring", "summer", "autumn", "winter"]);
export const taskStatusEnum = pgEnum("task_status", ["pending", "processing", "succeeded", "failed"]);

export interface PaletteColorRow {
  name: string;
  hex: string;
}

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  role: userRoleEnum("role").notNull().default("user"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("users_email_idx").on(table.email),
]);

export const refreshTokens = pgTable("refresh_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("refresh_tokens_token_hash_idx").on(table.tokenHash),
]);

export const colorAnalyses = pgTable("color_analyses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  clientRequestId: uuid("client_request_id").notNull(),
  selfieImageKey: text("selfie_image_key").notNull(),
  selfieImageHash: text("selfie_image_hash").notNull(),
  status: taskStatusEnum("status").notNull().default("pending"),
  youcamTaskId: text("youcam_task_id"),
  youcamRawResult: jsonb("youcam_raw_result").$type<Record<string, unknown>>(),
  detectedSkinToneHex: text("detected_skin_tone_hex"),
  detectedEyeColorHex: text("detected_eye_color_hex"),
  detectedHairColorHex: text("detected_hair_color_hex"),
  detectedLipColorHex: text("detected_lip_color_hex"),
  detectedUndertone: undertoneEnum("detected_undertone"),
  undertoneConfidence: real("undertone_confidence"),
  season: seasonEnum("season"),
  contrastScore: real("contrast_score"),
  subSeason: text("sub_season"),
  recommendedPalette: jsonb("recommended_palette").$type<PaletteColorRow[]>(),
  complementaryPalette: jsonb("complementary_palette").$type<PaletteColorRow[]>(),
  avoidPalette: jsonb("avoid_palette").$type<PaletteColorRow[]>(),
  algorithmVersion: text("algorithm_version"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("color_analyses_client_request_id_idx").on(table.clientRequestId),
  uniqueIndex("color_analyses_user_selfie_hash_idx").on(table.userId, table.selfieImageHash),
]);

export const creditLedger = pgTable("credit_ledger", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  feature: text("feature").notNull(),
  youcamTaskId: text("youcam_task_id").notNull(),
  creditsCost: integer("credits_cost"),
  calledAt: timestamp("called_at", { withTimezone: true }).notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  refreshTokens: many(refreshTokens),
  colorAnalyses: many(colorAnalyses),
  creditLedgerEntries: many(creditLedger),
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, { fields: [refreshTokens.userId], references: [users.id] }),
}));

export const colorAnalysesRelations = relations(colorAnalyses, ({ one }) => ({
  user: one(users, { fields: [colorAnalyses.userId], references: [users.id] }),
}));

export const creditLedgerRelations = relations(creditLedger, ({ one }) => ({
  user: one(users, { fields: [creditLedger.userId], references: [users.id] }),
}));
