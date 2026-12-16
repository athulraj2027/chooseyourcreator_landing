import { api, ApiError } from "./api";

export type UploadPurpose =
  | "AVATAR"
  | "BRAND_LOGO"
  | "DELIVERABLE_SUBMISSION"
  | "DELIVERABLE_THUMBNAIL"
  | "DISPUTE_EVIDENCE"
  | "CHAT_ATTACHMENT"
  | "TICKET_ATTACHMENT";

export type UploadRecord = { id: string; publicUrl: string | null; status: string; originalFilename: string };

/**
 * presign -> PUT straight to storage -> complete. Resolves with the READY upload record;
 * pass its `id` to whatever attaches it (avatarUploadId, attachmentUploadId, ...).
 */
export async function uploadFile(file: File, purpose: UploadPurpose): Promise<UploadRecord> {
  const contentType = file.type || "application/octet-stream";
  const presigned = await api<{
    upload: UploadRecord;
    uploadRequest: { url: string; method: string; headers: Record<string, string> };
  }>("/uploads/presign", {
    method: "POST",
    body: { purpose, fileName: file.name, contentType, sizeBytes: file.size },
  });

  let put: Response;
  try {
    put = await fetch(presigned.uploadRequest.url, {
      method: presigned.uploadRequest.method,
      headers: presigned.uploadRequest.headers,
      body: file,
    });
  } catch {
    throw new ApiError(0, "UPLOAD_FAILED", "The file could not be uploaded. Check your connection and try again.");
  }
  if (!put.ok) throw new ApiError(put.status, "UPLOAD_FAILED", "The file could not be uploaded.");

  const done = await api<{ upload: UploadRecord }>(`/uploads/${presigned.upload.id}/complete`, { method: "POST" });
  return done.upload;
}
