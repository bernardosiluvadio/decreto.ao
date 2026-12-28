export function isAllowedOrigin(origin, allowedOrigins) {
  if (!origin) return true;
  return allowedOrigins.includes(origin);
}

export class RequestBodyTooLargeError extends Error {
  constructor() {
    super("Request body exceeds the configured limit");
    this.name = "RequestBodyTooLargeError";
  }
}

export async function readBoundedBody(request, maxBytes) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new RequestBodyTooLargeError();
  }

  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new RequestBodyTooLargeError();
      }

      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return chunks.join("");
  } finally {
    reader.releaseLock();
  }
}

export function validateCitationReferences(answer, sourceCount) {
  const references = [];
  const invalidReferences = [];
  const pattern = /\[(\d+(?:\s*,\s*\d+)*)\]/g;
  let match;

  while ((match = pattern.exec(answer)) !== null) {
    for (const token of match[1].split(",")) {
      const reference = Number(token.trim());
      if (!references.includes(reference)) references.push(reference);
      if (!Number.isInteger(reference) || reference < 1 || reference > sourceCount) {
        if (!invalidReferences.includes(reference)) invalidReferences.push(reference);
      }
    }
  }

  return {
    valid: references.length > 0 && invalidReferences.length === 0,
    references,
    invalidReferences,
  };
}
