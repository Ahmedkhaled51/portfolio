import type { Metadata } from "next";
import { slugParams } from "@/lib/static-params";
import { draftMode } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { renderRichText } from "@/lib/rich-text/render";
import { POST_CATEGORIES } from "@/lib/validation/post";
import { getPostBySlugForPreview, type PostDetail } from "@/server/posts";
import { getPublicPost, getPublicPosts } from "@/server/public-posts";
import { getAdminSession } from "@/server/require-admin";

type Params = Promise<{ slug: string }>;

/** Blocking on purpose: drafts and scheduled posts must get a real 404 (decided before streaming). */
export const instant = false;

export function generateStaticParams() {
  return slugParams(() => getPublicPosts());
}

/** The draft is shown only in draft mode AND to the signed-in admin with 2FA (spec §11 preview). */
async function loadPost(slug: string): Promise<{ post: PostDetail | null; preview: boolean }> {
  if ((await draftMode()).isEnabled) {
    const admin = await getAdminSession();
    if (admin?.twoFactorEnabled) return { post: await getPostBySlugForPreview(getDb(), slug), preview: true };
  }
  return { post: await getPublicPost(slug), preview: false };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { post, preview } = await loadPost((await params).slug);
  if (!post) return { title: "Not found" };
  return {
    title: post.title,
    description: post.excerpt || undefined,
    ...(preview ? { robots: { index: false, follow: false } } : {}),
  };
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Africa/Cairo" });

export default async function PostPage({ params }: { params: Params }) {
  const { post, preview } = await loadPost((await params).slug);
  if (!post) notFound();
  const category = POST_CATEGORIES.find((c) => c.value === post.category)?.label;

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-6 py-12">
      {preview && (
        <p role="status" className="flex items-center justify-between rounded-md bg-lantern-400/15 px-3 py-2 text-sm">
          <span>Preview mode{post.status !== "published" ? ` · ${post.status}` : ""}</span>
          <a href="/api/preview/exit" className="underline">
            Exit preview
          </a>
        </p>
      )}
      <header className="space-y-3">
        <Link href="/projects" className="text-sm text-muted-foreground hover:text-white-50">
          ← Back
        </Link>
        <p className="text-sm text-muted-foreground">
          {[category, post.publishedAt ? dateFormat.format(post.publishedAt) : null, `${post.readingMinutes} min read`]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <h1 className="font-serif text-4xl text-white-50">{post.title}</h1>
        {post.excerpt && <p className="text-lg text-muted-foreground">{post.excerpt}</p>}
      </header>
      <article className="rich-content space-y-4 leading-relaxed">{renderRichText(post.body)}</article>
      {post.tags.length > 0 && (
        <ul aria-label="Tags" className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          {post.tags.map((t) => (
            <li key={t}>#{t}</li>
          ))}
        </ul>
      )}
    </main>
  );
}
