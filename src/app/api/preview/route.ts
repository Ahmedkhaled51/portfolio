import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { getPostForPreview } from "@/server/posts";
import { requireAdmin, UnauthorizedError } from "@/server/require-admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET /api/preview?type=post&id=<uuid>: admin only. Enables draft mode and opens the post. */
export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof UnauthorizedError) return new Response("Unauthorized", { status: 401 });
    throw error;
  }
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  if (url.searchParams.get("type") !== "post" || !UUID.test(id)) return new Response("Bad request", { status: 400 });
  const post = await getPostForPreview(getDb(), id);
  if (!post) return new Response("Not found", { status: 404 });
  (await draftMode()).enable();
  redirect(`/journal/${post.slug}`);
}
