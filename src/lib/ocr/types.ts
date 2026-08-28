export type OcrProvider = "paddle" | "openai";
export type OcrStatus = "completed" | "review_required" | "unsupported" | "failed";
export type DocumentType = "nin" | "voter_card" | "drivers_licence" | "unknown";
export type DocumentSide = "front" | "back" | "unknown";

export interface OcrPoint {
  x: number;
  y: number;
}

export interface OcrLine {
  text: string;
  confidence: number | null;
  polygon: OcrPoint[];
}

export interface ExtractedField {
  raw_value: string | null;
  normalized_value: string | null;
  confidence: number | null;
  source_line_indexes: number[];
  warnings: string[];
}

export interface DocumentClassification {
  country: string | null;
  document_type: DocumentType;
  version: string | null;
  side: DocumentSide;
  confidence: number | null;
}

export interface OcrResponse {
  job_id: string;
  status: OcrStatus;
  provider: OcrProvider;
  document: DocumentClassification;
  fields: Record<string, ExtractedField>;
  raw_lines: OcrLine[];
  warnings: string[];
  requires_manual_review: boolean;
  provider_metadata: Record<string, unknown>;
}

export class OcrServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "OcrServiceError";
  }
}
