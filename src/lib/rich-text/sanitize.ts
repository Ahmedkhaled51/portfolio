import { z } from "zod";
import { CALLOUT_TONES } from "./extensions";

export type RichTextNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichTextNode[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
};
export type RichTextDoc = { type: "doc"; content?: unknown[] };

export const MAX_DOC_BYTES = 200 * 1024;

/** Shape + size check. sanitizeDoc() then removes anything not allowed. */
export const richTextDocSchema = z
  .object({ type: z.literal("doc"), content: z.array(z.unknown()).optional() })
  .refine((doc) => JSON.stringify(doc).length <= MAX_DOC_BYTES, "This text is too long (max 200 KB)");

export const EMPTY_DOC: RichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isString = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;

export function isSafeHref(href: unknown): href is string {
  if (typeof href !== "string" || href.length > 2000) return false;
  try {
    return ["http:", "https:", "mailto:"].includes(new URL(href).protocol);
  } catch {
    return false;
  }
}

/** Allowed node types → which attributes survive (anything else is dropped). */
const NODE_ATTRS: Record<string, (attrs: Record<string, unknown>) => Record<string, unknown> | null> = {
  paragraph: () => ({}),
  heading: (a) => ({ level: [2, 3, 4].includes(a.level as number) ? a.level : 2 }),
  bulletList: () => ({}),
  orderedList: (a) => ({ start: Number.isInteger(a.start) ? a.start : 1 }),
  listItem: () => ({}),
  blockquote: () => ({}),
  codeBlock: (a) => ({ language: isString(a.language, 20) ? a.language : null }),
  hardBreak: () => ({}),
  horizontalRule: () => ({}),
  image: (a) =>
    isString(a.mediaId, 36) && UUID.test(a.mediaId) && isString(a.src, 2000) && (a.src.startsWith("https://") || a.src.startsWith("/"))
      ? { mediaId: a.mediaId, src: a.src, alt: isString(a.alt, 200) ? a.alt : "", title: null }
      : null,
  callout: (a) => ({ tone: (CALLOUT_TONES as readonly unknown[]).includes(a.tone) ? a.tone : "note" }),
};
const SIMPLE_MARKS = new Set(["bold", "italic", "strike", "code", "underline"]);

function cleanMarks(marks: RichTextNode["marks"]): RichTextNode["marks"] {
  const kept: NonNullable<RichTextNode["marks"]> = [];
  for (const mark of marks ?? []) {
    if (SIMPLE_MARKS.has(mark.type)) kept.push({ type: mark.type });
    else if (mark.type === "link" && isSafeHref(mark.attrs?.href)) kept.push({ type: "link", attrs: { href: mark.attrs.href } });
  }
  return kept.length ? kept : undefined;
}

function cleanNode(node: unknown): RichTextNode | null {
  if (!node || typeof node !== "object") return null;
  const n = node as RichTextNode;
  if (n.type === "text") {
    if (typeof n.text !== "string" || n.text.length === 0) return null;
    const marks = cleanMarks(n.marks);
    return marks ? { type: "text", text: n.text, marks } : { type: "text", text: n.text };
  }
  const attrsOf = NODE_ATTRS[n.type];
  if (!attrsOf) return null;
  const attrs = attrsOf(n.attrs ?? {});
  if (attrs === null) return null;
  const out: RichTextNode = { type: n.type };
  if (Object.keys(attrs).length) out.attrs = attrs;
  if (Array.isArray(n.content)) {
    const content = n.content.map(cleanNode).filter((c): c is RichTextNode => c !== null);
    if (content.length) out.content = content;
  }
  // Container nodes that lost all their children are dropped (except paragraphs, which may be empty).
  const needsChildren = ["bulletList", "orderedList", "listItem", "blockquote", "callout"];
  if (needsChildren.includes(n.type) && !out.content) return null;
  return out;
}

/** Keeps only allowed nodes, marks and attributes; links must be http(s)/mailto. Runs server-side on every save. */
export function sanitizeDoc(doc: RichTextDoc): RichTextDoc {
  const content = (doc.content ?? []).map(cleanNode).filter((c): c is RichTextNode => c !== null);
  return { type: "doc", content };
}
