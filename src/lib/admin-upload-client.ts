"use client";

import { upload } from "@vercel/blob/client";
import { uploadAdminImage, uploadAdminDocument } from "@/actions/admin-upload";
import {
  MAX_IMAGE_SIZE,
  MAX_IMAGE_SIZE_LABEL,
  MAX_DOCUMENT_SIZE,
  MAX_DOCUMENT_SIZE_LABEL,
  isAcceptedImageName,
  isAcceptedDocumentName,
} from "@/lib/upload-limits";

export type ClientUploadResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Upload an admin file straight from the browser to Vercel Blob.
 *
 * Server Actions cap the request body at 4.5 MB on Vercel, so a large photo or
 * manual fails with a 413 there no matter what bodySizeLimit says. Sending the
 * file directly to Blob keeps the serverless function out of the data path, so
 * the only ceiling is the one we choose to enforce. Falls back to the Server
 * Action for local dev, which has no Blob token and writes to public/uploads.
 */
export async function uploadAdminFile(
  file: File,
  prefix: string,
  kind: "image" | "document"
): Promise<ClientUploadResult> {
  const isImage = kind === "image";

  // Fail fast in the browser rather than after transferring the whole file.
  const accepted = isImage
    ? isAcceptedImageName(file.name, file.type)
    : isAcceptedDocumentName(file.name, file.type);
  if (!accepted) {
    return {
      ok: false,
      error: isImage
        ? "Use a JPG, PNG, WEBP, AVIF or HEIC image."
        : "Use a PDF or Word document.",
    };
  }

  const maxSize = isImage ? MAX_IMAGE_SIZE : MAX_DOCUMENT_SIZE;
  const maxLabel = isImage ? MAX_IMAGE_SIZE_LABEL : MAX_DOCUMENT_SIZE_LABEL;
  if (file.size > maxSize) {
    return { ok: false, error: `File exceeds the ${maxLabel} limit.` };
  }

  try {
    const blob = await upload(`${prefix}-${file.name}`, file, {
      access: "public",
      handleUploadUrl: "/api/admin/blob-upload",
      clientPayload: kind,
    });
    return { ok: true, url: blob.url };
  } catch (err) {
    // No Blob token (local dev): the Server Action still works for dev-sized
    // files. In production a genuine failure surfaces the original message.
    const fd = new FormData();
    fd.set("file", file);
    fd.set("prefix", prefix);
    const res = isImage ? await uploadAdminImage(fd) : await uploadAdminDocument(fd);
    if (res.ok) return { ok: true, url: res.url };
    return {
      ok: false,
      error: err instanceof Error && err.message ? err.message : res.error || "Upload failed.",
    };
  }
}
