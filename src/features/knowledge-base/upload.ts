// Sending a file from the browser to our own routes, which forward it to the
// API. Not a server action: those take 1 MB and a document may be 20 MB.

import type { DocumentResponse } from "./types";

/** Thrown when an upload fails. `errorCode` picks the message to show. */
export class UploadError extends Error {
  errorCode: string;

  constructor(errorCode: string) {
    super(errorCode);
    this.name = "UploadError";
    this.errorCode = errorCode;
  }
}

async function send(url: string, method: string, file: File) {
  const body = new FormData();
  body.append("file", file);

  // No Content-Type header: fetch sets the multipart one itself.
  const response = await fetch(url, { method, body });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new UploadError(payload?.errorCode ?? `HTTP_${response.status}`);
  }
  return payload as DocumentResponse;
}

/** Adds one file to the knowledge base. */
export function uploadDocument(chatbotId: string, file: File) {
  return send(`/api/chatbots/${chatbotId}/documents`, "POST", file);
}

/** Replaces the file behind one document, keeping its name and its place. */
export function replaceDocumentFile(
  chatbotId: string,
  documentId: string,
  file: File,
) {
  return send(
    `/api/chatbots/${chatbotId}/documents/${documentId}/file`,
    "PUT",
    file,
  );
}
