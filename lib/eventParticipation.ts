import { eventParticipationSchema, type ActivityResponse } from "./api/dto";

type Event = Pick<ActivityResponse, "metadata" | "startsAt" | "endsAt" | "sportName">;
const seoulDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" });
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isSportsEvent(event: Pick<Event, "sportName" | "metadata">) {
  return Boolean(event.sportName?.trim()) || event.metadata?.eventType === "sports";
}

export function eventCategory(event: Pick<ActivityResponse, "category" | "metadata" | "source" | "sportName">) {
  if (isSportsEvent(event)) return "스포츠 행사";
  if (event.category === "festival" || event.metadata?.eventType === "festival"
    || String(event.metadata?.contenttypeid) === "15" || event.source === "tourapi") return "축제";
  return "지역 행사";
}

export function eventPeriod(event: Pick<Event, "startsAt" | "endsAt">) {
  const format = (value: string | null | undefined) => {
    const time = kstTimestamp(value);
    return Number.isFinite(time) ? seoulDay.format(time).replaceAll("-", ".") : null;
  };
  const start = format(event.startsAt);
  const end = format(event.endsAt);
  if (!start) return end ? `${end}까지` : "일정 확인 중";
  return end && end !== start ? `${start} ~ ${end}` : start;
}

export function eventSchedule(event: Pick<Event, "startsAt" | "endsAt">, now = Date.now()) {
  const startTime = kstTimestamp(event.startsAt);
  const endTime = kstTimestamp(event.endsAt);
  const lastTime = Number.isFinite(endTime) ? endTime : startTime;
  // Older TourAPI records use KST midnight for an inclusive final event day.
  const hasExactEndTime = Number.isFinite(endTime) && (endTime + KST_OFFSET_MS) % DAY_MS !== 0;
  if ((Number.isFinite(lastTime) && seoulDay.format(lastTime) < seoulDay.format(now)) || (hasExactEndTime && endTime < now)) {
    return { status: "ended", label: "행사 종료" } as const;
  }
  if (startTime > now) return { status: "upcoming", label: "개최 예정" } as const;
  if (startTime <= now) return { status: "inProgress", label: "진행 중" } as const;
  return { status: "unknown", label: "일정 확인 중" } as const;
}

export function upcomingEvents<T extends Event>(events: T[], now = Date.now()) {
  const scheduleOrder = { inProgress: 0, upcoming: 1, unknown: 2, ended: 3 };
  return events.map((event) => ({ event, schedule: eventSchedule(event, now).status }))
    .filter(({ schedule }) => schedule !== "ended")
    .sort((first, second) => scheduleOrder[first.schedule] - scheduleOrder[second.schedule]
      || eventStart(first.event) - eventStart(second.event)
      || compareEvents(first.event, second.event, now))
    .map(({ event }) => event);
}

export function selectFeaturedEvents<T extends Event>(events: T[], now = Date.now()) {
  const featuredRank = (event: T) => {
    const schedule = eventSchedule(event, now).status;
    const participation = eventParticipation(event, now);
    if (participation?.status === "closed") return 4;
    if (schedule === "inProgress") return 0;
    if (participation?.status === "registration" || participation?.status === "firstCome") return 1;
    if (participation?.guide.mode === "spectator") return 3;
    return 2;
  };
  return upcomingEvents(events.filter(isSportsEvent), now)
    .filter((event) => eventSchedule(event, now).status !== "unknown")
    .sort((first, second) => featuredRank(first) - featuredRank(second) || eventStart(first) - eventStart(second))
    .slice(0, 4);
}

function kstTimestamp(value: string | null | undefined) {
  if (!value) return NaN;
  return Date.parse(/[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}+09:00`);
}

function eventStart(event: Event) {
  return kstTimestamp(event.startsAt) || Number.MAX_SAFE_INTEGER;
}

export function eventParticipation(event: Event, now = Date.now()) {
  const parsed = eventParticipationSchema.safeParse(event.metadata?.participation);
  if (!parsed.success) return null;
  const guide = parsed.data;
  const pastEvent = eventSchedule(event, now).status === "ended";
  const closed = guide.status === "closed" || (guide.closesAt && Date.parse(guide.closesAt) <= now);
  const planned = guide.opensAt && Date.parse(guide.opensAt) > now;
  const stale = now - Date.parse(`${guide.verifiedAt}T00:00:00+09:00`) >= 7 * DAY_MS;
  const onsite = guide.mode === "onsite" || (closed && guide.onsiteAvailable && guide.status !== "closed");
  const status = pastEvent ? "ended"
    : guide.mode === "spectator" ? "spectator"
    : guide.status === "closed" ? "closed"
    : planned ? "planned"
    : onsite && (guide.status === "check" || stale) ? "onsiteCheck"
    : onsite ? "onsite"
    : closed ? "closed"
    : guide.status === "check" || stale ? "check"
    : guide.firstCome ? "firstCome" : "registration";
  const labels = {
    ended: "행사 종료", spectator: "관람 안내", closed: "접수 마감",
    planned: "접수 예정", onsite: "현장 접수 안내", check: "접수 확인 필요",
    onsiteCheck: "현장 접수 확인 필요",
    registration: "사전 신청", firstCome: "선착순 접수 · 잔여석 확인",
  };
  const ranks = { registration: 0, firstCome: 0, onsite: 0, planned: 1, check: 2, onsiteCheck: 2, spectator: 3, closed: 4, ended: 5 };
  return { guide, status, label: labels[status], rank: ranks[status] };
}

export function compareEvents(first: Event, second: Event, now = Date.now()) {
  const sportsOrder = Number(isSportsEvent(second)) - Number(isSportsEvent(first));
  if (sportsOrder) return sportsOrder;
  const rankOrder = (eventParticipation(first, now)?.rank ?? 2) - (eventParticipation(second, now)?.rank ?? 2);
  if (rankOrder) return rankOrder;
  return eventStart(first) - eventStart(second);
}
