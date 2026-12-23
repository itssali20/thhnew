"use server";

import { requireEmployee } from "@/lib/rbac/permissions";
import { storeUpload, storeDocumentUpload, storeModelUpload } from "@/lib/upload";

export type AdminUploadResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

/**
 * Upload an image from any admin form and get back a hosted URL. Backed by the
 * same Vercel Blob storage the storefront photo uploads use. Called immediately
 * on file-select by <ImageUploadField>, which stores the returned URL in a
 * hidden input so the parent form submits it exactly like the old link field.
 */
export async function uploadAdminImage(formData: FormData): Promise<AdminUploadResult> {
  await requireEmployee();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "No file selected." };
  }

  const prefix = String(formData.get("prefix") ?? "admin").replace(/[^a-z0-9-]/gi, "") || "admin";
  return storeUpload(file, prefix);
}

/**
 * Upload a PDF/Word document from an admin product form and get back a
 * hosted URL. Same flow as uploadAdminImage above, called on file-select by
 * <DocumentUploadField>, which replaces the old "paste a link" text inputs
 * for Installation PDF / User Manual / Wiring Diagram / Smart App Setup Guide.
 */
export async function uploadAdminDocument(formData: FormData): Promise<AdminUploadResult> {
  await requireEmployee();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "No file selected." };
  }

  const prefix = String(formData.get("prefix") ?? "admin").replace(/[^a-z0-9-]/gi, "") || "admin";
  return storeDocumentUpload(file, prefix);
}

/** Upload a .glb AR model from the admin product form; same flow as uploadAdminDocument. */
export async function uploadAdminModel(formData: FormData): Promise<AdminUploadResult> {
  await requireEmployee();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "No file selected." };
  }

  const prefix = String(formData.get("prefix") ?? "admin").replace(/[^a-z0-9-]/gi, "") || "admin";
  return storeModelUpload(file, prefix);
}
