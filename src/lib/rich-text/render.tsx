import type { JSONContent } from "@tiptap/core";
import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import type { ReactNode } from "react";
import { mediaUrl } from "@/lib/media-url";
import { richTextExtensions } from "./extensions";
import { isSafeHref, type RichTextDoc } from "./sanitize";

/**
 * Renders sanitized Tiptap JSON as React elements (no HTML strings, no
 * dangerouslySetInnerHTML). Always pass the output of sanitizeDoc().
 */
export function renderRichText(doc: RichTextDoc): ReactNode {
  if (!doc.content?.length) return null;
  return renderToReactElement({
    content: doc as JSONContent,
    extensions: richTextExtensions,
    options: {
      markMapping: {
        link: ({ mark, children }) => {
          const href = mark.attrs.href;
          if (!isSafeHref(href)) return <>{children}</>;
          const external = !href.startsWith("mailto:");
          return (
            <a href={href} rel="noreferrer noopener" {...(external ? { target: "_blank" } : {})}>
              {children}
            </a>
          );
        },
      },
      nodeMapping: {
        image: ({ node }) => (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes (f_auto,q_auto,w_…)
          <img src={mediaUrl(String(node.attrs.src), { width: 1200 })} alt={String(node.attrs.alt ?? "")} loading="lazy" />
        ),
        callout: ({ node, children }) => (
          <aside role="note" data-tone={String(node.attrs.tone)} className="rich-callout">
            {children}
          </aside>
        ),
      },
    },
  });
}
