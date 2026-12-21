import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostActionsBar } from "@/components/admin/post-actions-bar";
import { PostForm } from "@/components/admin/post-form";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getMediaItem } from "@/server/media";
import { getPostForEdit } from "@/server/posts";

export const metadata = { title: "Edit post" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await guardAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = getDb();
  const post = await getPostForEdit(db, id);
  if (!post) notFound();
  const { id: postId, slug, status, publishedAt, ...values } = post;
  const cover = values.coverId ? await getMediaItem(db, values.coverId) : null;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">{post.title}</h1>
      <PostActionsBar id={postId} title={post.title} slug={slug} status={status} publishedAt={publishedAt} />
      <PostForm key={postId} id={postId} initial={values} initialCover={cover} status={status} />
    </div>
  );
}

export default function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p>Loading post…</p>}>
      <EditPost params={params} />
    </Suspense>
  );
}
