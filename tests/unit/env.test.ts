import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

const valid = {
  DATABASE_URL: "pglite://./.data/dev",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  ADMIN_EMAIL: "admin@example.test",
  ADMIN_NAME: "Ahmed Khaled",
};

describe("parseEnv", () => {
  it("rejects an empty environment and names the missing DATABASE_URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("returns all five values when they are valid", () => {
    expect(parseEnv(valid)).toMatchObject(valid);
  });

  it("rejects a BETTER_AUTH_SECRET shorter than 32 characters", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: "short" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("rejects an ADMIN_EMAIL that is not an email", () => {
    expect(() => parseEnv({ ...valid, ADMIN_EMAIL: "nope" })).toThrow(/ADMIN_EMAIL/);
  });

  it("accepts an optional DATABASE_URL_TEST", () => {
    expect(parseEnv({ ...valid, DATABASE_URL_TEST: "pglite://./.data/e2e" }).DATABASE_URL_TEST).toBe(
      "pglite://./.data/e2e",
    );
  });
});
