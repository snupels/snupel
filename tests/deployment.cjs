/* eslint-disable @typescript-eslint/no-require-imports -- Check deployment config without calling Cloudflare. */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
const nextConfig = readFileSync('next.config.ts', 'utf8');
const headers = readFileSync('public/_headers', 'utf8').replace(/\r\n/g, '\n');
const wrangler = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const step = name => workflow.indexOf(`- name: ${name}`);

test('deployment tests and builds before uploading to Cloudflare and never overlaps', () => {
  assert.match(workflow, /cancel-in-progress: false/);
  assert.ok(step('Test') < step('Build static site'));
  assert.ok(step('Build static site') < step('Deploy to Cloudflare Workers'));
  assert.match(workflow, /test -s out\/index\.html/);
  assert.match(workflow, /NODE_VERSION: "22"/);
  assert.match(workflow, /uses: cloudflare\/wrangler-action@v3/);
  assert.match(workflow, /apiToken: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/);
  assert.match(workflow, /accountId: \$\{\{ secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/);
  assert.doesNotMatch(workflow, /aws|s3|cloudfront/i);
});

test('workers serves the static export on the production domain', () => {
  assert.match(nextConfig, /output: "export"/);
  assert.match(nextConfig, /trailingSlash: true/);
  assert.equal(wrangler.assets.directory, './out');
  assert.equal(wrangler.assets.html_handling, 'auto-trailing-slash');
  assert.equal(wrangler.assets.not_found_handling, '404-page');
  assert.equal(wrangler.main, undefined, 'static assets only, no worker script');
  assert.deepEqual(wrangler.routes.map(route => [route.pattern, route.custom_domain]), [
    ['sportspassport.kr', true],
  ]);
});

test('hashed Next.js assets are immutable while pages keep default revalidation', () => {
  assert.match(headers, /^\/_next\/static\/\*\n  Cache-Control: public, max-age=31536000, immutable$/m);
  assert.doesNotMatch(headers.slice(headers.indexOf('\n/*\n')), /Cache-Control/);
});
