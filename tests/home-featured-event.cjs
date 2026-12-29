/* eslint-disable @typescript-eslint/no-require-imports -- Standalone regression test. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");

const home = fs.readFileSync(path.join(__dirname, "../components/HomePage.tsx"), "utf8");
let featured = [];
const dependencies = {
  "next/image": ({ src, alt, className }) => React.createElement("img", { src: src.src ?? src, alt, className }),
  "next/link": ({ href, children }) => React.createElement("a", { href }, children),
  "@/lib/api/service": {},
  "@/lib/eventParticipation": {
    selectFeaturedEvents: () => featured,
    eventCategory: () => "축제",
    eventPeriod: () => "2027.01.09 ~ 2027.01.31",
    eventSchedule: () => ({ label: "개최 예정" }),
    eventParticipation: () => null,
  },
  "@/lib/serviceInfo": { SERVICE_INFO: {} },
  "@/lib/api/repository": {},
  "@/lib/passportLevel": {},
  "./AppIcon": { AppIcon: () => null },
  "./EventPhoto": { eventPhotoAttribution: (metadata) => metadata?.imageAttribution },
  "./EventCover": { eventCover: () => null, EventCover: () => null },
};
const context = {
  exports: {},
  require: (id) => dependencies[id] ?? (id.endsWith(".png") ? { src: "/gangwon.png" } : require(id)),
};
vm.runInNewContext(ts.transpileModule(home, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText, context);

const markup = renderToStaticMarkup(React.createElement(context.exports.default));
assert.match(markup, /강원에서 즐기는 스포츠/);
assert.match(markup, /href="\/events\/">스포츠 행사 일정 보기/);
assert.match(markup, /src="\/gangwon.png"/);
assert.doesNotMatch(markup, /이전 행사|다음 행사|불닭 버닝|마블런|춘천마라톤|서핑타고 강원여행/);
assert.match(home, /api\.events\.list\(/);
assert.match(home, /setEvents\(current\)/);
assert.match(home, /const featuredEvents = selectFeaturedEvents\(events\)/);
assert.match(home, /href: `\/events\/detail\/\?id=\$\{featured\.id\}`/);
assert.match(home, /featuredCount > 1/);

for (const [licenseUrl, imageType, usesPhoto] of [
  ["https://creativecommons.org/licenses/by-sa/4.0/", "photo", true],
  ["https://www.kogl.or.kr/info/licenseType3.do", "photo", false],
  ["https://www.kogl.or.kr/info/licenseType1.do", "poster", false],
]) {
  featured = [{
    id: 1, placeName: "강원 행사", representativeImageUrl: "/winter-event.jpg",
    metadata: { imageType, imageAttribution: { licenseUrl } },
  }];
  const slide = renderToStaticMarkup(React.createElement(context.exports.default));
  assert.doesNotMatch(slide, /data-full-photo|--hero-photo-height|<figure|<figcaption/);
  assert.match(slide, /data-testid="home-hero-background"[^>]*aria-hidden="true"[^>]*class="pointer-events-none absolute inset-0"/);
  assert.match(slide, usesPhoto ? /src="\/winter-event.jpg"/ : /src="\/gangwon.png"/);
  assert.match(slide, /class="object-cover object-\[center_38%\]/);
  assert.match(slide, usesPhoto ? /행사·사진 정보 보기/ : /행사 자세히 보기/);
}
assert.match(home, /<EventCover/);
console.log("PASS: event photos stay in the hero background and attribution stays in event details.");
