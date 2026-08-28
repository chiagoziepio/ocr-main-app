import assert from "node:assert/strict";
import test from "node:test";

import { validateImageCandidate } from "./validation.ts";

test("accepts a supported image within the size limit", () => {
  const result = validateImageCandidate({ type: "image/jpeg", size: 2_000_000 });
  assert.deepEqual(result, []);
});

test("rejects unsupported media types", () => {
  const result = validateImageCandidate({ type: "application/pdf", size: 100_000 });
  assert.ok(result.some((message) => message.includes("JPEG, PNG, or WebP")));
});

test("rejects files larger than eight MiB", () => {
  const result = validateImageCandidate({ type: "image/png", size: 8 * 1024 * 1024 + 1 });
  assert.ok(result.some((message) => message.includes("8 MB")));
});
