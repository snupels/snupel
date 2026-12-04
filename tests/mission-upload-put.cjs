/* eslint-disable @typescript-eslint/no-require-imports -- Isolated presigned PUT upload check; no network or DB. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { test } = require('node:test');
function findForm(tree) {
  if (!tree || typeof tree !== 'object') return;
  if (Array.isArray(tree)) return tree.map(findForm).find(Boolean);
  return tree.type === 'form' ? tree : findForm(tree.props?.children);
}
test('mission photos use presigned PUT with the signed content type when the API asks for it', async () => {
  const photo = { type: 'image/png', size: 1 };
  const state = [{ title: 'test', representativeImageUrl: '/test.png' }, { stops: [{ stampId: 1 }] }, false, '', [photo], false, false, false, ''];
  const refs = [], requests = [], submissions = [];
  let index = 0, refIndex = 0;
  const exports = {};
  const upload = {};
  const uploadSource = fs.readFileSync('lib/api/upload.ts', 'utf8');
  vm.runInNewContext(ts.transpileModule(uploadSource, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, {
    exports: upload,
    FormData: class { constructor() { throw new Error('PUT uploads must not build a form'); } },
    AbortSignal: { timeout(ms) { return { timeout: ms }; } },
    fetch: async (url, options) => { requests.push({ url, ...options }); return { ok: true }; },
  });
  const source = fs.readFileSync('components/MissionDetailPage.tsx', 'utf8') + '\nexport { MissionDetailContent };';
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
    exports,
    require(name) {
      if (name === 'react') return {
        useState() { const i = index++; return [state[i], value => { state[i] = value; }]; },
        useRef(value) { return refs[refIndex++] ??= { current: value }; },
        useMemo(fn) { return fn(); }, useEffect() {},
      };
      if (name === '@/lib/api/service') return { api: { hasToken: () => true, stampSubmissions: {
        createUploadUrl: async input => {
          assert.equal(input.content_type, 'image/png');
          assert.equal(input.contentLength, photo.size);
          return { uploadUrl: 'https://r2.invalid/bucket/proofs/1/1/a.png?X-Amz-Signature=x', method: 'PUT', fields: {}, headers: { 'Content-Type': 'image/png' }, objectKey: 'proofs/1/1/a.png' };
        },
        create: async body => { submissions.push(body); },
      } } };
      if (name === '@/lib/api/upload') return upload;
      if (name === '@/lib/api/repository') return { ApiError: class extends Error {} };
      if (name === '@/lib/missionPhoto') return { missionPhotosError: () => null, MAX_MISSION_PHOTOS: 5 };
      if (name === '@/lib/missionCatalog') return { missionPresentation: () => ({ category: '수상', steps: [] }) };
      if (name === 'react/jsx-runtime') return require(name);
      return {};
    },
    URL: { createObjectURL: () => 'blob:test' },
  });
  index = 0; refIndex = 0;
  await findForm(exports.MissionDetailContent({ courseId: 1 })).props.onSubmit({ preventDefault() {} });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'PUT');
  assert.equal(requests[0].body, photo);
  assert.deepEqual({ ...requests[0].headers }, { 'Content-Type': 'image/png' });
  assert.equal(requests[0].signal.timeout, 120_000);
  assert.equal(submissions[0].object_key, 'proofs/1/1/a.png');
});
