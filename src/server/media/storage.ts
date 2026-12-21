/** "image" = photos and art; "cv" = the CV PDF (the only allowed PDF). */
export type MediaKind = "image" | "cv";

/** Where the browser posts the file, and the form fields to send with it. */
export type SignedUpload = { uploadUrl: string; fields: Record<string, string> };

/** What the storage says it actually holds (never trust the browser's claims). */
export type StoredAsset = {
  publicId: string;
  url: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  resourceType: "image" | "raw";
};

export interface MediaStorage {
  configured: boolean;
  signUpload(kind: MediaKind): SignedUpload;
  fetchAsset(publicId: string, kind: MediaKind): Promise<StoredAsset | null>;
  destroy(publicId: string, kind: MediaKind): Promise<void>;
}

export const IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"] as const;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_BYTES = 5 * 1024 * 1024;

/** Server-side upload rules (spec §13). */
export function checkAsset(kind: MediaKind, asset: StoredAsset): { ok: true } | { ok: false; reason: string } {
  const format = asset.format.toLowerCase();
  if (kind === "cv") {
    if (format !== "pdf") return { ok: false, reason: "CV must be a PDF" };
    if (asset.bytes > MAX_PDF_BYTES) return { ok: false, reason: "PDFs must be 5 MB or smaller" };
    return { ok: true };
  }
  if (!(IMAGE_FORMATS as readonly string[]).includes(format)) return { ok: false, reason: "Use JPG, PNG, WebP or AVIF" };
  if (asset.bytes > MAX_IMAGE_BYTES) return { ok: false, reason: "Images must be 10 MB or smaller" };
  return { ok: true };
}

export function kindOfFormat(format: string): MediaKind {
  return format.toLowerCase() === "pdf" ? "cv" : "image";
}
