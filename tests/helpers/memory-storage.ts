import type { MediaKind, MediaStorage, StoredAsset } from "@/server/media/storage";

/** Test double: assets "already uploaded" by the browser, keyed by public id. */
export function createMemoryStorage(initial: StoredAsset[] = []) {
  const assets = new Map(initial.map((a) => [a.publicId, a]));
  const destroyed: string[] = [];
  const storage: MediaStorage = {
    configured: true,
    signUpload: (kind: MediaKind) => ({ uploadUrl: "memory://upload", fields: { kind } }),
    fetchAsset: async (publicId) => assets.get(publicId) ?? null,
    destroy: async (publicId) => {
      destroyed.push(publicId);
      assets.delete(publicId);
    },
  };
  return { storage, destroyed, add: (a: StoredAsset) => assets.set(a.publicId, a) };
}

export function asset(publicId: string, overrides: Partial<StoredAsset> = {}): StoredAsset {
  return {
    publicId,
    url: `https://res.cloudinary.com/demo/image/upload/${publicId}.png`,
    format: "png",
    bytes: 200_000,
    width: 800,
    height: 600,
    resourceType: "image",
    ...overrides,
  };
}
