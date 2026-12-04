/* eslint-disable @typescript-eslint/no-require-imports -- Standalone API contract test. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "../lib/api/dto.ts"), "utf8");
const dto = {};
vm.runInNewContext(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: dto, require });

const response = {
  summary: { total: 1, collected: 0, available: 0, locked: 1 },
  page: 1,
  size: 100,
  totalItems: 1,
  totalPages: 1,
  items: [{
    catalogId: 1,
    stampId: null,
    regionKo: "춘천",
    regionEn: "Chuncheon",
    sportKo: "자전거",
    sportEn: "Cycling",
    color: "#008f45",
    imageUrl: "https://assets.sportspassport.kr/stamps/chuncheon-cycling.svg",
    status: "locked",
    collectedAt: null,
    courses: [],
  }],
};

assert.equal(dto.stampbookResponseSchema.parse(response).items[0].stampId, null);
response.items[0].stampId = 7;
assert.equal(dto.stampbookResponseSchema.parse(response).items[0].stampId, 7);
response.items[0].stampId = 0;
assert.equal(dto.stampbookResponseSchema.safeParse(response).success, false);
