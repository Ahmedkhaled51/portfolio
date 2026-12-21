import { createHash } from "node:crypto";
import { and, count, eq, gt, sql } from "drizzle-orm";
import type { DB } from "@/db/client";
import { messages } from "@/db/schema";
import type { ContactInput } from "@/lib/validation/contact";

export const CONTACT_LIMIT_PER_HOUR = 5;

/** The visitor's address, hashed with a server secret (the raw IP is never stored). */
export function hashAddress(ip: string, secret: string): string {
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

export type ContactResult = { ok: true } | { ok: false; error: "RATE_LIMITED" };

/**
 * Stores a contact message for the admin inbox. A filled honeypot gets a fake
 * success (so bots learn nothing); each address may send 5 messages an hour.
 */
export async function submitContactMessage(db: DB, input: ContactInput, ipHash: string): Promise<ContactResult> {
  if (input.website.trim() !== "") return { ok: true };
  const [{ n }] = await db
    .select({ n: count() })
    .from(messages)
    .where(and(eq(messages.ipHash, ipHash), gt(messages.createdAt, sql`now() - interval '1 hour'`)));
  if (n >= CONTACT_LIMIT_PER_HOUR) return { ok: false, error: "RATE_LIMITED" };
  await db.insert(messages).values({ name: input.name, email: input.email, body: input.message, ipHash });
  return { ok: true };
}
