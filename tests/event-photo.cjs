/* eslint-disable @typescript-eslint/no-require-imports -- Standalone attribution/rendering regression. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
const source = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

let failedSource;
let photoProps;
const context = {
  exports: {},
  require(id) {
    if (id === "react") return { useState: () => [failedSource, (value) => { failedSource = value; }] };
    if (id === "./AppIcon") return { AppIcon: () => null };
    if (id === "next/image") return (props) => {
      photoProps = props;
      return React.createElement("img", { src: props.src, alt: props.alt, className: props.className });
    };
    return require(id);
  },
};
vm.runInNewContext(ts.transpileModule(source("components/EventPhoto.tsx"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText, context);
const { EVENT_PHOTO_CREDIT_ID, EventPhoto, eventPhotoAttribution } = context.exports;
assert.equal(EVENT_PHOTO_CREDIT_ID, "event-photo-credit");
const attribution = {
  credit: "시험 광역시 / 김사진 (2024)", sourceUrl: "https://example.com/source",
  license: "공공누리 제3유형", licenseUrl: "https://www.kogl.or.kr/info/licenseType3.do", reference: true,
};
const image = "https://sportspassport.kr/images/example.jpg";
const getAttribution = (overrides) => eventPhotoAttribution({ imageAttribution: { ...attribution, ...overrides } });
assert.equal(getAttribution({})?.credit, attribution.credit);
assert.equal(getAttribution({ sourceUrl: "javascript:alert(1)" }), null);
assert.equal(getAttribution({ licenseUrl: "http://example.com/insecure" }), null);
assert.equal(getAttribution({ credit: " " }), null);
assert.equal(getAttribution({ reference: undefined }), null);
assert.equal(eventPhotoAttribution({ imageCaption: "예전 행사 포스터" }), null);

const render = (values = {}) => renderToStaticMarkup(React.createElement(EventPhoto, {
  src: image, title: "샘플 축제", attribution, sizes: "200px", frameClassName: "aspect-video",
  caption: "겨울 코스 참고 사진", ...values,
}));
const photo = render();
assert.equal(photoProps.unoptimized, true);
assert.equal(photoProps.className, "object-contain");
assert.match(photo, /alt="샘플 축제 참고 사진"/);
assert.match(photo, /<figcaption[^>]*>.*겨울 코스 참고 사진.*참고 사진 출처/);
assert.match(photo, /href="https:\/\/example.com\/source"[^>]*>시험 광역시 \/ 김사진 \(2024\)<\/a>/);
assert.match(photo, /href="https:\/\/www.kogl.or.kr\/info\/licenseType3.do"[^>]*>공공누리 제3유형<\/a>/);
assert.match(render({ attribution: { ...attribution, reference: false } }), /alt="샘플 축제 행사 이미지"/);
assert.match(render({ creditId: EVENT_PHOTO_CREDIT_ID }), /<figcaption id="event-photo-credit"/);
const thumbnail = render({ showAttribution: false });
assert.match(thumbnail, /<img[^>]*class="object-contain"/);
assert.doesNotMatch(thumbnail, /<figcaption|example\.com\/source|공공누리/);
photoProps.onError();
const fallback = render();
assert.match(fallback, /사진을 불러오지 못했습니다/);
assert.doesNotMatch(fallback, /<img|<figcaption/);
assert.match(render({ src: "https://sportspassport.kr/images/replacement.jpg" }), /<img/);

const listing = source("components/PortalPage.tsx");
assert.match(listing, /creditHref: `\$\{card.href\}#\$\{EVENT_PHOTO_CREDIT_ID\}`/);
assert.match(listing, /<Link href=\{photo.creditHref\} aria-label=\{photoLabel\} title=\{photoLabel\}/);
assert.match(listing, /<EventPhoto[^\n]*showAttribution=\{false\}/);
const detail = source("components/EventDetailPage.tsx");
assert.equal((detail.match(/creditId=\{EVENT_PHOTO_CREDIT_ID\}/g) ?? []).length, 1);
assert.match(detail, /photoAttribution \? <EventPhoto[^\n]*sizes="100vw"/);
assert.match(detail, /document\.getElementById\(EVENT_PHOTO_CREDIT_ID\)\?\.scrollIntoView\(\)/);
console.log("PASS: original photos retain a broken-image fallback, with full attribution and a unique anchor on details only.");
