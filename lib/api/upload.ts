import type { UploadUrlResponse } from "./dto";

export function uploadSignedFile(upload: UploadUrlResponse, file: File): Promise<Response> {
  const signal = AbortSignal.timeout(120_000);
  if (upload.method === "PUT") {
    return fetch(upload.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": upload.headers["Content-Type"] ?? file.type },
      body: file,
      signal,
    });
  }

  const body = new FormData();
  for (const [name, value] of Object.entries(upload.fields)) {
    body.append(name, value);
  }
  body.append("file", file);
  return fetch(upload.uploadUrl, { method: "POST", body, signal });
}
