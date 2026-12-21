import { Suspense } from "react";
import { PostForm } from "@/components/admin/post-form";
import { guardAdminPage } from "@/server/admin-guard";

export const metadata = { title: "New post" };

async function NewPost() {
  await guardAdminPage();
  return <PostForm id={null} />;
}

export default function NewPostPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">New post</h1>
      <p className="text-sm text-muted-foreground">New posts are saved as drafts. Preview, then publish now or schedule.</p>
      <Suspense fallback={<p>Loading…</p>}>
        <NewPost />
      </Suspense>
    </div>
  );
}
