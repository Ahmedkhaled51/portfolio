import { storeFakeUpload } from "@/server/media/fake";
import { getAdminSession } from "@/server/require-admin";

/** Local stand-in for Cloudinary's upload endpoint. Exists only with MEDIA_STORAGE=fake outside production. */
function enabled() {
  return process.env.MEDIA_STORAGE === "fake" && process.env.NODE_ENV !== "production";
}

export async function POST(request: Request) {
  if (!enabled()) return new Response("Not found", { status: 404 });
  if (!(await getAdminSession())) return Response.json({ error: { message: "Unauthorized" } }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  const kind = form.get("kind");
  if (!(file instanceof File) || (kind !== "image" && kind !== "cv")) {
    return Response.json({ error: { message: "Bad upload" } }, { status: 400 });
  }
  const asset = await storeFakeUpload(kind, file);
  return Response.json({ public_id: asset.publicId, secure_url: asset.url, bytes: asset.bytes, format: asset.format });
}
