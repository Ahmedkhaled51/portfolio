import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MediaKind, MediaStorage, StoredAsset } from "./storage";

/**
 * Local stand-in for Cloudinary, for development and e2e only (never production).
 * Files live in .data/fake-media; the browser posts to /api/dev/fake-upload.
 */
export const FAKE_MEDIA_DIR = join(process.cwd(), ".data", "fake-media");

const metaPath = (publicId: string) => join(FAKE_MEDIA_DIR, `${publicId.replaceAll("/", "__")}.json`);
const filePath = (publicId: string) => join(FAKE_MEDIA_DIR, publicId.replaceAll("/", "__"));

/** Called by the dev upload route: stores the file and returns what Cloudinary would. */
export async function storeFakeUpload(kind: MediaKind, file: File): Promise<StoredAsset> {
  await mkdir(FAKE_MEDIA_DIR, { recursive: true });
  const extension = (file.name.split(".").pop() ?? "").toLowerCase();
  const publicId = `portfolio/${kind}/${randomUUID()}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath(publicId), bytes);
  const asset: StoredAsset = {
    publicId,
    url: `/api/dev/fake-media/${publicId.replaceAll("/", "__")}`,
    format: extension === "jpeg" ? "jpg" : extension,
    bytes: bytes.length,
    width: null,
    height: null,
    resourceType: kind === "cv" ? "raw" : "image",
  };
  await writeFile(metaPath(publicId), JSON.stringify({ ...asset, contentType: file.type }));
  return asset;
}

export async function readFakeFile(name: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  if (name.includes("..") || name.includes("/") || name.includes("\\")) return null;
  try {
    const meta = JSON.parse(await readFile(join(FAKE_MEDIA_DIR, `${name}.json`), "utf8")) as { contentType: string };
    return { bytes: await readFile(join(FAKE_MEDIA_DIR, name)), contentType: meta.contentType || "application/octet-stream" };
  } catch {
    return null;
  }
}

export function createFakeStorage(): MediaStorage {
  return {
    configured: true,
    signUpload: (kind) => ({ uploadUrl: "/api/dev/fake-upload", fields: { kind } }),
    async fetchAsset(publicId) {
      try {
        const { contentType: _contentType, ...asset } = JSON.parse(await readFile(metaPath(publicId), "utf8")) as StoredAsset & {
          contentType: string;
        };
        return asset;
      } catch {
        return null;
      }
    },
    async destroy(publicId) {
      await rm(metaPath(publicId), { force: true });
      await rm(filePath(publicId), { force: true });
    },
  };
}
