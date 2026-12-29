"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api/service";
import type { ActivityResponse } from "@/lib/api/dto";
import { AppIcon } from "./AppIcon";
import { SaveActivityButton } from "./SaveActivityButton";
import { EVENT_PHOTO_CREDIT_ID, EventPhoto, eventPhotoAttribution } from "./EventPhoto";
import { eventCover } from "./EventCover";
import { eventCategory, eventParticipation, eventPeriod, eventSchedule } from "@/lib/eventParticipation";
import { googleCalendarHref } from "@/lib/eventCalendar";

export function EventDetailPage() {
  return <Suspense fallback={<DetailLoading />}><EventDetailRoute /></Suspense>;
}

function DetailLoading() {
  return <div className="mx-auto min-h-[60vh] max-w-[1100px] px-4 py-16 text-sm text-[#68756d] sm:px-6">행사 정보를 불러오는 중입니다.</div>;
}

function EventDetailRoute() {
  const searchParams = useSearchParams();
  const eventId = Number(searchParams.get("id"));
  return <EventDetailContent key={eventId} eventId={eventId} />;
}

function EventDetailContent({ eventId }: { eventId: number }) {
  const invalidEventId = !Number.isInteger(eventId) || eventId <= 0;
  const [event, setEvent] = useState<ActivityResponse | null>(null);
  const [error, setError] = useState("");
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const posterDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (invalidEventId) return;

    let cancelled = false;
    api.activities.get(eventId)
      .then((item) => {
        if (cancelled) return;
        if (item.category !== "event" && item.category !== "festival") {
          setError("행사 정보가 아닙니다. 행사 목록에서 확인해 주세요.");
          return;
        }
        setEvent(item);
      })
      .catch(() => {
        if (!cancelled) setError("행사 정보를 불러오지 못했습니다.");
      });
    return () => {
      cancelled = true;
    };
  }, [eventId, invalidEventId]);

  useEffect(() => {
    if (event && window.location.hash === `#${EVENT_PHOTO_CREDIT_ID}`) {
      document.getElementById(EVENT_PHOTO_CREDIT_ID)?.scrollIntoView();
    }
  }, [event]);

  useEffect(() => {
    if (!posterOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    posterDialogRef.current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [posterOpen]);

  if (invalidEventId || error) {
    return <div className="mx-auto min-h-[60vh] max-w-[1100px] px-4 py-16 sm:px-6"><Link href="/events" className="inline-flex items-center gap-1 text-sm font-semibold text-[#008f45]"><AppIcon name="chevronLeft" />행사 목록으로</Link><p className="mt-10 rounded-2xl bg-white p-8 text-[#68756d] shadow-sm">{invalidEventId ? "올바른 행사 정보가 아닙니다." : error}</p></div>;
  }
  if (!event) return <DetailLoading />;

  const title = event.placeName ?? `강원 행사 #${event.id}`;
  const location = event.address ?? event.sigun ?? event.region ?? "강원특별자치도";
  const cover = eventCover(event.metadata);
  const posterImage = posterFailed ? null : event.representativeImageUrl ?? cover?.url;
  const photoAttribution = eventPhotoAttribution(event.metadata);
  const schedule = eventSchedule(event);
  const hasEnded = schedule.status === "ended";
  const participation = eventParticipation(event);
  const organizer = typeof event.metadata?.officialSource === "string" ? event.metadata.officialSource : null;
  const imageCaption = typeof event.metadata?.imageCaption === "string" ? event.metadata.imageCaption : cover?.caption;
  const imageType = event.representativeImageUrl ? event.metadata?.imageType : cover?.kind;
  const imageLabel = imageType === "photo" ? "행사 사진" : "포스터";
  const closePoster = () => setPosterOpen(false);
  const calendarHref = hasEnded ? null : googleCalendarHref(event);
  const heading = <>
    <div className="flex flex-wrap gap-2">
      <span className="inline-flex rounded-full bg-[#008f45] px-3 py-1 text-xs font-bold">{eventCategory(event)}</span>
      <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{schedule.label}</span>
    </div>
    <h1 className="mt-4 text-3xl font-bold tracking-[-0.04em] sm:text-4xl">{title}</h1>
  </>;
  const zoomButton = <button type="button" onClick={() => setPosterOpen(true)} aria-label={`${title} ${imageLabel} 크게 보기`} className={`${photoAttribution ? "shrink-0 self-start" : "absolute left-5 top-5 z-30"} cursor-zoom-in rounded-full border border-white/30 bg-[#102c22]/80 px-4 py-2 text-sm font-bold text-white shadow-lg transition hover:bg-[#102c22] focus-visible:outline focus-visible:outline-4 focus-visible:outline-white`}>
    {imageLabel} 크게 보기
  </button>;

  return (
    <>
    <main className="bg-[#f3f7f4] px-4 pb-20 pt-10 text-[#172033] sm:px-6">
      <div className="mx-auto max-w-[1100px]">
        <Link href="/events" className="inline-flex items-center gap-1 text-sm font-semibold text-[#5f6c64] transition hover:text-[#008f45]"><AppIcon name="chevronLeft" />행사 목록으로</Link>
        <article className="mt-6 overflow-hidden rounded-[28px] border border-[#dce6df] bg-white shadow-[0_18px_55px_rgba(23,58,45,0.12)]">
          {posterImage && photoAttribution ? <>
            <div className="flex flex-wrap items-end justify-between gap-4 bg-[#173a2d] p-7 text-white sm:p-10"><div>{heading}</div>{zoomButton}</div>
            <EventPhoto src={posterImage} title={title} attribution={photoAttribution} caption={imageCaption} creditId={cover ? undefined : EVENT_PHOTO_CREDIT_ID} sizes="(max-width: 1100px) 100vw, 1100px" frameClassName="h-[clamp(240px,52vw,560px)]" onError={() => setPosterFailed(true)} />
          </> : <div className="relative aspect-[16/8] min-h-[320px] overflow-hidden bg-[#102019]">
            {posterImage ? <>
              <Image src={posterImage} alt="" fill sizes="(max-width: 1100px) 100vw, 1100px" className="scale-110 object-cover opacity-30 blur-xl" />
              <Image src={posterImage} alt={`${title} 행사 이미지`} onError={() => setPosterFailed(true)} fill preload sizes="(max-width: 1100px) 100vw, 1100px" className="object-contain" />
              {zoomButton}
            </> : <div aria-hidden="true" className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#47765c] to-[#163b2e] pb-20 text-white/40"><AppIcon name="calendar" className="size-20 sm:size-24" /></div>}
            <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#102c22]/90 via-transparent to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-7 text-white sm:p-10">{heading}</div>
          </div>}
          {posterImage && !photoAttribution && imageCaption && <p className="px-7 pt-4 text-xs leading-6 text-[#68756d] sm:px-10">{imageCaption}</p>}
          {cover && <p id={EVENT_PHOTO_CREDIT_ID} className="scroll-mt-20 px-7 pt-4 text-xs leading-6 text-[#40584a] sm:px-10">
            {cover.caption} · <a href={cover.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{cover.credit}</a>
            {cover.license && cover.licenseUrl && <> · <a href={cover.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{cover.license}</a></>}
          </p>}
          <div className="grid gap-10 p-7 sm:p-10 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section>
              {event.summary && <>
                <h2 className="text-sm font-bold text-[#008f45]">행사 소개</h2>
                <p className="mt-4 whitespace-pre-line text-lg leading-8 text-[#4f5d55]">{event.summary}</p>
              </>}
              <div className={event.summary ? "mt-10 border-t border-[#e4ebe6] pt-8" : undefined}>
                <h2 className="text-xl font-bold">행사 안내</h2>
                {participation && <section aria-label="참가 안내" className="mt-5 rounded-2xl border border-[#dce6df] bg-[#f7faf8] p-5">
                  {!hasEnded && <p className="inline-flex rounded-full bg-[#e1eee6] px-3 py-1 text-xs font-bold text-[#17673d]">{participation.label}</p>}
                  <dl className="mt-5 space-y-4 text-sm leading-6">
                    {([
                      ["참여 종목", participation.guide.programs],
                      ["참가 대상", participation.guide.eligibility],
                      ["참가비", participation.guide.fee],
                      ["신청 방법", participation.guide.registrationGuide],
                    ] as const).map(([label, value]) => value && <div key={label}><dt className="font-bold text-[#374d40]">{label}</dt><dd className="mt-1 whitespace-pre-line text-[#526058]">{value}</dd></div>)}
                  </dl>
                  {participation.guide.note && <p className="mt-4 whitespace-pre-line text-xs leading-6 text-[#68756d]">{participation.guide.note}</p>}
                  <p className="mt-5 border-t border-[#dce6df] pt-4 text-xs leading-6 text-[#68756d]">공식 안내 확인일: {participation.guide.verifiedAt.replaceAll("-", ".")}<br />접수·잔여 인원은 실시간 연동이 아닙니다. 신청 전 공식 홈페이지의 최신 공지를 확인해 주세요.</p>
                </section>}
                {!hasEnded && <p className="mt-3 text-sm leading-7 text-[#6b776f]">방문 전 공식 안내에서 최신 운영 정보를 확인해 주세요.</p>}
                {organizer && <p className="mt-3 text-xs leading-6 text-[#6b776f]">행사 안내 출처: {organizer}</p>}
              </div>
            </section>
            <aside className="h-fit rounded-2xl bg-[#f1f7f3] p-6">
              <h2 className="font-bold">행사 정보</h2>
              <dl className="mt-5 space-y-5 text-sm">
                <div className="flex gap-3"><AppIcon name="calendar" className="mt-0.5 size-5 shrink-0 text-[#008f45]" /><div><dt className="font-semibold text-[#526058]">일정</dt><dd className="mt-1 text-[#172033]">{eventPeriod(event)}</dd></div></div>
                <div className="flex gap-3"><AppIcon name="mapPin" className="mt-0.5 size-5 shrink-0 text-[#008f45]" /><div><dt className="font-semibold text-[#526058]">장소</dt><dd className="mt-1 leading-6 text-[#172033]">{location}</dd></div></div>
              </dl>
              <SaveActivityButton activityId={event.id} />
              {calendarHref ? <div className="mt-6"><a href={calendarHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#008f45] bg-white px-3 py-3 text-sm font-bold text-[#008f45] transition hover:bg-[#e8f5ed] focus-visible:outline-2 focus-visible:outline-[#008f45]">Google 캘린더에 추가<AppIcon name="calendar" /></a><p className="mt-2 text-xs leading-5 text-[#68756d]">새 창에서 행사 기간을 확인하고 저장해 주세요. 종일 일정으로 입력되며 시간은 변경할 수 있어요.</p></div> : !hasEnded && <p className="mt-4 text-xs text-[#68756d]">행사 일정 확인 후 캘린더에 추가할 수 있어요.</p>}
              {event.sourceUrl && <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#008f45] text-sm font-bold text-white transition hover:bg-[#00783a]">공식 안내 보기<AppIcon name="arrowRight" /></a>}
            </aside>
          </div>
        </article>
      </div>
    </main>
    {posterOpen && posterImage && (
      <dialog ref={posterDialogRef} aria-label={`${title} ${imageLabel} 원본 보기`} onCancel={closePoster} onClick={(mouseEvent) => { if (mouseEvent.target === mouseEvent.currentTarget) closePoster(); }} className="fixed inset-0 z-[100] m-0 h-dvh w-screen max-h-none max-w-none cursor-zoom-out bg-black/90 p-3 backdrop:bg-black/60 sm:p-6">
        <div className="mx-auto flex h-full w-full max-w-[1500px] cursor-default flex-col gap-2">
          <div className="flex shrink-0 items-center justify-between gap-3">
            <button type="button" onClick={closePoster} className="order-2 rounded-full border border-white/30 px-4 py-2 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">닫기 ×</button>
            <a href={posterImage} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/30 px-4 py-2 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">원본 이미지 열기</a>
          </div>
          {photoAttribution ? <EventPhoto src={posterImage} title={title} attribution={photoAttribution} caption={imageCaption} sizes="100vw" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-white" frameClassName="min-h-0 flex-1" />
            : <div className="relative min-h-0 flex-1"><Image src={posterImage} alt={`${title} ${imageLabel}`} fill sizes="100vw" className="object-contain" /></div>}
        </div>
      </dialog>
    )}
    </>
  );
}
