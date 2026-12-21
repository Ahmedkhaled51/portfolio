import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readingMinutes } from "@/lib/rich-text/reading-time";
import { renderRichText } from "@/lib/rich-text/render";
import { richTextDocSchema, sanitizeDoc, type RichTextDoc } from "@/lib/rich-text/sanitize";

const doc = (...content: unknown[]): RichTextDoc => ({ type: "doc", content });
const p = (...content: unknown[]) => ({ type: "paragraph", content });
const text = (t: string, marks?: unknown[]) => ({ type: "text", text: t, ...(marks ? { marks } : {}) });
const html = (d: RichTextDoc) => renderToStaticMarkup(<>{renderRichText(sanitizeDoc(d))}</>);

describe("rich text rendering", () => {
  it("renders a pasted script tag as literal text", () => {
    const out = html(doc(p(text("<script>alert(1)</script>"))));
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).not.toContain("<script>");
  });

  it("drops a javascript: link but keeps its text", () => {
    const d = doc(p(text("click me", [{ type: "link", attrs: { href: "javascript:alert(1)" } }])));
    const clean = sanitizeDoc(d);
    expect(JSON.stringify(clean)).not.toContain("javascript:");
    const out = html(d);
    expect(out).toContain("click me");
    expect(out).not.toContain("<a");
  });

  it("renders an https link with safe rel", () => {
    const out = html(doc(p(text("GitHub", [{ type: "link", attrs: { href: "https://github.com/Ahmedkhaled51" } }]))));
    expect(out).toContain('href="https://github.com/Ahmedkhaled51"');
    expect(out).toContain('rel="noreferrer noopener"');
  });

  it("renders a library image with its alt text", () => {
    const out = html(
      doc({ type: "image", attrs: { mediaId: "6f0b8c1e-1111-4111-8111-111111111111", src: "https://res.cloudinary.com/demo/image/upload/x.png", alt: "Defence day" } }),
    );
    expect(out).toMatch(/<img[^>]+alt="Defence day"/);
    expect(out).toContain("f_auto,q_auto");
  });

  it("drops images that are not from the media library", () => {
    const clean = sanitizeDoc(doc({ type: "image", attrs: { src: "https://evil.example/x.png", alt: "x" } }));
    expect(clean.content).toEqual([]);
  });

  it("drops unknown node types and HTML-ish attributes", () => {
    const clean = sanitizeDoc(doc({ type: "iframe", attrs: { src: "https://evil.example" } }, p(text("kept"))));
    expect(clean.content).toHaveLength(1);
    expect(html(clean)).toContain("kept");
  });

  it("renders a callout as a note", () => {
    const out = html(doc({ type: "callout", attrs: { tone: "tip" }, content: [p(text("Remember this"))] }));
    expect(out).toMatch(/role="note"/);
    expect(out).toContain("Remember this");
  });

  it("estimates reading time at 200 words a minute, minimum 1", () => {
    const words = Array.from({ length: 450 }, () => "word").join(" ");
    expect(readingMinutes(doc(p(text(words))))).toBe(3);
    expect(readingMinutes(doc())).toBe(1);
  });

  it("rejects a document over 200 KB", () => {
    const big = doc(p(text("x".repeat(300 * 1024))));
    expect(richTextDocSchema.safeParse(big).success).toBe(false);
    expect(richTextDocSchema.safeParse(doc(p(text("fine")))).success).toBe(true);
  });
});
