import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { messages } from "@/db/schema";
import { contactInputSchema } from "@/lib/validation/contact";
import { CONTACT_LIMIT_PER_HOUR, submitContactMessage } from "@/server/contact";
import { createTestDb } from "../helpers/test-db";

const valid = { name: "Recruiter", email: "r@company.test", message: "Hi Ahmed, are you open to a remote role?", website: "" };

describe("contact form", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("validates name, email and message length", () => {
    expect(contactInputSchema.safeParse(valid).success).toBe(true);
    expect(contactInputSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
    expect(contactInputSchema.safeParse({ ...valid, message: "hi" }).success).toBe(false);
    expect(contactInputSchema.safeParse({ ...valid, name: "" }).success).toBe(false);
  });

  it("stores a message with the hashed address, unread", async () => {
    expect(await submitContactMessage(db, contactInputSchema.parse(valid), "hash-a")).toEqual({ ok: true });
    const [row] = await db.select().from(messages);
    expect(row).toMatchObject({ name: "Recruiter", email: "r@company.test", read: false, ipHash: "hash-a" });
  });

  it("pretends success for a filled honeypot but stores nothing", async () => {
    expect(await submitContactMessage(db, contactInputSchema.parse({ ...valid, website: "spam.test" }), "hash-b")).toEqual({ ok: true });
    expect(await db.select().from(messages)).toHaveLength(0);
  });

  it(`allows ${CONTACT_LIMIT_PER_HOUR} messages an hour per address`, async () => {
    for (let i = 0; i < CONTACT_LIMIT_PER_HOUR; i++) {
      expect((await submitContactMessage(db, contactInputSchema.parse(valid), "hash-c")).ok).toBe(true);
    }
    expect(await submitContactMessage(db, contactInputSchema.parse(valid), "hash-c")).toEqual({ ok: false, error: "RATE_LIMITED" });
    expect((await submitContactMessage(db, contactInputSchema.parse(valid), "hash-d")).ok).toBe(true);
  });
});
