import { NextResponse } from "next/server";

import { requestOcrExtraction } from "@/lib/ocr/client";
import { OcrServiceError } from "@/lib/ocr/types";
import { validateImageCandidate } from "@/lib/ocr/validation";

export const runtime = "nodejs";

function optionalString(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function POST(request: Request) {
  const incoming = await request.formData();
  const file = incoming.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ detail: "An identity document image is required." }, { status: 400 });
  }

  const validationErrors = validateImageCandidate(file);
  if (validationErrors.length > 0) {
    return NextResponse.json(
      { detail: validationErrors.join(" "), errors: validationErrors },
      { status: 422 },
    );
  }

  const outbound = new FormData();
  outbound.set("file", file, file.name || "identity-document");
  outbound.set("job_id", optionalString(incoming, "job_id") ?? crypto.randomUUID());

  for (const key of ["country", "document_type", "document_side", "language"] as const) {
    const value = optionalString(incoming, key);
    if (value) {
      outbound.set(key, value);
    }
  }

  try {
    const result = await requestOcrExtraction(outbound);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof OcrServiceError) {
      return NextResponse.json(
        { detail: error.message },
        { status: error.status >= 400 && error.status < 600 ? error.status : 502 },
      );
    }

    console.error("OCR route failed", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json({ detail: "Unable to process the document." }, { status: 500 });
  }
}
