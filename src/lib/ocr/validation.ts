export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface ImageCandidate {
  type: string;
  size: number;
}

export function validateImageCandidate(file: ImageCandidate): string[] {
  const errors: string[] = [];

  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    errors.push("Use a JPEG, PNG, or WebP image.");
  }

  if (file.size <= 0) {
    errors.push("The selected image is empty.");
  }

  if (file.size > MAX_IMAGE_BYTES) {
    errors.push("The image must be 8 MB or smaller.");
  }

  return errors;
}
