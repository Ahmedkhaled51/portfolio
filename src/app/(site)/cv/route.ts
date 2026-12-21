import { getPublicProfile } from "@/server/public-site";

/** /cv → the current CV PDF chosen in Admin → Profile (404 until one is set). */
export async function GET(request: Request) {
  const profile = await getPublicProfile();
  if (!profile.cv) return new Response("No CV yet", { status: 404 });
  // Cloudinary URLs are absolute; the dev fake storage serves a relative path.
  return Response.redirect(new URL(profile.cv.url, request.url), 307);
}
