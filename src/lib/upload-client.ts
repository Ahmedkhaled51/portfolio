"use client";

import { getUploadSignatureAction } from "@/app/admin/(dashboard)/media/actions";

export type UploadKind = "image" | "cv";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MB = 1024 * 1024;

/** Fast feedback in the browser. The server checks the stored file again (spec §13). */
export function precheckFile(file: File, kind: UploadKind): string | null {
  if (kind === "cv") {
    if (file.type !== "application/pdf") return "CV must be a PDF";
    if (file.size > 5 * MB) return "PDFs must be 5 MB or smaller";
    return null;
  }
  if (!IMAGE_TYPES[file.type]) return "Use JPG, PNG, WebP or AVIF";
  if (file.size > 10 * MB) return "Images must be 10 MB or smaller";
  return null;
}

export type UploadOutcome = { ok: true; publicId: string } | { ok: false; message: string; unauthorized?: boolean };

/** Signed upload straight from the browser to storage, with progress (0–1). */
export async function uploadFile(file: File, kind: UploadKind, onProgress?: (fraction: number) => void): Promise<UploadOutcome> {
  const signature = await getUploadSignatureAction(kind);
  if (!signature.ok) {
    if (signature.error === "UNAUTHORIZED") return { ok: false, message: "Your session expired, please log in again.", unauthorized: true };
    return { ok: false, message: signature.message ?? "Uploads aren't available right now." };
  }
  const form = new FormData();
  for (const [key, value] of Object.entries(signature.data.fields)) form.append(key, value);
  form.append("file", file);

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", signature.data.uploadUrl);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as { public_id?: string; error?: { message?: string } };
        if (xhr.status >= 200 && xhr.status < 300 && body.public_id) resolve({ ok: true, publicId: body.public_id });
        else resolve({ ok: false, message: body.error?.message ?? "The upload failed." });
      } catch {
        resolve({ ok: false, message: "The upload failed." });
      }
    };
    xhr.onerror = () => resolve({ ok: false, message: "The upload failed. Check your connection." });
    xhr.send(form);
  });
}
