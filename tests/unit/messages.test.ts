import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { messages } from "@/db/schema";
import { countUnread, deleteMessage, listMessages, setMessageRead } from "@/server/messages";
import { createTestDb } from "../helpers/test-db";

describe("messages inbox", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
    await db.insert(messages).values([
      { name: "Recruiter", email: "r@company.test", body: "Hello <b>Ahmed</b>\nAre you free?", createdAt: new Date("2026-12-01T10:00:00Z") },
      { name: "Friend", email: "f@x.test", body: "Hi", read: true, createdAt: new Date("2026-12-02T10:00:00Z") },
    ]);
  });

  it("lists newest first and filters unread", async () => {
    expect((await listMessages(db, { filter: "all" })).map((m) => m.name)).toEqual(["Friend", "Recruiter"]);
    expect((await listMessages(db, { filter: "unread" })).map((m) => m.name)).toEqual(["Recruiter"]);
  });

  it("returns the body exactly as sent (rendered later as plain text)", async () => {
    const [m] = await listMessages(db, { filter: "unread" });
    expect(m.body).toBe("Hello <b>Ahmed</b>\nAre you free?");
  });

  it("counts unread and toggles read state", async () => {
    expect(await countUnread(db)).toBe(1);
    const [m] = await listMessages(db, { filter: "unread" });
    await setMessageRead(db, m.id, true);
    expect(await countUnread(db)).toBe(0);
    await setMessageRead(db, m.id, false);
    expect(await countUnread(db)).toBe(1);
  });

  it("deletes a message", async () => {
    const [m] = await listMessages(db, { filter: "all" });
    await deleteMessage(db, m.id);
    expect(await listMessages(db, { filter: "all" })).toHaveLength(1);
  });
});
