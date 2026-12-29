"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { api } from "@/lib/api/service";
import type { ActivityExploreResponse } from "@/lib/api/dto";
import { eventCategory, eventPeriod, eventSchedule, homeEventHighlight, isSportsEvent, selectFeaturedEvents, upcomingEvents } from "@/lib/eventParticipation";
import { SERVICE_INFO } from "@/lib/serviceInfo";
import { ApiError } from "@/lib/api/repository";
import { passportLevelLabel, resolvePassportLevel } from "@/lib/passportLevel";
import { AppIcon, type AppIconName } from "./AppIcon";
import { EVENT_PHOTO_CREDIT_ID, eventPhotoAttribution } from "./EventPhoto";
import { EventCover, eventCover } from "./EventCover";
import heroImage from "@/imports/LandingPage/a0d5da596bc83d9effc7a18d6702727ac6b06d43.png";

const categories: Array<{ image?: string; icon?: AppIconName; title: string; description: string; filter: string; color: string; tint: string }> = [
  { icon: "mountain", title: "산악 스포츠", description: "산악자전거 · 트레일 러닝", filter: "산악스포츠", color: "#008f45", tint: "#f0f8f3" },
  { icon: "snowflake", title: "동계 스포츠", description: "스키 · 스노보드", filter: "동계스포츠", color: "#38a9da", tint: "#f0f9fd" },
  { icon: "waves", title: "수상 스포츠", description: "래프팅 · 카약 · 보트", filter: "수상스포츠", color: "#2475d5", tint: "#f0f5fd" },
  { icon: "running", title: "육상 스포츠", description: "마라톤 · 트레킹 · 워킹", filter: "육상스포츠", color: "#ed7926", tint: "#fff6ee" },
  { image: "/olympic-rings-white.svg", title: "올림픽 레거시", description: "스키점프 · 경기장 투어", filter: "올림픽레거시", color: "#536477", tint: "#f5f7f9" },
];

const evergreenHero = {
  tag: "강원 스포츠 패스포트",
  title: "강원에서 즐기는 스포츠",
  description: "강원에서 열리는 스포츠 대회와 체험을 찾아보세요.",
  href: "/events/",
  actionLabel: "스포츠 행사 일정 보기",
};

const quickLinks: Array<{ icon: AppIconName; title: string; description: string; href?: string }> = [
  { icon: "map", title: "지역별로 보기", description: "강원 18개 시군의 활동을 지도에서 확인하세요.", href: "/map" },
  { icon: "calendar", title: "내 행사 일정", description: "저장한 행사를 모아보고 Google 캘린더에 추가하세요.", href: "/saved-events/" },
  { icon: "users", title: "스포츠 피드", description: "강원에서 즐긴 순간을 사진으로 나눠보세요.", href: "/community" },
  { icon: "instagram", title: "Instagram", description: "강원 스포츠 패스포트의 새로운 소식을 만나보세요.", href: SERVICE_INFO.instagramUrl },
];

const gangwonWeatherRegions = [
  { name: "춘천시", latitude: 37.8813, longitude: 127.7298 },
  { name: "원주시", latitude: 37.3422, longitude: 127.9202 },
  { name: "강릉시", latitude: 37.7519, longitude: 128.8761 },
  { name: "동해시", latitude: 37.5247, longitude: 129.1143 },
  { name: "태백시", latitude: 37.1641, longitude: 128.9856 },
  { name: "속초시", latitude: 38.207, longitude: 128.5918 },
  { name: "삼척시", latitude: 37.4499, longitude: 129.1652 },
  { name: "홍천군", latitude: 37.6972, longitude: 127.8887 },
  { name: "횡성군", latitude: 37.4917, longitude: 127.985 },
  { name: "영월군", latitude: 37.1836, longitude: 128.4617 },
  { name: "평창군", latitude: 37.3705, longitude: 128.3903 },
  { name: "정선군", latitude: 37.3807, longitude: 128.6609 },
  { name: "철원군", latitude: 38.1467, longitude: 127.3134 },
  { name: "화천군", latitude: 38.1062, longitude: 127.7082 },
  { name: "양구군", latitude: 38.11, longitude: 127.9898 },
  { name: "인제군", latitude: 38.0697, longitude: 128.1707 },
  { name: "고성군", latitude: 38.3806, longitude: 128.4679 },
  { name: "양양군", latitude: 38.0754, longitude: 128.619 },
] as const;

export default function HomePage() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [weatherRetry, setWeatherRetry] = useState(0);
  const [weatherFailed, setWeatherFailed] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherRegionIndex, setWeatherRegionIndex] = useState(2);
  const [temperature, setTemperature] = useState<number | null>(null);
  const [temperatureRange, setTemperatureRange] = useState("날씨 불러오는 중");
  const [weatherDetail, setWeatherDetail] = useState("날씨 정보 확인 중");
  const [events, setEvents] = useState<ActivityExploreResponse[]>([]);
  const [failedHeroImages, setFailedHeroImages] = useState<Set<string>>(() => new Set());
  const [eventMessage, setEventMessage] = useState("행사를 불러오는 중…");
  const [passportProfile, setPassportProfile] = useState<{ displayName: string; stampCount: number | null; level: string | null; status: "loading" | "guest" | "ready" | "error" }>({ displayName: "", stampCount: null, level: null, status: "loading" });
  const [passportRetry, setPassportRetry] = useState(0);
  const featuredEvents = selectFeaturedEvents(events);
  const featuredCount = featuredEvents.length;
  const visibleHeroIndex = featuredCount ? heroIndex % featuredCount : 0;
  const featured = featuredEvents[visibleHeroIndex];
  const highlight = featured ? homeEventHighlight(featured) : undefined;
  const featuredCover = eventCover(featured?.metadata);
  const featuredAttribution = eventPhotoAttribution(featured?.metadata);
  const officialCover = featuredCover && !failedHeroImages.has(featuredCover.url) ? featuredCover : null;
  const original = featured?.representativeImageUrl;
  const featuredImage = officialCover?.url ?? (original && !failedHeroImages.has(original) ? original : null);
  const featuredImageKind = officialCover?.kind ?? featured?.metadata?.imageType;
  const photoCredit = officialCover?.sourceUrl
    ?? (featuredImage && featuredAttribution ? featuredAttribution.sourceUrl : undefined);
  const useFullImage = featuredImageKind === "poster" || (!officialCover && featuredAttribution &&
    /licenseType[34]\.do$/.test(featuredAttribution.licenseUrl));
  const eventCards = events.slice(0, 4);
  const hero = featured ? {
    tag: highlight?.type ?? eventSchedule(featured).label,
    title: highlight?.title ?? featured.placeName ?? "강원 스포츠 행사",
    description: highlight?.description ?? (featured.summary || featured.address || "행사 일정과 장소를 확인하세요."),
    href: `/events/detail/?id=${featured.id}`,
    actionLabel: "행사 자세히 보기",
  } : evergreenHero;
  const weatherRegion = gangwonWeatherRegions[weatherRegionIndex];
  const showPreviousHero = () => setHeroIndex((current) => (current - 1 + featuredCount) % featuredCount);
  const showNextHero = () => setHeroIndex((current) => (current + 1) % featuredCount);
  const changeWeatherRegion = (direction: -1 | 1) => {
    setWeatherLoading(true);
    setWeatherFailed(false);
    setTemperature(null);
    setTemperatureRange("날씨 불러오는 중");
    setWeatherDetail("날씨 정보 확인 중");
    setWeatherRegionIndex((current) => (current + direction + gangwonWeatherRegions.length) % gangwonWeatherRegions.length);
  };

  useEffect(() => {
    let cancelled = false;

    api.weather({ latitude: weatherRegion.latitude, longitude: weatherRegion.longitude })
      .then((weather) => {
        if (cancelled) return;
        setWeatherLoading(false);
        setWeatherFailed(false);
        setTemperature(weather.temperatureC === null ? null : Math.round(weather.temperatureC));
        setTemperatureRange(weather.precipitationProbability === null ? "강수 확률 확인 중" : `강수 확률 ${weather.precipitationProbability}%`);
        const labels: Record<string, string> = { clear: "맑음", cloudy: "구름 많음", overcast: "흐림", none: "", rain: "비", rain_snow: "비·눈", snow: "눈", shower: "소나기" };
        setWeatherDetail([labels[weather.sky ?? ""], labels[weather.precipitationType ?? ""]].filter(Boolean).join(" · ") || "날씨 정보 확인 중");
      })
      .catch(() => {
        if (cancelled) return;
        setWeatherLoading(false);
        setWeatherFailed(true);
        setTemperatureRange("날씨를 불러오지 못했습니다");
        setWeatherDetail("잠시 후 다시 확인해 주세요");
      });

    return () => {
      cancelled = true;
    };
  }, [weatherRegion.latitude, weatherRegion.longitude, weatherRetry]);

  useEffect(() => {
    if (!autoPlay || weatherLoading) return;
    const timer = window.setTimeout(() => {
      setWeatherLoading(true);
      setWeatherFailed(false);
      setTemperature(null);
      setTemperatureRange("날씨 불러오는 중");
      setWeatherDetail("날씨 정보 확인 중");
      setWeatherRegionIndex((current) => (current + 1) % gangwonWeatherRegions.length);
    }, 8000);

    return () => window.clearTimeout(timer);
  }, [weatherRegionIndex, autoPlay, weatherLoading]);

  useEffect(() => {
    if (!autoPlay || featuredCount < 2) return;
    const timer = window.setTimeout(() => {
      setHeroIndex((current) => (current + 1) % featuredCount);
    }, 7000);

    return () => window.clearTimeout(timer);
  }, [heroIndex, autoPlay, featuredCount]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { if (media.matches) setAutoPlay(false); };
    const timer = window.setTimeout(update, 0);
    media.addEventListener("change", update);
    return () => { window.clearTimeout(timer); media.removeEventListener("change", update); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let requestId = 0;
    const loadPassport = async () => {
      const request = ++requestId;
      const user = api.currentUser();
      if (!api.hasToken()) {
        setPassportProfile({ displayName: "", stampCount: null, level: null, status: "guest" });
        return;
      }
      const displayName = user?.nickname || user?.email.split("@")[0] || "패스포트 회원";
      setPassportProfile({ displayName, stampCount: null, level: null, status: "loading" });
      try {
        const stampbook = await api.myStampbook();
        if (cancelled || request !== requestId) return;
        const stampCount = stampbook.summary.collected;
        setPassportProfile({ displayName, stampCount, level: passportLevelLabel(resolvePassportLevel(stampCount)), status: "ready" });
      } catch (error) {
        if (cancelled || request !== requestId) return;
        setPassportProfile({ displayName: error instanceof ApiError && error.status === 401 ? "" : displayName, stampCount: null, level: null, status: error instanceof ApiError && error.status === 401 ? "guest" : "error" });
      }
    };
    const timer = window.setTimeout(() => void loadPassport(), 0);
    window.addEventListener("sportspassport-auth-change", loadPassport);
    return () => { cancelled = true; window.clearTimeout(timer); window.removeEventListener("sportspassport-auth-change", loadPassport); };
  }, [passportRetry]);

  useEffect(() => {
    let active = true;
    api.events.list({ page: 1, size: 100, sportsOnly: true })
      .then((items) => {
        if (!active) return;
        const current = upcomingEvents(items.filter(isSportsEvent));
        setEvents(current);
        setEventMessage(current.length ? "" : "현재 예정된 스포츠 행사가 없습니다.");
      })
      .catch(() => {
        if (active) setEventMessage("행사를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.");
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-[#f3f7f4] text-[#172033]">
      <section className="bg-gradient-to-b from-[#e8f0eb] via-[#f3f7f4] to-[#f3f7f4] px-4 pb-14 pt-8 sm:px-6 lg:px-8">
        <div data-testid="home-hero" className="relative mx-auto min-h-[500px] max-w-[1280px] overflow-hidden rounded-[28px] bg-[#244839] shadow-[0_20px_60px_rgba(21,55,40,0.18)] motion-safe:transition-colors motion-safe:duration-300"
          style={featured ? { backgroundColor: highlight?.color ?? "#244839" } : undefined}>
          {!featured && <div data-testid="home-hero-background" aria-hidden="true" className="pointer-events-none absolute inset-0">
            <Image src={heroImage} alt="" fill preload unoptimized sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover object-[center_38%]" />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,35,27,0.84)_0%,rgba(10,35,27,0.65)_76%,rgba(10,35,27,0.40)_100%)]" />
          </div>}
          <div className="relative z-10 grid min-h-[500px] items-center gap-5 p-5 sm:gap-6 sm:p-8 lg:grid-cols-[160px_minmax(0,1fr)_180px] xl:grid-cols-[180px_minmax(0,1fr)_200px] xl:p-10">
            <aside data-testid="home-weather" className="order-2 rounded-2xl border border-white/60 bg-white/95 p-5 shadow-xl backdrop-blur lg:order-1">
              <div className="flex items-center justify-between gap-2">
                <button type="button" onClick={() => changeWeatherRegion(-1)} aria-label="이전 지역 날씨" className="cursor-pointer rounded-full p-1 text-[#687385] transition hover:bg-[#edf3ef] hover:text-[#008f45]"><AppIcon name="chevronLeft" className="size-4" /></button>
                <p className="text-center text-xs font-semibold text-[#687385]">{weatherRegion.name} 오늘의 날씨</p>
                <button type="button" onClick={() => changeWeatherRegion(1)} aria-label="다음 지역 날씨" className="cursor-pointer rounded-full p-1 text-[#687385] transition hover:bg-[#edf3ef] hover:text-[#008f45]"><AppIcon name="chevronRight" className="size-4" /></button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[#162033]">
                <AppIcon name="cloudSun" className="size-8 text-[#f4b400]" />
                <strong className="text-3xl">{temperature === null ? "--" : temperature}°</strong>
                <span className="ml-auto text-[10px] font-medium text-[#8a9590]">{weatherRegionIndex + 1} / {gangwonWeatherRegions.length}</span>
              </div>
              <p className="mt-2 text-xs text-[#687385]">{temperatureRange}</p>
              <p className="mt-3 flex items-center gap-1.5 rounded-lg border border-[#f3d76c] bg-[#fff9df] px-2.5 py-2 text-[11px] text-[#9b6900]">
                <AppIcon name="activity" className="size-3.5" /> {weatherDetail}
              </p>
              {weatherFailed && <button type="button" onClick={() => { setWeatherLoading(true); setWeatherFailed(false); setTemperatureRange("날씨 불러오는 중"); setWeatherRetry(value => value + 1); }} className="mt-2 cursor-pointer text-xs font-semibold text-[#007a3d] underline">날씨 다시 불러오기</button>}
            </aside>

            <div className="order-1 min-w-0 text-white lg:order-2">
              <div className={featured ? "grid items-center gap-4 sm:grid-cols-2" : undefined}>
                {featured && <figure className="min-w-0">
                  <Link href={hero.href} aria-label={`${hero.title} 자세히 보기`} data-testid="home-hero-event-image"
                    className="relative block aspect-[3/2] w-full overflow-hidden rounded-2xl bg-black/20 ring-1 ring-inset ring-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                    {featuredImage ? <Image key={featuredImage} src={featuredImage} alt={officialCover?.caption ?? `${hero.title} 대표 이미지`}
                      fill unoptimized loading="eager" sizes="(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 32vw"
                      className={`motion-safe:animate-[hero-fade_260ms_ease-out] ${useFullImage ? "object-contain" : "object-cover"}`}
                      onError={() => setFailedHeroImages((previous) => new Set(previous).add(featuredImage))}
                    /> : <span className="absolute inset-0 grid place-items-center"><AppIcon name="calendar" className="size-12 text-white/45" /></span>}
                  </Link>
                  <figcaption className="mt-2 h-5 truncate text-xs leading-5 text-white/85">
                    {photoCredit && <a href={photoCredit} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      {officialCover?.caption ?? "행사 이미지 출처"}
                    </a>}
                  </figcaption>
                </figure>}
                <div aria-live="polite" className="min-w-0">
                  <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{hero.tag}</span>
                  <div data-testid="home-hero-heading" className="mt-2 flex h-[6.25rem] items-center">
                    <h1 className="line-clamp-3 min-w-0 text-[24px] font-bold leading-[1.16] tracking-[-0.04em] [word-break:keep-all] [overflow-wrap:anywhere] sm:text-[26px] xl:text-[28px]">{hero.title}</h1>
                  </div>
                  <p className="mt-1 h-[3.75rem] max-w-xl line-clamp-3 text-sm leading-5 text-white/90">{hero.description}</p>
                  {featured && <div className="mt-3 space-y-1.5 text-sm text-white/90">
                    <p className="flex items-center gap-2"><AppIcon name="calendar" className="size-4 shrink-0" /><span className="truncate">{eventPeriod(featured)}</span></p>
                    <p className="flex items-center gap-2"><AppIcon name="mapPin" className="size-4 shrink-0" /><span className="truncate">{highlight?.location ?? featured.sigun ?? featured.region ?? "강원특별자치도"}</span></p>
                  </div>}
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link href={hero.href} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#00a94f] px-5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#008f43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                      {hero.actionLabel}<AppIcon name="arrowRight" />
                    </Link>
                  </div>
                </div>
              </div>
              {featuredCount > 1 && <div className="mt-4 flex items-center justify-center gap-3 text-sm text-white/90">
                <button type="button" onClick={showPreviousHero} aria-label="이전 행사" className="cursor-pointer rounded-full bg-white/15 p-1.5 transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><AppIcon name="chevronLeft" /></button>
                <span className="min-w-9 text-center">{visibleHeroIndex + 1} / {featuredCount}</span>
                <button type="button" onClick={showNextHero} aria-label="다음 행사" className="cursor-pointer rounded-full bg-white/15 p-1.5 transition hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><AppIcon name="chevronRight" /></button>
                <div className="ml-1 flex gap-1.5" aria-label="행사 선택">
                  {featuredEvents.map((event, index) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => setHeroIndex(index)}
                      aria-label={`${index + 1}번째 행사 보기 · ${homeEventHighlight(event)?.title ?? event.placeName ?? "스포츠 행사"}`}
                      aria-current={visibleHeroIndex === index ? "true" : undefined}
                      className={`h-1.5 cursor-pointer rounded-full transition-all ${visibleHeroIndex === index ? "w-6 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"}`}
                    />
                  ))}
                </div>
              </div>}
            </div>

            <aside data-testid="home-passport" className="order-3 rounded-2xl bg-white p-4 text-[#172033] shadow-2xl">
              <h2 className="text-xs font-semibold">나의 패스포트</h2>
              {passportProfile.status !== "guest" ? <>
                <div className="mt-3 rounded-xl bg-[#008f45] p-4 text-center text-white">
                  <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-white/15"><AppIcon name="mountain" className="size-6" /></span>
                  <strong className="mt-2 block text-base">{passportProfile.displayName || "내 패스포트 확인 중"}</strong>
                  <span className="mt-1 block text-xs font-medium text-white/75">{passportProfile.level ?? (passportProfile.status === "error" ? "등급을 불러오지 못했습니다" : "등급 확인 중…")}</span>
                </div>
                <div className="mt-3 rounded-lg bg-[#f3f5f4] p-3 text-center">
                  <span className="block text-[10px] text-[#7a8491]">보유 스탬프</span>
                  <strong className="mt-1 block text-lg text-[#008f45]">{passportProfile.stampCount === null ? "—" : `${passportProfile.stampCount}개`}</strong>
                </div>
                {passportProfile.status === "error" && <div role="status" className="mt-3 text-center text-xs text-[#7a5350]"><p>정보를 불러오지 못했습니다.</p><button type="button" onClick={() => setPassportRetry(value => value + 1)} className="mt-2 cursor-pointer font-bold text-[#007a3d] underline">다시 불러오기</button></div>}
                <Link href="/passport" className="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-[#008f45] text-xs font-semibold text-white transition hover:bg-[#00783a]">패스포트 보기</Link>
              </> : <Link href="/login" className="mt-3 flex min-h-44 flex-col items-center justify-center rounded-xl bg-[#008f45] p-4 text-center text-white transition hover:bg-[#00783a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008f45] focus-visible:ring-offset-2">
                <span className="flex size-12 items-center justify-center rounded-full bg-white/15"><AppIcon name="lock" className="size-6" /></span>
                <strong className="mt-3 text-base">로그인 필요</strong>
                <span className="mt-1 text-xs text-white/75">로그인하고 내 패스포트를 확인하세요</span>
              </Link>}
            </aside>
          </div>
        </div>
      </section>

      <div className="relative z-20 mx-auto -mt-[86px] max-w-[1180px] px-4 sm:px-6">
        <form role="search" action="/sports" className="flex min-h-20 items-center gap-3 rounded-2xl border border-[#dce5df] bg-white p-3 shadow-[0_18px_45px_rgba(25,70,49,0.18)] sm:p-4">
          <AppIcon name="search" className="ml-2 size-6 text-[#7a8780]" />
          <label htmlFor="home-search" className="sr-only">스포츠 장소와 지역 검색</label>
          <input id="home-search" name="q" type="search" placeholder="스포츠 장소나 지역을 검색해보세요" className="h-12 min-w-0 flex-1 rounded-xl bg-[#f3f5f4] px-4 text-sm outline-none placeholder:text-[#8c9691] focus:ring-2 focus:ring-[#008f45]/30" />
          <button type="submit" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[#008f45] px-5 text-sm font-semibold text-white transition hover:bg-[#00783a] sm:px-7">검색<AppIcon name="arrowRight" /></button>
        </form>
      </div>

      <section className="bg-white pb-10 pt-16">
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <h2 className="text-lg font-bold">이번 주말, 어떤 강원 스포츠를 즐겨볼까요?</h2>
          <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => <Link key={category.title} href={{ pathname: "/sports", query: { sport: category.filter } }} style={{ "--sport-color": category.color, "--sport-tint": category.tint } as CSSProperties} className="group relative overflow-hidden rounded-2xl border border-[#e0e7e2] bg-white text-left shadow-sm transition duration-300 hover:border-[var(--sport-color)] hover:shadow-lg motion-safe:hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sport-color)]">
              <span aria-hidden="true" className="absolute inset-x-5 top-0 z-10 h-[3px] rounded-b-full bg-[var(--sport-color)] opacity-75 transition-opacity group-hover:opacity-100" />
              <span className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-white">
                {category.image ? <Image src={category.image} alt={`${category.title} 대표 이미지`} fill sizes="(max-width: 768px) 50vw, 20vw" className="object-contain p-5" /> : category.icon && <AppIcon name={category.icon} className="size-20 text-[var(--sport-color)] transition duration-300 motion-safe:group-hover:scale-110 sm:size-24" strokeWidth={1.6} />}
              </span>
              <span className="block border-t border-[#edf1ee] bg-[var(--sport-tint)] p-4"><span className="flex items-center justify-between gap-2"><strong className="block text-sm">{category.title}</strong><AppIcon name="arrowRight" className="size-4 text-[var(--sport-color)] transition-transform motion-safe:group-hover:translate-x-1" /></span><span className="mt-1 block text-xs text-[#626e7a]">{category.description}</span></span>
            </Link>)}
          </div>
        </div>
      </section>

      <section className="bg-[#f3f7f4] py-12">
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <div className="flex items-center justify-between"><h2 className="text-xl font-bold">강원 스포츠 행사</h2><Link href="/events/" className="inline-flex items-center gap-1 text-sm font-semibold text-[#008f45]">전체보기<AppIcon name="arrowRight" /></Link></div>
          {eventCards.length === 0 && <p role="status" className="mt-7 rounded-2xl border border-[#dfe8e2] bg-white p-8 text-center text-sm text-[#6f7a87]">{eventMessage}</p>}
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {eventCards.map((event) => {
              const title = event.placeName ?? `강원 행사 #${event.id}`;
              const eventHref = `/events/detail/?id=${event.id}`;
              const image = event.representativeImageUrl;
              const photoAttribution = image ? eventPhotoAttribution(event.metadata) : null;
              const cover = eventCover(event.metadata);
              const sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw";
              return <article key={event.id} className="group h-full overflow-hidden rounded-2xl border border-[#e0e7e2] bg-white shadow-sm transition hover:shadow-lg focus-within:ring-2 focus-within:ring-[#008f45]">
                  <Link href={cover || photoAttribution ? `${eventHref}#${EVENT_PHOTO_CREDIT_ID}` : eventHref} aria-label={cover || photoAttribution ? `${title} 사진 출처 보기` : `${title} 자세히 보기`} className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#008f45]">
                    <EventCover src={cover?.url ?? image} fallbackSrc={cover ? image : null} alt="" sizes={sizes} />
                  </Link>
                  <div className="p-4">
                    <p className="mb-1 text-xs font-semibold text-[#526a5b]">{eventCategory(event)}</p>
                    <h3 className="font-bold"><Link href={eventHref} className="rounded hover:text-[#008f45] hover:underline focus-visible:outline-2 focus-visible:outline-[#008f45]">{title}</Link></h3>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[#6d7884]"><AppIcon name="calendar" />{eventPeriod(event)}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#008f45]"><AppIcon name={event.hasMission ? "award" : "mapPin"} />{event.hasMission ? "패스포트 미션 참여 가능" : event.sigun ?? event.region ?? "강원특별자치도"}</p>
                  </div>
                </article>;
            })}
          </div>
        </div>
      </section>

      <section className="bg-white py-12">
        <div className="mx-auto grid max-w-[1180px] gap-5 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {quickLinks.map((link) => {
            const content = <><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ec] text-[#008f45]"><AppIcon name={link.icon} className="size-5" /></span><span><strong className="block text-sm">{link.title}</strong><span className="mt-1 block text-xs text-[#7a8491]">{link.description}</span></span></>;
            const className = "flex items-center gap-4 rounded-2xl border border-[#e1e8e3] p-5 text-left transition hover:border-[#9ac4aa] hover:shadow-md";
            if (link.href?.startsWith("/")) return <Link key={link.title} href={link.href} className={`${className} cursor-pointer`}>{content}</Link>;
            return link.href ? <a key={link.title} href={link.href} target="_blank" rel="noopener noreferrer" className={`${className} cursor-pointer`}>{content}</a> : <button key={link.title} type="button" className={className}>{content}</button>;
          })}
        </div>
      </section>

    </div>
  );
}
