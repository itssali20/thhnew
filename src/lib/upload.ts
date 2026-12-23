import "server-only";
import { put } from "@vercel/blob";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import {
  MAX_DOCUMENT_SIZE,
  MAX_DOCUMENT_SIZE_LABEL,
  MAX_IMAGE_SIZE,
  MAX_IMAGE_SIZE_LABEL,
  MAX_MODEL_SIZE,
  MAX_MODEL_SIZE_LABEL,
  isAcceptedDocumentName,
  isAcceptedImageName,
  isAcceptedModelName,
} from "@/lib/upload-limits";

export type UploadResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

/**
 * Resolve a Vercel Blob read-write token. Prefers the standard
 * `BLOB_READ_WRITE_TOKEN`, but a connected store with a custom name is injected
 * as `<STORE>_READ_WRITE_TOKEN`, so we accept any of those too. Evaluated per
 * call (not at module load) so runtime-injected tokens are always picked up.
 */
export function resolveBlobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  const key = Object.keys(process.env).find(
    (k) => k.endsWith("_READ_WRITE_TOKEN") && process.env[k]
  );
  return key ? process.env[key] : undefined;
}

function safeName(name: string, fallbackExt = ".jpg"): string {
  const ext = path.extname(name).toLowerCase() || fallbackExt;
  const base = path
    .basename(name, path.extname(name))
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "file";
  // Caller adds a unique prefix; keep this readable.
  return `${base}${ext}`;
}

/**
 * Persist an uploaded design photo. Uses Vercel Blob when configured
 * (production), and falls back to writing into /public/uploads for local dev
 * so the flow works end-to-end without a token.
 */
export async function storeUpload(
  file: File,
  keyPrefix: string
): Promise<UploadResult> {
  if (!file || file.size === 0) return { ok: false, error: "No file provided." };
  if (file.size > MAX_IMAGE_SIZE) {
    return { ok: false, error: `File exceeds the ${MAX_IMAGE_SIZE_LABEL} limit.` };
  }
  if (!isAcceptedImageName(file.name, file.type)) {
    return { ok: false, error: "Use a JPG, PNG, WEBP or HEIC image." };
  }

  const filename = `${keyPrefix}-${safeName(file.name)}`;
  const blobToken = resolveBlobToken();

  try {
    if (blobToken) {
      const blob = await put(`design/${filename}`, file, {
        access: "public",
        addRandomSuffix: true,
        token: blobToken,
      });
      return { ok: true, url: blob.url };
    }

    // On Vercel the filesystem is read-only (except /tmp), so the public/uploads
    // fallback can't work in production, fail clearly instead of cryptically.
    if (process.env.VERCEL) {
      return {
        ok: false,
        error:
          "Photo storage isn't configured yet. Add a BLOB_READ_WRITE_TOKEN to enable uploads, you can still continue without a photo.",
      };
    }

    // Local dev fallback, write into public/uploads.
    const bytes = Buffer.from(await file.arrayBuffer());
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), bytes);
    return { ok: true, url: `/uploads/${filename}` };
  } catch (err) {
    console.error("[upload] failed:", err);
    return { ok: false, error: "Upload failed. Please try again." };
  }
}

type FileKind = {
  folder: string;
  maxSize: number;
  maxLabel: string;
  accepts: (name: string, type?: string) => boolean;
  rejection: string;
  fallbackExt: string;
  noun: string;
};

const DOCUMENT_KIND: FileKind = {
  folder: "documents",
  maxSize: MAX_DOCUMENT_SIZE,
  maxLabel: MAX_DOCUMENT_SIZE_LABEL,
  accepts: isAcceptedDocumentName,
  rejection: "Use a PDF or Word document.",
  fallbackExt: ".pdf",
  noun: "Document",
};

const MODEL_KIND: FileKind = {
  folder: "models",
  maxSize: MAX_MODEL_SIZE,
  maxLabel: MAX_MODEL_SIZE_LABEL,
  accepts: isAcceptedModelName,
  rejection: "Use a .glb 3D model file.",
  fallbackExt: ".glb",
  noun: "Model",
};

async function storeKindUpload(file: File, keyPrefix: string, kind: FileKind): Promise<UploadResult> {
  if (!file || file.size === 0) return { ok: false, error: "No file provided." };
  if (file.size > kind.maxSize) {
    return { ok: false, error: `File exceeds the ${kind.maxLabel} limit.` };
  }
  if (!kind.accepts(file.name, file.type)) return { ok: false, error: kind.rejection };

  const filename = `${keyPrefix}-${safeName(file.name, kind.fallbackExt)}`;
  const blobToken = resolveBlobToken();

  try {
    if (blobToken) {
      const blob = await put(`${kind.folder}/${filename}`, file, {
        access: "public",
        addRandomSuffix: true,
        token: blobToken,
      });
      return { ok: true, url: blob.url };
    }

    if (process.env.VERCEL) {
      return {
        ok: false,
        error: `${kind.noun} storage isn't configured yet. Add a BLOB_READ_WRITE_TOKEN to enable uploads, you can still continue without one.`,
      };
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), bytes);
    return { ok: true, url: `/uploads/${filename}` };
  } catch (err) {
    console.error(`[upload] ${kind.noun.toLowerCase()} upload failed:`, err);
    return { ok: false, error: "Upload failed. Please try again." };
  }
}

/**
 * Persist an uploaded PDF/Word document (installation guides, manuals,
 * wiring diagrams). Same Vercel Blob storage as storeUpload above, but its
 * own type/size allowlist and blob folder, a manual isn't a product photo.
 */
export function storeDocumentUpload(file: File, keyPrefix: string): Promise<UploadResult> {
  return storeKindUpload(file, keyPrefix, DOCUMENT_KIND);
}

/** Persist an uploaded .glb augmented-reality model, in its own blob folder. */
export function storeModelUpload(file: File, keyPrefix: string): Promise<UploadResult> {
  return storeKindUpload(file, keyPrefix, MODEL_KIND);
}
