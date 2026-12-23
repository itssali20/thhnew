/**
 * Upload limits and accepted types, shared by the browser and the server.
 *
 * Deliberately free of "server-only" imports so the admin upload components can
 * validate a pick before sending it, and the API route can enforce the same
 * rule when issuing a Blob token.
 */

/**
 * Documents upload straight from the browser to Vercel Blob (see
 * /api/admin/blob-upload), so this is a real ceiling rather than one bounded by
 * the 4.5 MB serverless request-body cap that applies to Server Actions.
 */
export const MAX_DOCUMENT_SIZE = 50 * 1024 * 1024; // 50 MB
export const MAX_DOCUMENT_SIZE_LABEL = "50 MB";

export const ACCEPTED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/x-pdf",
  "application/acrobat",
  "applications/vnd.pdf",
  "text/pdf",
  "text/x-pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const ACCEPTED_DOCUMENT_EXTENSIONS = [".pdf", ".doc", ".docx"];

/**
 * Images upload straight to Blob too (see /api/admin/blob-upload), so this is
 * likewise a real ceiling rather than the 4.5 MB serverless body cap.
 */
export const MAX_IMAGE_SIZE = 50 * 1024 * 1024; // 50 MB
export const MAX_IMAGE_SIZE_LABEL = "50 MB";

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/avif",
];

export const ACCEPTED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif"];

/** Lowercased extension including the dot, "" when the name has none. */
export function fileExtension(name: string): string {
  const match = name.match(/\.[a-z0-9]+$/i);
  return match ? match[0].toLowerCase() : "";
}

/**
 * Whether a picked file is an acceptable document.
 *
 * The browser's reported MIME type can't be trusted on its own: a Windows
 * machine with no `Content Type` registered for `.pdf` makes Chrome send
 * `application/octet-stream` (or an empty string) for a perfectly ordinary PDF,
 * which a MIME-only allowlist rejects. So the extension is authoritative, and
 * the MIME type is only consulted when the extension is unfamiliar.
 */
export function isAcceptedDocumentName(name: string, type?: string): boolean {
  if (ACCEPTED_DOCUMENT_EXTENSIONS.includes(fileExtension(name))) return true;
  return !!type && ACCEPTED_DOCUMENT_TYPES.includes(type);
}

/** Same extension-first rule as isAcceptedDocumentName, for photos. */
export function isAcceptedImageName(name: string, type?: string): boolean {
  if (ACCEPTED_IMAGE_EXTENSIONS.includes(fileExtension(name))) return true;
  return !!type && ACCEPTED_IMAGE_TYPES.includes(type);
}

/**
 * Augmented-reality models upload straight to Blob like documents. Only binary
 * glTF (.glb) is accepted: it is a single self-contained file, which is what
 * both Android's Scene Viewer and iOS Quick Look (via model-viewer) need.
 */
export const MAX_MODEL_SIZE = 50 * 1024 * 1024; // 50 MB
export const MAX_MODEL_SIZE_LABEL = "50 MB";
export const ACCEPTED_MODEL_TYPES = ["model/gltf-binary"];
export const ACCEPTED_MODEL_EXTENSIONS = [".glb"];

export function isAcceptedModelName(name: string, type?: string): boolean {
  if (ACCEPTED_MODEL_EXTENSIONS.includes(fileExtension(name))) return true;
  return !!type && ACCEPTED_MODEL_TYPES.includes(type);
}
