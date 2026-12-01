// Uploading one file from the create wizard, with a progress number.
//
// `fetch` cannot report how much of a file has left the browser, so this uses
// XMLHttpRequest. It posts to the same route as the knowledge base tab.

import type { DocumentResponse } from "@/features/knowledge-base/types";
import { UploadError } from "@/features/knowledge-base/upload";

/**
 * Adds one file to the chatbot's knowledge base.
 *
 * `onPercent` gets 0–100 as the file leaves the browser. At 100 our server
 * still has to pass the file on to the API, so the answer comes a moment later.
 */
export function uploadWithProgress(
  chatbotId: string,
  file: File,
  onPercent: (percent: number) => void,
): Promise<DocumentResponse> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", file);

    const request = new XMLHttpRequest();
    request.open("POST", `/api/chatbots/${chatbotId}/documents`);
    request.responseType = "json";

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onPercent(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      const payload = request.response as
        | (DocumentResponse & { errorCode?: string })
        | null;
      if (request.status >= 200 && request.status < 300 && payload) {
        resolve(payload);
      } else {
        reject(new UploadError(payload?.errorCode ?? `HTTP_${request.status}`));
      }
    };
    request.onerror = () => reject(new UploadError("UPLOAD_FAILED"));

    // No Content-Type header: the browser sets the multipart one itself.
    request.send(body);
  });
}
