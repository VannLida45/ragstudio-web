// Reading a server-sent event stream in the browser.
// No imports, so the unit tests can load this file on its own.

/** One server-sent event: its name and the data lines joined. */
export type StreamEvent = { event: string; data: string };

/** Splits an SSE stream into events. Comments (keep-alives) are skipped. */
export async function* readEvents(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // One event per blank line.
    let split = buffer.indexOf("\n\n");
    while (split !== -1) {
      const frame = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      const parsed = parseFrame(frame);
      if (parsed) yield parsed;
      split = buffer.indexOf("\n\n");
    }
  }
}

/** One frame ("event: token\ndata: hi") to an event. Null for a keep-alive. */
export function parseFrame(frame: string): StreamEvent | null {
  let event = "message";
  const data: string[] = [];

  for (const line of frame.split("\n")) {
    // ":" alone is the heartbeat comment.
    if (line.startsWith(":") || line.trim() === "") continue;
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
  }

  return data.length > 0 || event !== "message"
    ? { event, data: data.join("\n") }
    : null;
}

/** A token may be a plain string or a JSON string. Both read the same. */
export function readToken(data: string): string {
  const payload = readJson(data);
  if (typeof payload === "string") return payload;
  if (payload && typeof payload === "object") {
    if (typeof payload.text === "string") return payload.text;
    if (typeof payload.token === "string") return payload.token;
  }
  return data;
}

/** The data of a `done` or `error` event, when it is an object. */
export function readJson(data: string): Record<string, unknown> | string | null {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/** One field of an event payload, when it is a string. */
export function readField(
  payload: Record<string, unknown> | string | null,
  name: string,
): string | null {
  if (!payload || typeof payload !== "object") return null;
  const value = payload[name];
  return typeof value === "string" ? value : null;
}
