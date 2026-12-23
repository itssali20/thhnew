import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireEmployee } from "@/lib/rbac/permissions";
import { resolveBlobToken } from "@/lib/upload";
import {
  MAX_DOCUMENT_SIZE,
  MAX_IMAGE_SIZE,
  ACCEPTED_DOCUMENT_TYPES,
  ACCEPTED_DOCUMENT_EXTENSIONS,
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_IMAGE_EXTENSIONS,
  ACCEPTED_MODEL_TYPES,
  ACCEPTED_MODEL_EXTENSIONS,
  MAX_MODEL_SIZE,
  fileExtension,
} from "@/lib/upload-limits";

/**
 * Issues a short-lived token so the browser can upload a document straight to
 * Vercel Blob.
 *
 * Server Actions (and any serverless function) cap the request body at 4.5 MB
 * on Vercel, so routing a large manual through one fails with a 413 no matter
 * what bodySizeLimit says. Here only the token negotiation touches the server;
 * the file itself goes browser -> Blob directly, lifting the ceiling to the
 * document limit we actually want to enforce.
 */
export async function POST(request: Request): Promise<NextResponse> {
  // Reject anonymous callers before handing out an upload token.
  try {
    await requireEmployee();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = resolveBlobToken();
  if (!token) {
    return NextResponse.json(
      { error: "Document storage isn't configured yet (missing BLOB_READ_WRITE_TOKEN)." },
      { status: 500 }
    );
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      token,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const kind = clientPayload === "image" ? "image" : clientPayload === "model" ? "model" : "document";
        const ext = fileExtension(pathname);

        // The extension is authoritative: a Windows box with no registered
        // MIME for .pdf sends application/octet-stream for an ordinary PDF,
        // and the same happens for photos and .glb files, so octet-stream
        // must be allowed through here while the extension does the real
        // filtering.
        const rules = {
          image: {
            extensions: ACCEPTED_IMAGE_EXTENSIONS,
            types: ACCEPTED_IMAGE_TYPES,
            max: MAX_IMAGE_SIZE,
            message: "Use a JPG, PNG, WEBP, AVIF or HEIC image.",
          },
          document: {
            extensions: ACCEPTED_DOCUMENT_EXTENSIONS,
            types: ACCEPTED_DOCUMENT_TYPES,
            max: MAX_DOCUMENT_SIZE,
            message: "Use a PDF or Word document.",
          },
          model: {
            extensions: ACCEPTED_MODEL_EXTENSIONS,
            types: ACCEPTED_MODEL_TYPES,
            max: MAX_MODEL_SIZE,
            message: "Use a .glb 3D model file.",
          },
        }[kind];
        if (!rules.extensions.includes(ext)) throw new Error(rules.message);

        return {
          allowedContentTypes: [...rules.types, "application/octet-stream"],
          maximumSizeInBytes: rules.max,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // Nothing to persist here: the URL is returned to the browser, which
        // puts it in the form's hidden input and saves it with the product.
      },
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed." },
      { status: 400 }
    );
  }
}
