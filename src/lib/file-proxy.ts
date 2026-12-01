// Passes a knowledge base file on to the browser. Server side only.
//
// The backend gives a short-lived MinIO address for a document's file, on a
// private network the browser cannot reach. Our server reads the file there
// and sends it on from our own address.

/**
 * The content type each knowledge base file is sent with. Only these: the
 * file is served from our own address, so a type the browser would run (such
 * as HTML) must never get through. Markdown is shown as plain text.
 */
const FILE_CONTENT_TYPES: Record<string, string> = {
  PDF: "application/pdf",
  TXT: "text/plain; charset=utf-8",
  MD: "text/plain; charset=utf-8",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/** A document id: a UUID. Checked before it goes into a backend path. */
export const DOCUMENT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The file name in a Content-Disposition header, or in the address. */
function fileNameOf(address: string, disposition: string | null): string {
  const fromHeader =
    /filename\*=UTF-8''([^;]+)/i.exec(disposition ?? "")?.[1] ??
    /filename="?([^";]+)"?/i.exec(disposition ?? "")?.[1];
  const fromPath = new URL(address).pathname.split("/").pop() ?? "";
  try {
    return decodeURIComponent(fromHeader ?? fromPath);
  } catch {
    return fromHeader ?? fromPath;
  }
}

/** PDF, TXT, … from a file name, or null when it has no known extension. */
function fileTypeOf(name: string): string | null {
  const extension = name.split(".").pop()?.toUpperCase() ?? "";
  return extension in FILE_CONTENT_TYPES ? extension : null;
}

/**
 * Reads the file at `address` and returns it as our own response.
 *
 * `typeHint` (PDF, TXT, …) is only used when the file's own name has no known
 * extension, and it can only pick one of the safe types above. `logLabel`
 * says which file failed in the server log; never put the address in a log,
 * because it is a signed link to the file.
 */
export async function sendFile(
  address: string,
  typeHint: string | null,
  logLabel: string,
): Promise<Response> {
  let file: Response;
  try {
    file = await fetch(address, { cache: "no-store" });
  } catch {
    console.warn(`[file] could not be reached: ${logLabel}`);
    return Response.json({ errorCode: "SOURCE_UNREACHABLE" }, { status: 502 });
  }
  if (!file.ok || !file.body) {
    console.warn(`[file] -> ${file.status}: ${logLabel}`);
    return Response.json({ errorCode: "SOURCE_UNREACHABLE" }, { status: 502 });
  }

  const name = fileNameOf(address, file.headers.get("content-disposition"));
  const hint = typeHint?.toUpperCase() ?? null;
  const type =
    fileTypeOf(name) ?? (hint && hint in FILE_CONTENT_TYPES ? hint : null);

  return new Response(file.body, {
    headers: {
      "Content-Type": type
        ? FILE_CONTENT_TYPES[type]
        : "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
      "X-Content-Type-Options": "nosniff",
      // The backend's address only lives a few minutes; so does this copy.
      "Cache-Control": "private, max-age=60",
    },
  });
}
