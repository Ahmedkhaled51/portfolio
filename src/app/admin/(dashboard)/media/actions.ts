"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import type { ActionResult } from "@/lib/action-result";
import type { MediaMetaInput } from "@/lib/validation/media";
import { asAdmin } from "@/server/admin-action";
import {
  deleteMedia,
  getMediaStorage,
  listMedia,
  replaceMedia,
  saveUploadedMedia,
  updateMediaMeta,
  type MediaItem,
  type MediaKind,
  type SignedUpload,
} from "@/server/media";

const MEDIA_TAG = "media";
const isKind = (k: unknown): k is MediaKind => k === "image" || k === "cv";

export async function getUploadSignatureAction(kind: MediaKind): Promise<ActionResult<SignedUpload>> {
  return asAdmin(async () => {
    if (!isKind(kind)) return { ok: false, error: "VALIDATION" };
    const storage = getMediaStorage();
    if (!storage.configured) return { ok: false, error: "STORAGE", message: "Cloudinary isn't set up yet" };
    return { ok: true, data: storage.signUpload(kind) };
  });
}

export async function saveUploadedMediaAction(
  input: { publicId: string; kind: MediaKind } & MediaMetaInput,
): Promise<ActionResult<MediaItem>> {
  return asAdmin(async () => {
    if (!isKind(input.kind) || typeof input.publicId !== "string") return { ok: false, error: "VALIDATION" };
    const result = await saveUploadedMedia(getDb(), getMediaStorage(), input);
    if (result.ok) updateTag(MEDIA_TAG);
    return result;
  });
}

export async function listMediaAction(filters: { kind?: MediaKind } = {}): Promise<ActionResult<MediaItem[]>> {
  return asAdmin(async () => ({ ok: true, data: await listMedia(getDb(), { kind: isKind(filters.kind) ? filters.kind : undefined }) }));
}

export async function updateMediaMetaAction(id: string, input: MediaMetaInput): Promise<ActionResult<MediaItem>> {
  return asAdmin(async () => {
    const result = await updateMediaMeta(getDb(), id, input);
    if (result.ok) updateTag(MEDIA_TAG);
    return result;
  });
}

export async function deleteMediaAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    const result = await deleteMedia(getDb(), getMediaStorage(), id);
    if (result.ok) updateTag(MEDIA_TAG);
    return result;
  });
}

export async function replaceMediaAction(id: string, publicId: string): Promise<ActionResult<MediaItem>> {
  return asAdmin(async () => {
    const result = await replaceMedia(getDb(), getMediaStorage(), id, publicId);
    if (result.ok) updateTag(MEDIA_TAG);
    return result;
  });
}
