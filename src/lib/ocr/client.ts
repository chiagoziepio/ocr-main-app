import "server-only";

import { OcrResponse, OcrServiceError } from "./types";

const DEFAULT_TIMEOUT_MS = 75_000;

function getRequiredEnv(
  name: "OCR_SERVICE_URL" | "OCR_SERVICE_SECRET",
): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
  return value;
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function requestOcrExtraction(
  formData: FormData,
): Promise<OcrResponse> {
  const baseUrl = getRequiredEnv("OCR_SERVICE_URL").replace(/\/$/, "");
  const secret = getRequiredEnv("OCR_SERVICE_SECRET");

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/v1/ocr/extract`, {
      method: "POST",
      headers: {
        "X-OCR-Service-Key": secret,
      },
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown network failure";
    throw new OcrServiceError(`OCR service is unavailable: ${message}`, 503);
  }

  const payload = await safeJson(response);
  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? String((payload as { detail: unknown }).detail)
        : "OCR request failed";
    throw new OcrServiceError(detail, response.status, payload);
  }

  return payload as OcrResponse;
}
