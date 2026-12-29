/* eslint-disable @typescript-eslint/no-require-imports -- Standalone event guidance regression. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const source = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
function load(file, dependencies = require) {
  const context = { exports: {}, require: dependencies, Date };
  vm.runInNewContext(ts.transpileModule(source(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, context);
  return context.exports;
}
const dto = load("lib/api/dto.ts");
const { eventCategory, eventParticipation, eventPeriod, eventSchedule, compareEvents, homeEventHighlight, isHomeSportsEvent, isSportsEvent, selectFeaturedEvents, upcomingEvents } = load("lib/eventParticipation.ts", (name) => name === "./api/dto" ? dto : require(name));
const now = Date.parse("2026-09-08T12:00:00+09:00");
const guide = { mode: "registration", status: "open", verifiedAt: "2026-09-08" };
const event = (participation = guide, overrides = {}) => ({
  startsAt: "2026-09-19T00:00:00", endsAt: "2026-09-20T23:59:59", sportName: "카누",
  metadata: { eventType: "sports", participation }, ...overrides,
});
const status = (data, at = now) => eventParticipation(event(data), at)?.status;

assert.equal(eventParticipation(event(undefined, { metadata: null }), now), null);
assert.equal(status({ ...guide, mode: "unknown" }), undefined);
assert.equal(status({ ...guide, closesAt: "2026-09-11T18:00:00" }), undefined, "deadlines must specify timezone");
assert.equal(status({ ...guide, verifiedAt: "not-a-date" }), undefined);
assert.equal(status(guide), "registration", "missing deadline must not imply first-come admission");
assert.equal(status({ ...guide, firstCome: true }), "firstCome");
assert.equal(status({ ...guide, firstCome: true, verifiedAt: "2026-09-01" }), "check");
assert.equal(status({ ...guide, status: "check" }), "check");
assert.equal(status({ ...guide, opensAt: "2026-09-09T10:00:00+09:00" }), "planned");
const closesAt = "2026-09-11T18:00:00+09:00";
assert.equal(status({ ...guide, closesAt }, Date.parse(closesAt) - 1), "registration");
assert.equal(status({ ...guide, closesAt }, Date.parse(closesAt)), "closed");
assert.equal(status({ ...guide, closesAt, onsiteAvailable: true }, Date.parse(closesAt)), "onsite");
assert.equal(status({ ...guide, closesAt, onsiteAvailable: true }, Date.parse("2026-09-18T12:00:00+09:00")), "onsiteCheck");
assert.equal(status({ ...guide, mode: "onsite", status: "check" }), "onsiteCheck");
assert.equal(status({ ...guide, mode: "onsite", verifiedAt: "2026-08-01" }), "onsiteCheck");
assert.equal(status({ ...guide, mode: "onsite", status: "closed" }), "closed");
assert.equal(status({ ...guide, onsiteAvailable: true, status: "closed" }), "closed");
assert.equal(status({ ...guide, mode: "spectator" }), "spectator");
assert.equal(status(guide, Date.parse("2026-09-21T00:00:00+09:00")), "ended", "naive API dates are interpreted in Korea time");

const joinable = event(guide);
const closed = event({ ...guide, status: "closed" }, { startsAt: "2026-09-10T09:00:00" });
const spectator = event({ ...guide, mode: "spectator" });
const general = event(guide, { sportName: null, metadata: { participation: guide } });
const items = [general, closed, spectator, joinable];
const ordered = [...items].sort((a, b) => compareEvents(a, b, now));
assert.deepEqual(ordered, [joinable, spectator, closed, general]);
assert.deepEqual(items, [general, closed, spectator, joinable], "sorting must not alter source objects");
assert.ok(compareEvents(event(guide, { startsAt: null }), joinable, now) > 0);
assert.ok(compareEvents(event(guide, { startsAt: "2026-09-18T09:00:00" }), joinable, now) < 0);

const finalDay = event(guide, { endsAt: "2026-09-20T00:00:00" });
assert.equal(eventSchedule(finalDay, now).label, "개최 예정");
assert.equal(eventSchedule(finalDay, Date.parse("2026-09-20T12:00:00+09:00")).label, "진행 중");
assert.equal(eventSchedule(finalDay, Date.parse("2026-09-20T15:00:00Z")).label, "행사 종료");
assert.equal(eventSchedule({ startsAt: finalDay.startsAt, endsAt: "2026-09-20T12:00:00" }, Date.parse("2026-09-20T12:00:01+09:00")).status, "ended");
assert.equal(eventSchedule({ startsAt: null, endsAt: null }, now).status, "unknown");
assert.equal(eventPeriod(finalDay), "2026.09.19 ~ 2026.09.20");
assert.equal(eventPeriod({ startsAt: "2026-09-18T15:00:00Z", endsAt: "2026-09-19T23:00:00" }), "2026.09.19");
assert.equal(eventPeriod({ startsAt: null, endsAt: "2026-09-19T15:00:00" }), "2026.09.19까지");
assert.equal(eventPeriod({ startsAt: null, endsAt: null }), "일정 확인 중");

const past = event(guide, { startsAt: "2026-08-30T00:00:00", endsAt: null });
const festival = event(undefined, { category: "event", source: "tourapi", metadata: { contenttypeid: 15 }, sportName: null });
assert.equal(eventCategory(festival), "축제");
assert.equal(eventCategory({ ...festival, source: null, metadata: { eventType: "festival" } }), "축제");
assert.equal(eventCategory({ ...festival, metadata: { eventType: "sports" } }), "스포츠 행사");
assert.equal(eventCategory({ ...festival, source: null, metadata: null }), "지역 행사");
assert.deepEqual(Array.from(upcomingEvents([past, festival, finalDay], now)), [finalDay, festival]);

const ongoing = { ...festival, startsAt: "2026-09-07T00:00:00", endsAt: "2026-09-08T23:59:59" };
const earlyFestival = { ...festival, startsAt: "2026-09-09T00:00:00" };
const undated = { ...joinable, startsAt: null, endsAt: null };
assert.deepEqual(Array.from(upcomingEvents([joinable, undated, earlyFestival, ongoing, past], now)),
  [ongoing, earlyFestival, joinable, undated]);
const sportsWeek = [10, 11, 12, 13].map((day) => ({ ...joinable, startsAt: `2026-09-${day}T00:00:00` }));
const laterFestival = { ...festival, startsAt: "2026-09-15T00:00:00" };
assert.deepEqual(Array.from(selectFeaturedEvents([...sportsWeek, laterFestival, undated], now)), sportsWeek.slice(0, 3));
assert.deepEqual(Array.from(selectFeaturedEvents([ongoing, ...sportsWeek, past], now)), sportsWeek.slice(0, 3));
assert.deepEqual(Array.from(selectFeaturedEvents([undated, laterFestival, past], now)), []);
assert.deepEqual(Array.from(selectFeaturedEvents([closed, spectator, joinable], now)), [joinable, spectator, closed]);
const requested = [
  ["official-2027-taebaek-snow-trail", "2027-01-24", "태백 스노우 트레일런"],
  ["official-2027-daegwallyeong-winter-marathon", "2027-01-31", "평창 대관령 알몸 마라톤"],
  ["official-2027-daegwallyeong-winter-trail", "2027-01-30", "대관령 겨울 트레일런·트레킹"],
].map(([externalId, day, title]) => ({ ...joinable, externalId, startsAt: day + "T00:00:00", endsAt: day + "T23:59:59", title }));
const winterNow = Date.parse("2026-12-29T12:00:00+09:00");
const iceFestival = { ...joinable, externalId: "1882134", startsAt: "2027-01-16T00:00:00", endsAt: "2027-02-14T23:59:59" };
assert.deepEqual(Array.from(selectFeaturedEvents([iceFestival, ...requested.toReversed()], winterNow)), requested);
assert.deepEqual(Array.from(selectFeaturedEvents([iceFestival], winterNow)), []);
assert.equal(isHomeSportsEvent(iceFestival), false);
assert.equal(isSportsEvent(iceFestival), true);
assert.deepEqual(Array.from(upcomingEvents([iceFestival], winterNow)), [iceFestival]);
for (const entry of requested) assert.equal(homeEventHighlight(entry)?.title, entry.title);
assert.equal(homeEventHighlight({ ...requested[0], startsAt: "2028-01-24T00:00:00" }), undefined);
assert.deepEqual(Array.from(selectFeaturedEvents([iceFestival, ...requested], Date.parse("2027-01-25T00:00:00+09:00"))), requested.slice(1));
assert.equal(dto.eventsExploreQuerySchema.parse({ sportsOnly: true }).sportsOnly, true);

const cards = source("components/PortalPage.tsx");
assert.ok(cards.includes("upcomingEvents(events.filter(isSportsEvent)).map"));
assert.ok(cards.includes("sportsOnly: true"));
assert.ok(cards.includes("secondaryTag: eventSchedule(activity).label"));
assert.ok(cards.includes("facilityTag: eventParticipation(activity)?.label"));
const detail = source("components/EventDetailPage.tsx");
assert.ok(detail.includes('aria-label="참가 안내"'));
for (const label of ["참여 종목", "참가 대상", "참가비", "신청 방법", "공식 안내 확인일", "실시간 연동이 아닙니다"]) assert.ok(detail.includes(label));
assert.ok(detail.includes("imageCaption"));
assert.ok(detail.includes('const imageType = event.representativeImageUrl ? event.metadata?.imageType : cover?.kind'));
assert.ok(detail.includes('imageType === "photo"'));
assert.ok(detail.includes("showModal()"));
assert.ok(detail.includes("onCancel={closePoster}"));
assert.ok(detail.includes("Google 캘린더에 추가"));
assert.ok(detail.includes("hasEnded ? null : googleCalendarHref(event)"));
assert.ok(detail.includes("<SaveActivityButton activityId={event.id}"));
assert.ok(detail.includes('rel="noopener noreferrer"'));
console.log("PASS: verified event participation, KST deadlines, stale/onsite status, sports ranking and unchanged detail actions");
