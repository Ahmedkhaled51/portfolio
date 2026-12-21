import { createHash } from "node:crypto";
import { IMAGE_FORMATS, type MediaKind, type MediaStorage, type StoredAsset } from "./storage";

const UNSIGNED_KEYS = new Set(["file", "api_key", "resource_type", "cloud_name", "signature"]);

/** Cloudinary request signature: SHA-1 of the sorted `k=v&…` params followed by the API secret. */
export function cloudinarySignature(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.entries(params)
    .filter(([key, value]) => !UNSIGNED_KEYS.has(key) && value !== "" && value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

type Config = { cloudName: string; apiKey: string; apiSecret: string };

const resourceType = (kind: MediaKind) => (kind === "cv" ? "raw" : "image");

type CloudinaryResource = {
  public_id: string;
  secure_url: string;
  format?: string;
  bytes: number;
  width?: number;
  height?: number;
  resource_type: "image" | "raw";
};

export function createCloudinaryStorage({ cloudName, apiKey, apiSecret }: Config): MediaStorage {
  const api = `https://api.cloudinary.com/v1_1/${cloudName}`;
  const timestamp = () => String(Math.floor(Date.now() / 1000));

  return {
    configured: true,

    signUpload(kind) {
      const params: Record<string, string> = { timestamp: timestamp(), folder: `portfolio/${kind}` };
      // allowed_formats lets Cloudinary refuse wrong types early; the server re-checks anyway.
      if (kind === "image") params.allowed_formats = IMAGE_FORMATS.join(",");
      return {
        uploadUrl: `${api}/${resourceType(kind)}/upload`,
        fields: { ...params, api_key: apiKey, signature: cloudinarySignature(params, apiSecret) },
      };
    },

    async fetchAsset(publicId, kind): Promise<StoredAsset | null> {
      const type = resourceType(kind);
      const response = await fetch(`${api}/resources/${type}/upload/${encodeURIComponent(publicId).replace(/%2F/g, "/")}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` },
        cache: "no-store",
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Cloudinary lookup failed (${response.status})`);
      const r = (await response.json()) as CloudinaryResource;
      // Raw resources have no `format`; their public id keeps the extension.
      const format = r.format ?? r.public_id.split(".").pop() ?? "";
      return {
        publicId: r.public_id,
        url: r.secure_url,
        format,
        bytes: r.bytes,
        width: r.width ?? null,
        height: r.height ?? null,
        resourceType: r.resource_type,
      };
    },

    async destroy(publicId, kind) {
      const params = { public_id: publicId, timestamp: timestamp(), invalidate: "true" };
      const body = new URLSearchParams({ ...params, api_key: apiKey, signature: cloudinarySignature(params, apiSecret) });
      const response = await fetch(`${api}/${resourceType(kind)}/destroy`, { method: "POST", body });
      if (!response.ok) throw new Error(`Cloudinary destroy failed (${response.status})`);
    },
  };
}
