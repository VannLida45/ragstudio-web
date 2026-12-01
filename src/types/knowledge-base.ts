// Types for the documents and web pages behind a chatbot's answers.

/** Where one source came from. */
export type SourceKind = "FILE" | "URL";

/** Processing state of one source. */
export type DocumentStatus = "QUEUED" | "PROCESSING" | "READY" | "FAILED";

/** One document or scraped page in the knowledge base. */
export type KnowledgeSource = {
  id: string;
  kind: SourceKind;
  /** File name, or the page URL without the scheme. */
  name: string;
  /** "PDF", "DOCX", "TXT", "MD", "XLSX" or "Web page". */
  typeLabel: string;
  /** The page address, for a scraped page. null for an uploaded file. */
  sourceUrl: string | null;
  /** Size in bytes. null for a web page. */
  sizeBytes: number | null;
  status: DocumentStatus;
  /** Why it failed. Only set when status is "FAILED". */
  failureReason: string | null;
  /** Vector chunks the document was split into. 0 until it is READY. */
  chunks: number;
  /** ISO date the file was uploaded or the page imported. */
  uploadedAt: string;
  /** ISO date of the last successful indexing. null until it is READY. */
  lastIndexedAt: string | null;
};
