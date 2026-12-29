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
  "next/link": ({ children, ...props }) => React.createElement("a", props, children),
  "@/lib/api/service": {},
  "@/lib/eventParticipation": {
    selectFeaturedEvents: () => featured,
    eventCategory: () => "축제",
    eventPeriod: () => "2027.01.09 ~ 2027.01.31",
    eventSchedule: () => ({ label: "개최 예정" }),
    homeEventHighlight: (event) => event.highlight,
  },
  "@/lib/serviceInfo": { SERVICE_INFO: {} },
  "@/lib/api/repository": {},
  "@/lib/passportLevel": {},
  "./AppIcon": { AppIcon: () => null },
  "./EventPhoto": { eventPhotoAttribution: (metadata) => metadata?.imageAttribution },
  "./EventCover": { eventCover: (metadata) => metadata?.eventCover, EventCover: () => null },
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
assert.match(markup, /href="\/events\/"[^>]*>스포츠 행사 일정 보기/);
assert.match(markup, /src="\/gangwon.png"/);
assert.doesNotMatch(markup, /이전 행사|다음 행사|불닭 버닝|마블런|춘천마라톤|서핑타고 강원여행/);
assert.match(home, /api\.events\.list\(/);
assert.match(home, /items\.filter\(isHomeSportsEvent\)/);
assert.match(home, /setEvents\(current\)/);
assert.match(home, /const featuredEvents = selectFeaturedEvents\(events\)/);
assert.match(home, /href: `\/events\/detail\/\?id=\$\{featured\.id\}`/);
assert.match(home, /featuredCount > 1/);

for (const [licenseUrl, imageType, fit] of [
  ["https://creativecommons.org/licenses/by-sa/4.0/", "photo", "object-cover object-[center_40%]"],
  ["https://www.kogl.or.kr/info/licenseType3.do", "photo", "object-contain"],
  ["https://www.kogl.or.kr/info/licenseType1.do", "poster", "object-cover object-[center_24%]"],
]) {
  featured = [{
    id: 1, placeName: "강원 행사", representativeImageUrl: "/winter-event.jpg",
    metadata: { imageType, imageAttribution: { licenseUrl } },
  }];
  const slide = renderToStaticMarkup(React.createElement(context.exports.default));
  assert.doesNotMatch(slide, /data-full-photo|--hero-photo-height|home-hero-event-image|src="\/gangwon.png"/);
  assert.match(slide, /data-testid="home-hero-background"[^>]*aria-hidden="true"[^>]*absolute inset-0/);
  assert.match(slide, /src="\/winter-event.jpg"/);
  assert.ok(slide.includes(fit), `Expected background framing ${fit}`);
  assert.match(slide, /행사 자세히 보기/);
}
featured = [{
  id: 1763, placeName: "스노우 트레일 런 태백 2027", representativeImageUrl: "/default.jpg",
  metadata: { eventCover: { url: "https://example.com/taebaek.png", kind: "poster",
    caption: "태백 스노우 트레일 런 공식 메인 이미지", sourceUrl: "https://snowtrail.kr/" } },
  highlight: { title: "태백 스노우 트레일런", type: "겨울 트레일러닝", location: "태백 고원체육관", description: "17K·30K 겨울 레이스" },
}];
const officialSlide = renderToStaticMarkup(React.createElement(context.exports.default));
assert.match(officialSlide, /src="https:\/\/example.com\/taebaek.png"/);
assert.match(officialSlide, /태백 스노우 트레일런<\/h1>/);
assert.ok(officialSlide.includes("object-cover object-[center_24%]"));
assert.match(officialSlide, /href="https:\/\/snowtrail.kr\/"/);
assert.doesNotMatch(officialSlide, /src="\/default.jpg"|src="\/gangwon.png"/);
assert.match(home, /<EventCover/);
console.log("PASS: the homepage uses official images as hero backgrounds and retains event titles and sources.");
