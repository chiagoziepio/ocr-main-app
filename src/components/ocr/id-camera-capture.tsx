"use client";

import { useCallback, useRef, useState } from "react";
import Webcam from "react-webcam";

export type DocumentSide = "front" | "back";

interface IdCameraCaptureProps {
  side: DocumentSide;
  onCapture: (file: File) => void;
}

const videoConstraints: MediaTrackConstraints = {
  facingMode: {
    ideal: "environment",
  },
  width: {
    ideal: 1920,
  },
  height: {
    ideal: 1080,
  },
};

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [metadata, base64] = dataUrl.split(",");

  if (!metadata || !base64) {
    throw new Error("Invalid camera image.");
  }

  const mimeType = metadata.match(/^data:(.*?);base64$/)?.[1] ?? "image/jpeg";

  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new File([bytes], filename, {
    type: mimeType,
    lastModified: Date.now(),
  });
}

export function IdCameraCapture({ side, onCapture }: IdCameraCaptureProps) {
  const webcamRef = useRef<Webcam | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const capture = useCallback(() => {
    setCameraError(null);

    const screenshot = webcamRef.current?.getScreenshot();

    if (!screenshot) {
      setCameraError(
        "Unable to capture the image. Make sure the camera is ready and try again.",
      );
      return;
    }

    try {
      const file = dataUrlToFile(screenshot, `id-${side}-${Date.now()}.jpg`);

      onCapture(file);
    } catch {
      setCameraError("Unable to process the captured image. Please try again.");
    }
  }, [onCapture, side]);

  const sideLabel = side === "front" ? "FRONT" : "BACK";

  return (
    <div className="grid gap-4">
      <div>
        <p className="text-base font-semibold text-stone-900">
          Take a photo of the {side} of your ID
        </p>

        <p className="mt-1 text-sm leading-6 text-stone-600">
          Position the entire {side} side of the document inside the frame. Make
          sure all four corners are visible.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-stone-950">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          screenshotQuality={0.95}
          forceScreenshotSourceSize
          videoConstraints={videoConstraints}
          className="block aspect-4/3 w-full object-cover"
          onUserMedia={() => {
            setCameraReady(true);
            setCameraError(null);
          }}
          onUserMediaError={() => {
            setCameraReady(false);
            setCameraError(
              "Camera access is unavailable. Allow camera permission or use Upload ID instead.",
            );
          }}
        />

        {/* Camera frame overlay */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <div
            className="relative w-[88%] max-w-140 rounded-2xl"
            style={{
              aspectRatio: "85.6 / 53.98",
              boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.48)",
            }}
          >
            {/* Main frame */}
            <div className="absolute inset-0 rounded-2xl border border-white/70" />

            {/* Front / back instruction */}
            <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-xs font-bold tracking-[0.2em] text-white backdrop-blur">
              {sideLabel} SIDE
            </div>

            {/* Corner indicators */}
            <div className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-4 border-t-4 border-white" />

            <div className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-4 border-t-4 border-white" />

            <div className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-white" />

            <div className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-white" />
          </div>
        </div>

        {!cameraReady && !cameraError ? (
          <div className="absolute inset-x-0 bottom-4 flex justify-center">
            <span className="rounded-full bg-black/70 px-4 py-2 text-xs font-medium text-white">
              Starting camera...
            </span>
          </div>
        ) : null}
      </div>

      {cameraError ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {cameraError}
        </p>
      ) : null}

      <button
        type="button"
        onClick={capture}
        disabled={!cameraReady}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-stone-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Take {side} photo
      </button>
    </div>
  );
}
