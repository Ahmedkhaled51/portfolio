"use client";

import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  MessageSquareQuote,
  Quote,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CALLOUT_TONES, richTextExtensions, type CalloutTone } from "@/lib/rich-text/extensions";
import { isSafeHref, type RichTextDoc } from "@/lib/rich-text/sanitize";
import { MediaPicker } from "./media-picker";

const LOOKS_LIKE_MARKDOWN = /^(#{1,6}\s|\s*[-*+]\s|\s*\d+\.\s|>\s|```)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/m;

const NO_SELECTION = {
  bold: false,
  italic: false,
  h2: false,
  h3: false,
  bullet: false,
  ordered: false,
  quote: false,
  code: false,
  link: false,
  callout: false,
  tone: "note" as CalloutTone,
};

type ToolProps = { icon: LucideIcon; label: string; active?: boolean; onClick: () => void };

function Tool({ icon: Icon, label, active, onClick }: ToolProps) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="icon"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
    >
      <Icon aria-hidden />
    </Button>
  );
}

function LinkForm({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const [href, setHref] = useState(String(editor.getAttributes("link").href ?? ""));
  const [problem, setProblem] = useState<string | null>(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return onDone();
    }
    if (!isSafeHref(href.trim())) return setProblem("Use a full https:// or mailto: link");
    editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
    onDone();
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-2 border-b p-2">
      <Input aria-label="Link address" placeholder="https://…" value={href} onChange={(e) => setHref(e.target.value)} autoFocus />
      <Button type="submit" size="sm">
        Apply
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onDone}>
        Cancel
      </Button>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </form>
  );
}

type Props = { value: RichTextDoc; onChange: (doc: RichTextDoc) => void; placeholder?: string; label: string };

/** Tiptap editor: rich text, Markdown paste, library images, callouts (spec §11). */
export function RichTextEditor({ value, onChange, placeholder = "Start writing…", label }: Props) {
  const [linkOpen, setLinkOpen] = useState(false);
  const editorRef = useRef<Editor | null>(null);
  const editor = useEditor({
    extensions: [...richTextExtensions, Markdown, Placeholder.configure({ placeholder })],
    content: value as JSONContent,
    immediatelyRender: false,
    editorProps: {
      attributes: { "aria-label": label, role: "textbox", "aria-multiline": "true", class: "rich-editor min-h-64 p-4 focus:outline-none" },
      handlePaste: (_view, event) => {
        const text = event.clipboardData?.getData("text/plain");
        if (!text || event.clipboardData?.getData("text/html") || !LOOKS_LIKE_MARKDOWN.test(text)) return false;
        editorRef.current?.commands.insertContent(text, { contentType: "markdown" });
        return true;
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.getJSON() as RichTextDoc),
  });
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  const selected = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            code: e.isActive("codeBlock"),
            link: e.isActive("link"),
            callout: e.isActive("callout"),
            tone: (e.getAttributes("callout").tone as CalloutTone | undefined) ?? "note",
          }
        : null,
  });

  const state = selected ?? NO_SELECTION;
  if (!editor) return <div className="min-h-64 rounded-md border p-4 text-sm text-muted-foreground">Loading editor…</div>;
  const chain = () => editor.chain().focus();

  return (
    <div className="rounded-md border">
      <div role="toolbar" aria-label={`${label} formatting`} className="flex flex-wrap items-center gap-1 border-b p-1">
        <Tool icon={Bold} label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()} />
        <Tool icon={Italic} label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()} />
        <Tool icon={Heading2} label="Heading 2" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
        <Tool icon={Heading3} label="Heading 3" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
        <Tool icon={List} label="Bullet list" active={state.bullet} onClick={() => chain().toggleBulletList().run()} />
        <Tool icon={ListOrdered} label="Numbered list" active={state.ordered} onClick={() => chain().toggleOrderedList().run()} />
        <Tool icon={Quote} label="Quote" active={state.quote} onClick={() => chain().toggleBlockquote().run()} />
        <Tool icon={Code2} label="Code block" active={state.code} onClick={() => chain().toggleCodeBlock().run()} />
        <Tool icon={LinkIcon} label="Link" active={state.link} onClick={() => setLinkOpen((o) => !o)} />
        <MediaPicker
          compact
          kind="image"
          label="Insert image"
          value={null}
          onChange={(item) => item && chain().setImage({ src: item.url, alt: item.alt, mediaId: item.id } as never).run()}
        />
        <Tool
          icon={MessageSquareQuote}
          label="Callout"
          active={state.callout}
          onClick={() => (state.callout ? chain().lift("callout").run() : chain().wrapIn("callout", { tone: "note" }).run())}
        />
        {state.callout && (
          <select
            aria-label="Callout style"
            value={state.tone}
            onChange={(e) => chain().updateAttributes("callout", { tone: e.target.value }).run()}
            className="h-8 rounded-md border bg-transparent px-2 text-sm"
          >
            {CALLOUT_TONES.map((t) => (
              <option key={t} value={t}>
                {t[0].toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        )}
      </div>
      {linkOpen && <LinkForm editor={editor} onDone={() => setLinkOpen(false)} />}
      <EditorContent editor={editor} />
    </div>
  );
}
