import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { ServiceError } from "./service-error";
import type { UpdateProfileInput, User } from "@personal-stylist/shared";

function toPublicUser(row: typeof users.$inferSelect): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getUserById(id: string): Promise<User> {
  const row = await db.query.users.findFirst({ where: eq(users.id, id) });
  if (!row) throw ServiceError.notFound("USER_NOT_FOUND", "User not found.");
  return toPublicUser(row);
}

export async function updateUser(id: string, input: UpdateProfileInput): Promise<User> {
  const [row] = await db
    .update(users)
    .set({ name: input.name, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  if (!row) throw ServiceError.notFound("USER_NOT_FOUND", "User not found.");
  return toPublicUser(row);
}
