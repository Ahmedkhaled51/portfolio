import { readFakeFile } from "@/server/media/fake";

/** Serves files stored by the fake media storage (dev/e2e only). */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  if (process.env.MEDIA_STORAGE !== "fake" || process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }
  const file = await readFakeFile((await params).name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: { "Content-Type": file.contentType, "X-Content-Type-Options": "nosniff" },
  });
}
