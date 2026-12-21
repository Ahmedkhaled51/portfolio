import { describe, expect, it } from "vitest";
import { cleanPasted, setEnvValues } from "../../scripts/lib/launch-keys";

describe("launch keys", () => {
  it.each([
    ["postgresql://u:p@h/db?sslmode=require", "postgresql://u:p@h/db?sslmode=require"],
    ["psql 'postgresql://u:p@h/db'", "postgresql://u:p@h/db"],
    ["DATABASE_URL=postgresql://u:p@h/db", "postgresql://u:p@h/db"],
    ["CLOUDINARY_API_KEY : 123 ", "123"],
    ['"abc"', "abc"],
  ])("cleans %s", (raw, expected) => expect(cleanPasted(raw)).toBe(expected));

  it("changes only the named keys", () => {
    expect(setEnvValues("# note\nA=\nB=keep\n", { A: "x$&y" })).toBe("# note\nA=x$&y\nB=keep\n");
  });
});
