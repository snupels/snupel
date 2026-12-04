/* eslint-disable @typescript-eslint/no-require-imports -- Use actual request and response validation with mocked HTTP. */
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

function load(file, context = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, require, ...context });
  return exports;
}

const dto = load("lib/api/dto.ts");
const post = {
  uploadUrl: "https://uploads.example.invalid/",
  fields: { key: "test/key" },
  objectKey: "test/key",
  expiresIn: 600,
};
const put = { ...post, method: "PUT", fields: {}, headers: { "Content-Type": "image/png" } };
const profile = { contentType: "image/png", contentLength: 100 };
const mission = { stamp_id: 4, content_type: "image/png", contentLength: 100 };
const deploymentError = { error: "invalid_request", message: "Invalid request body." };
const unknownLength = { type: "extra_forbidden", loc: ["body", "contentLength"] };

function harness(...responses) {
  const calls = [];
  let token = "test-session";
  const repository = load("lib/api/repository.ts", {
    process, AbortSignal,
    fetch: async (url, options) => {
      calls.push({ url: new URL(url).pathname, body: JSON.parse(options.body), method: options.method, token: options.headers.Authorization });
      const [status, body, nextToken] = responses.shift();
      if (nextToken) token = nextToken;
      return { ok: status === 200, status, json: async () => body };
    },
  });
  const { api } = load("lib/api/service.ts", {
    require(name) {
      if (name === "./dto") return dto;
      if (name === "./repository") return repository;
      if (name === "../accountAddress") return {};
      return require(name);
    },
    window: {}, sessionStorage: { getItem: () => token },
  });
  return { api, calls, ApiError: repository.ApiError };
}

test("both upload endpoints retry the older service's body error with the original POST contract", async () => {
  const scenarios = [
    ["invalid_request", "/api/auth/profile-photo/upload-url", profile, api => api.createProfileUploadUrl(profile)],
    ["bad_request", "/api/stamp-submissions/upload-url", mission, api => api.stampSubmissions.createUploadUrl(mission)],
  ];
  for (const [error, url, body, sign] of scenarios) {
    const { api, calls } = harness([400, { ...deploymentError, error }], [200, post]);
    const upload = await sign(api);
    assert.equal(upload.method, "POST");
    assert.deepEqual(upload.fields, post.fields);
    const request = { url, method: "POST", token: "Bearer test-session" };
    const { contentLength, ...fallback } = body;
    assert.equal(contentLength, 100);
    assert.deepEqual(calls, [{ ...request, body }, { ...request, body: fallback }]);
  }
});

test("a standard extra-field error retries once and the new PUT contract needs one request", async () => {
  const legacy = harness([422, { detail: [unknownLength] }], [200, post]);
  assert.equal((await legacy.api.createProfileUploadUrl(profile)).method, "POST");
  assert.equal(legacy.calls.length, 2);

  const current = harness([200, put]);
  assert.equal((await current.api.createProfileUploadUrl(profile)).method, "PUT");
  assert.equal(current.calls.length, 1);
});

test("unrelated errors, replaced sessions and unsuccessful fallbacks preserve the original response", async () => {
  const failures = [
    [[[400, { ...deploymentError, message: "Image is too large." }]], 1],
    [[[400, { ...deploymentError, error: "bad_request" }]], 1],
    [[[422, { detail: [{ ...unknownLength, loc: ["body", "contentType"] }] }]], 1],
    [[[422, { detail: [unknownLength, { type: "missing", loc: ["body", "contentType"] }] }]], 1],
    [[[401, deploymentError]], 1],
    [[[400, deploymentError, "different-session"]], 1],
    [[[400, deploymentError], [503, {}]], 2],
    [[[400, deploymentError], [200, put]], 2],
  ];
  for (const [responses, attempts] of failures) {
    const [[status, body]] = responses;
    const { api, calls, ApiError } = harness(...responses);
    await assert.rejects(api.createProfileUploadUrl(profile), error =>
      error instanceof ApiError && error.status === status && error.body === body
    );
    assert.equal(calls.length, attempts);
  }
});
