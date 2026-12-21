import type { RichTextDoc, RichTextNode } from "./sanitize";

function collectText(nodes: unknown[] | undefined, out: string[]): void {
  for (const node of nodes ?? []) {
    const n = node as RichTextNode;
    if (typeof n.text === "string") out.push(n.text);
    collectText(n.content, out);
  }
}

/** Minutes to read at 200 words per minute, rounded up, at least 1. */
export function readingMinutes(doc: RichTextDoc): number {
  const parts: string[] = [];
  collectText(doc.content, parts);
  const words = parts.join(" ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
