"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";

import {
  IdCameraCapture,
  type DocumentSide,
} from "@/components/ocr/id-camera-capture";

import type { OcrResponse } from "@/lib/ocr/types";
import { validateImageCandidate } from "@/lib/ocr/validation";

const FIELD_LABELS: Record<string, string> = {
  full_name: "Full name",
  surname: "Surname",
  given_names: "Given names",
  document_number: "Document number",
  date_of_birth: "Date of birth",
  issue_date: "Issue date",
  expiry_date: "Expiry date",
  nationality: "Nationality",
  sex: "Sex",
  address: "Address",
  issuing_authority: "Issuing authority",
};

type CaptureMode = "camera" | "upload";

export default function ScanIdPage() {
  const [file, setFile] = useState<File | null>(null);

  const [country, setCountry] = useState("NG");
  const [documentType, setDocumentType] = useState("");

  const [documentSide, setDocumentSide] = useState<DocumentSide>("front");

  /**
   * Desktop initially gets upload.
   *
   * After hydration, phones/tablets switch to camera
   * when they have a coarse pointer and smaller viewport.
   */
  const [captureMode, setCaptureMode] = useState<CaptureMode>("upload");

  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<OcrResponse | null>(null);

  const [values, setValues] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);

  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );

  /**
   * Decide the default capture method.
   *
   * Desktop:
   * upload
   *
   * Mobile/tablet:
   * camera
   */
  useEffect(() => {
    const mobileOrTablet = window.matchMedia(
      "(max-width: 1024px) and (pointer: coarse)",
    ).matches;

    const handleSetCameraMode = () => {
      setCaptureMode(mobileOrTablet ? "camera" : "upload");
    };
    handleSetCameraMode();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  /**
   * Central image handler.
   *
   * Both:
   *
   * camera -> File
   * upload -> File
   *
   * eventually pass through this function.
   */
  function acceptFile(selected: File | null): boolean {
    setError(null);
    setResult(null);
    setValues({});

    if (!selected) {
      setFile(null);
      return false;
    }

    const errors = validateImageCandidate(selected);

    if (errors.length > 0) {
      setFile(null);
      setError(errors.join(" "));
      return false;
    }

    setFile(selected);

    return true;
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;

    const accepted = acceptFile(selected);

    if (!accepted) {
      event.target.value = "";
    }
  }

  function handleCameraCapture(capturedFile: File) {
    acceptFile(capturedFile);
  }

  function clearSelectedImage() {
    setFile(null);
    setError(null);
    setResult(null);
    setValues({});
  }

  function changeCaptureMode(mode: CaptureMode) {
    if (mode === captureMode) {
      return;
    }

    clearSelectedImage();
    setCaptureMode(mode);
  }

  function changeDocumentSide(side: DocumentSide) {
    if (side === documentSide) {
      return;
    }

    /**
     * Important:
     * don't allow an already-selected FRONT photo
     * to accidentally be submitted as BACK or vice versa.
     */
    clearSelectedImage();

    setDocumentSide(side);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file || loading) {
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();

    formData.set("file", file, file.name);
    formData.set("country", country);

    /**
     * Previously this was hardcoded:
     *
     * formData.set("document_side", "front")
     *
     * It now follows the side the user actually captured.
     */
    formData.set("document_side", documentSide);

    formData.set("language", "en");

    if (documentType) {
      formData.set("document_type", documentType);
    }

    try {
      const response = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as
        | OcrResponse
        | { detail?: string };

      if (!response.ok) {
        throw new Error(
          "detail" in payload && payload.detail ? payload.detail : "OCR failed",
        );
      }

      const ocr = payload as OcrResponse;

      setResult(ocr);

      setValues(
        Object.fromEntries(
          Object.entries(ocr.fields).map(([key, field]) => [
            key,
            field.normalized_value ?? field.raw_value ?? "",
          ]),
        ),
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to read this document.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(201,119,49,0.18),transparent_30%),linear-gradient(180deg,#f8f1e5_0%,#efe5d6_100%)] px-4 py-10 text-stone-900 sm:px-6">
      <section className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <div className="rounded-[28px] border border-amber-950/10 bg-white/80 p-6 shadow-[0_24px_80px_rgba(53,33,14,0.12)] backdrop-blur sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-900/70">
            Identity document OCR
          </p>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
            Scan an identity document
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600 sm:text-base">
            Take or upload a clear photo of your identity document. Make sure
            all four corners are visible and the information can be read
            clearly.
          </p>

          <form className="mt-8 grid gap-5" onSubmit={submit}>
            {/* Document information */}

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="grid gap-2 text-sm font-medium text-stone-700">
                Country
                <select
                  className="rounded-2xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-amber-700"
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                >
                  <option value="NG">Nigeria</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-medium text-stone-700">
                Document type
                <select
                  className="rounded-2xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-amber-700"
                  value={documentType}
                  onChange={(event) => setDocumentType(event.target.value)}
                >
                  <option value="">Detect automatically</option>

                  <option value="nin">NIN</option>

                  <option value="voter_card">Voter card</option>

                  <option value="drivers_licence">Driver&apos;s licence</option>
                </select>
              </label>

              <label className="grid gap-2 text-sm font-medium text-stone-700">
                Side to scan
                <select
                  className="rounded-2xl border border-stone-300 bg-white px-4 py-3 outline-none transition focus:border-amber-700"
                  value={documentSide}
                  onChange={(event) =>
                    changeDocumentSide(event.target.value as DocumentSide)
                  }
                >
                  <option value="front">Front</option>

                  <option value="back">Back</option>
                </select>
              </label>
            </div>

            {/* Capture mode selector */}

            <div className="grid gap-3">
              <p className="text-sm font-medium text-stone-700">
                How would you like to provide your ID?
              </p>

              <div className="grid grid-cols-2 rounded-2xl bg-stone-100 p-1">
                <button
                  type="button"
                  onClick={() => changeCaptureMode("camera")}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    captureMode === "camera"
                      ? "bg-stone-950 text-white shadow-sm"
                      : "text-stone-600 hover:bg-white"
                  }`}
                >
                  Snap ID
                </button>

                <button
                  type="button"
                  onClick={() => changeCaptureMode("upload")}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    captureMode === "upload"
                      ? "bg-stone-950 text-white shadow-sm"
                      : "text-stone-600 hover:bg-white"
                  }`}
                >
                  Upload ID
                </button>
              </div>
            </div>

            {/* Camera */}

            {captureMode === "camera" && !file ? (
              <IdCameraCapture
                side={documentSide}
                onCapture={handleCameraCapture}
              />
            ) : null}

            {/* Upload */}

            {captureMode === "upload" ? (
              <label className="grid gap-3 rounded-3xl border border-dashed border-amber-900/30 bg-amber-50/60 p-5 text-sm text-stone-700">
                <span className="text-base font-semibold text-stone-900">
                  {file
                    ? file.name
                    : `Upload the ${documentSide} side of your ID`}
                </span>

                <span>JPEG, PNG or WebP, max 8 MB</span>

                <input
                  className="block w-full cursor-pointer rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700 file:mr-4 file:rounded-full file:border-0 file:bg-stone-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-stone-50"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={chooseFile}
                />
              </label>
            ) : null}

            {/* Selected image preview */}

            {previewUrl ? (
              <div className="grid gap-3">
                <div className="overflow-hidden rounded-3xl bg-stone-950">
                  <Image
                    className="max-h-105 w-full object-contain"
                    src={previewUrl}
                    alt={`${documentSide} side of selected ID`}
                    width={1200}
                    height={760}
                    unoptimized
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {documentSide === "front" ? "Front" : "Back"} side
                    </p>

                    <p className="text-xs text-stone-500">
                      Check that the image is clear before continuing.
                    </p>
                  </div>

                  {captureMode === "camera" ? (
                    <button
                      type="button"
                      onClick={clearSelectedImage}
                      className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-50"
                    >
                      Retake photo
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Error */}

            {error ? (
              <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {/* Submit */}

            <button
              type="submit"
              disabled={!file || loading}
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-stone-950 px-6 py-3 text-sm font-semibold text-stone-50 transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Reading document..." : `Read ${documentSide} side`}
            </button>
          </form>
        </div>

        {/* OCR result */}

        <aside className="rounded-[28px] border border-stone-900/10 bg-stone-950 p-6 text-stone-50 shadow-[0_24px_80px_rgba(18,18,18,0.25)] sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-400">
                Extraction result
              </p>

              <h2 className="mt-3 text-2xl font-semibold">
                {result
                  ? result.document.document_type.replaceAll("_", " ")
                  : "Awaiting scan"}
              </h2>
            </div>

            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-stone-200">
              {result ? result.status.replaceAll("_", " ") : "idle"}
            </span>
          </div>

          <p className="mt-4 text-sm leading-7 text-stone-300">
            Review extracted values before saving them to your application.
          </p>

          {result?.warnings.length ? (
            <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
              {result.warnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
            </div>
          ) : null}

          <div className="mt-6 grid gap-4">
            {result ? (
              Object.entries(result.fields).map(([key, field]) => (
                <label
                  key={key}
                  className="grid gap-2 text-sm font-medium text-stone-200"
                >
                  {FIELD_LABELS[key] ?? key.replaceAll("_", " ")}

                  <input
                    className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-stone-50 outline-none transition focus:border-amber-400"
                    value={values[key] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [key]: event.target.value,
                      }))
                    }
                  />

                  <small className="text-xs font-normal leading-6 text-stone-400">
                    {field.confidence != null
                      ? `OCR confidence: ${Math.round(field.confidence * 100)}%`
                      : ""}

                    {field.warnings.length > 0
                      ? ` · ${field.warnings.join(" ")}`
                      : ""}
                  </small>
                </label>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-stone-400">
                No extraction yet. Take or upload an image and run OCR to review
                the normalized fields.
              </div>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
