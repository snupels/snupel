/* eslint-disable @typescript-eslint/no-require-imports -- Standalone regression test. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");

const home = fs.readFileSync(path.join(__dirname, "../components/HomePage.tsx"), "utf8");
const dependencies = {
  "next/image": ({ src, alt }) => React.createElement("img", { src: src.src ?? src, alt }),
  "next/link": ({ href, children }) => React.createElement("a", { href }, children),
  "@/lib/api/service": {},
  "@/lib/eventParticipation": { selectFeaturedEvents: () => [] },
  "@/lib/serviceInfo": { SERVICE_INFO: {} },
  "@/lib/api/repository": {},
  "@/lib/passportLevel": {},
  "./AppIcon": { AppIcon: () => null },
  "./EventPhoto": { eventPhotoAttribution: () => null },
};
const context = {
  exports: {},
  require: (id) => dependencies[id] ?? (id.endsWith(".png") ? { src: "/gangwon.png" } : require(id)),
};
vm.runInNewContext(ts.transpileModule(home, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText, context);

const markup = renderToStaticMarkup(React.createElement(context.exports.default));
assert.match(markup, /강원에서 즐기는 스포츠와 축제/);
assert.match(markup, /href="\/events\/">강원 행사 일정 보기/);
assert.match(markup, /src="\/gangwon.png"/);
assert.doesNotMatch(markup, /이전 행사|다음 행사|불닭 버닝|마블런|춘천마라톤|서핑타고 강원여행/);
assert.match(home, /api\.events\.list\(/);
assert.match(home, /setEvents\(current\)/);
assert.match(home, /const featuredEvents = selectFeaturedEvents\(events\)/);
assert.match(home, /href: `\/events\/detail\/\?id=\$\{featured\.id\}`/);
assert.match(home, /featuredCount > 1/);
console.log("PASS: the homepage renders a scenic event fallback and features dated public events.");
