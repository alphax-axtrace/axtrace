"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trophy,
} from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  buildReplayState,
  formatDelta,
  formatLapTime,
  getSepangReplayDemoData,
  type ReplayEvent,
  type ReplayStanding,
  type ReplayStatus,
} from "@/lib/agents/runtime/replay";

const SPEED_OPTIONS = [1, 5, 10, 20] as const;
type ReplaySpeed = (typeof SPEED_OPTIONS)[number];
const CUSTOMER_CAR_NO = "289";
const CAR_COLORS = [
  "bg-blue-500",
  "bg-red-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-cyan-500",
  "bg-orange-500",
] as const;

const CAR_RING_COLORS = [
  "ring-blue-500",
  "ring-red-500",
  "ring-amber-500",
  "ring-emerald-500",
  "ring-purple-500",
  "ring-pink-500",
  "ring-cyan-500",
  "ring-orange-500",
] as const;

const CAR_BORDER_COLORS = [
  "border-blue-500",
  "border-red-500",
  "border-amber-500",
  "border-emerald-500",
  "border-purple-500",
  "border-pink-500",
  "border-cyan-500",
  "border-orange-500",
] as const;

function carIndex(carNo: string): number {
  const numeric = Number.parseInt(carNo, 10);
  if (!Number.isFinite(numeric)) return 0;
  return Math.abs(numeric) % CAR_COLORS.length;
}

function getCarColor(carNo: string): string {
  return CAR_COLORS[carIndex(carNo)];
}

function getCarRing(carNo: string): string {
  return CAR_RING_COLORS[carIndex(carNo)];
}

function getCarBorder(carNo: string): string {
  return CAR_BORDER_COLORS[carIndex(carNo)];
}

function statusClass(status: ReplayStatus): string {
  if (status === "ATTENTION") return "border-red-200 bg-red-50 text-red-700";
  if (status === "WATCH") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

function statusDotClass(status: ReplayStatus): string {
  if (status === "ATTENTION") return "bg-red-500";
  if (status === "WATCH") return "bg-amber-500";
  return "bg-emerald-500";
}

function formatStatus(status: ReplayStatus, t: (key: string) => string): string {
  if (status === "ATTENTION") return t("replay.statusAttention");
  if (status === "WATCH") return t("replay.statusWatch");
  return t("replay.statusStable");
}

function getEventShape(kind: ReplayEvent["kind"]): string {
  if (kind === "deviation") return "rounded-full scale-125";
  if (kind === "pit") return "rotate-45 rounded-[3px]";
  return "rounded-sm";
}

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-1 truncate text-xl font-semibold text-slate-950">
            {value}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>
        </div>
        <div className="rounded-xl bg-slate-100 p-2 text-slate-600">{icon}</div>
      </div>
    </div>
  );
}

function MobileHero({
  standing,
  currentTimeSec,
  t,
}: {
  standing: ReplayStanding | null;
  currentTimeSec: number;
  t: (key: string) => string;
}) {
  if (!standing) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:hidden">
      <div className="flex items-center gap-3">
        <div className={`h-14 w-2 rounded-full ${getCarColor(standing.carNo)}`} />

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {t("replay.watchCar")}
          </p>
          <p className="truncate text-2xl font-bold text-slate-950">
            {t("replay.car")} {standing.carNo}
          </p>
          <p className="truncate text-xs text-slate-500">{standing.team}</p>
        </div>

<div className="grid grid-cols-2 gap-2">
  <div className="rounded-2xl bg-slate-50 px-3 py-2 text-center">
    <p className="text-[11px] text-slate-500">{t("replay.position")}</p>
    <p className="text-xl font-bold text-slate-950">#{standing.position}</p>
  </div>

  <div className="rounded-2xl bg-slate-50 px-3 py-2 text-center">
    <p className="text-[11px] text-slate-500">{t("replay.lap")}</p>
    <p className="text-xl font-bold text-slate-950">{standing.lap}</p>
  </div>

  {/* 🔥 NEW: Race Time */}
  <div className="col-span-2 rounded-2xl bg-blue-50 px-3 py-2 text-center">
    <p className="text-[11px] text-blue-600">{t("replay.replayTime")}</p>
    <p className="text-lg font-bold text-blue-700">
      {formatLapTime(currentTimeSec)}
    </p>
  </div>

  {/* 🔥 NEW: Last Lap */}
  <div className="col-span-2 rounded-2xl bg-slate-50 px-3 py-2 text-center">
    <p className="text-[11px] text-slate-500">{t("replay.last")}</p>
    <p className="text-base font-semibold text-slate-800">
      {standing.lastLapText}
    </p>
  </div>
</div>
      </div>
    </section>
  );
}

function TelemetryStrip({
  standings,
  focusedCarNo,
  telemetryCardRefs,
  highlightCarNo,
  onSelectCar,
  t,
}: {
  standings: ReplayStanding[];
  focusedCarNo: string | null;
  telemetryCardRefs: React.MutableRefObject<
    Record<string, HTMLButtonElement | null>
  >;
  highlightCarNo: string | null;
  onSelectCar: (standing: ReplayStanding) => void;
  t: (key: string) => string;
}) {
  return (
<section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {t("replay.telemetryStrip")}
        </p>
        <p className="text-xs text-slate-500">{t("replay.telemetryHint")}</p>
      </div>

      <div className="-mx-1 flex snap-x gap-2 overflow-x-auto scroll-smooth px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
{standings.slice(0, 8).map((standing) => {
          const active =
            focusedCarNo === standing.carNo || highlightCarNo === standing.carNo;

          return (
<button
  key={standing.carNo}
  ref={(node) => {
    telemetryCardRefs.current[standing.carNo] = node;
  }}
  type="button"
  onClick={() => onSelectCar(standing)}
              className={`relative min-w-[142px] snap-start overflow-hidden rounded-2xl border bg-white px-3 py-3 text-left shadow-sm transition sm:min-w-[148px] ${
                active
                  ? `scale-[1.02] ring-2 ${getCarRing(standing.carNo)}`
                  : "border-slate-200"
              }`}
            >
              <div className={`absolute left-0 top-0 h-full w-1.5 ${getCarColor(standing.carNo)}`} />
              <div className="pl-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-950">
                    {t("replay.car")} {standing.carNo}
                  </p>
                  <span className={`h-2.5 w-2.5 rounded-full ${getCarColor(standing.carNo)}`} />
                </div>

                <p className="mt-1 truncate text-[11px] text-slate-500">
                  {standing.team}
                </p>

                <div className="mt-2 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">
                      {t("replay.lap")} {standing.lap}
                    </p>
                    <p className="text-xs font-semibold text-slate-800">
                      {standing.lastLapText}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusClass(
                      standing.insight.status,
                    )}`}
                  >
                    {formatStatus(standing.insight.status, t)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ReplayTimeline({
  currentTimeSec,
  totalRaceSec,
  setCurrentTimeSec,
  setIsPlaying,
  events,
  focusedCarNo,
  isFocusMode,
  setIsFocusMode,
  onJumpEvent,
  t,
}: {
  currentTimeSec: number;
  totalRaceSec: number;
  setCurrentTimeSec: (value: number) => void;
  setIsPlaying: (value: boolean) => void;
  events: ReplayEvent[];
  focusedCarNo: string | null;
isFocusMode: boolean;
setIsFocusMode: (value: boolean) => void;
  onJumpEvent: (event: ReplayEvent) => void;
  t: (key: string) => string;
}) {
  const progress =
    totalRaceSec > 0 ? Math.min(100, (currentTimeSec / totalRaceSec) * 100) : 0;

  return (
    <section className="sticky top-0 z-20 rounded-2xl border border-blue-100 bg-white/95 p-3 shadow-md backdrop-blur sm:top-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
<div>
  <div className="flex flex-wrap items-center gap-2">
    <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
      {t("replay.timeline")}
    </p>

    {focusedCarNo && (
      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
        {isFocusMode
          ? `${t("replay.focusMode")}: ${t("replay.car")} ${focusedCarNo}`
          : t("replay.allRaceEvents")}
      </span>
    )}
  </div>

  <p className="text-xs text-slate-500">{t("replay.timelineHint")}</p>
</div>

<div className="flex items-center gap-2">
  <p className="text-sm font-semibold text-slate-700">
    {formatLapTime(currentTimeSec)} / {formatLapTime(totalRaceSec)}
  </p>

  {focusedCarNo && (
    <button
      type="button"
      onClick={() => setIsFocusMode(!isFocusMode)}
      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm"
    >
      {isFocusMode ? t("replay.showAll") : t("replay.focusCar")}
    </button>
  )}
</div>
      </div>

      <div className="relative mt-4 h-10">
        <div className="absolute left-0 top-1/2 h-2 w-full -translate-y-1/2 rounded-full bg-slate-200" />

<div
  className={`absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-full ${
    isFocusMode && focusedCarNo ? "bg-blue-600" : "bg-slate-500"
  }`}
  style={{ width: `${progress}%` }}
/>

        {events.map((event) => {
          const rawLeft = (event.raceTimeSec / totalRaceSec) * 100;
          const left = Math.max(1.5, Math.min(98.5, rawLeft));
          const active = focusedCarNo === event.carNo;

          return (
            <button
              key={event.id}
              type="button"
              onClick={() => onJumpEvent(event)}
              className={`absolute top-1/2 z-20 h-4 w-4 -translate-y-1/2 cursor-pointer border-2 border-white shadow-md transition hover:scale-150 ${
                active ? "scale-150 ring-2 ring-slate-900" : ""
              } ${getCarColor(event.carNo)} ${getEventShape(event.kind)}`}
              style={{ left: `calc(${left}% - 8px)` }}
              title={`${event.kind.toUpperCase()} • ${t("replay.car")} ${
                event.carNo
              } • ${t("replay.lap")} ${event.lap}`}
            />
          );
        })}

        <input
          type="range"
          min={0}
          max={Math.max(1, Math.floor(totalRaceSec))}
          value={Math.floor(currentTimeSec)}
          onChange={(event) => {
            setCurrentTimeSec(Number(event.target.value));
            setIsPlaying(false);
          }}
          className="relative z-10 h-10 w-full cursor-pointer opacity-0"
          aria-label={t("replay.timeline")}
        />

        <div
          className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow-[0_0_16px_rgba(37,99,235,0.8)]"
          style={{ left: `calc(${progress}% - 10px)` }}
        />
      </div>

      <div className="mt-1 grid grid-cols-5 items-center text-[10px] text-slate-400 sm:text-[11px]">
        <span>00:00:00</span>
        <span className="text-center text-red-500">{t("replay.deviationMarker")}</span>
        <span className="text-center text-amber-500">{t("replay.pitMarker")}</span>
        <span className="text-center text-emerald-500">{t("replay.overtakeMarker")}</span>
        <span className="text-right">{formatLapTime(totalRaceSec)}</span>
      </div>
    </section>
  );
}

function ReplayLeaderboard({
  standings,
  focusedCarNo,
  highlightCarNo,
  t,
}: {
  standings: ReplayStanding[];
  focusedCarNo: string | null;
  highlightCarNo: string | null;
  t: (key: string) => string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-950">
          {t("replay.leaderboard")}
        </h3>
        <p className="text-xs text-slate-500">{t("replay.leaderboardHint")}</p>
      </div>

      <div className="divide-y divide-slate-100">
{standings.slice(0, 8).map((standing) => {
          const moved =
            standing.previousPosition > standing.position
              ? "up"
              : standing.previousPosition < standing.position
                ? "down"
                : "same";

          const active =
            focusedCarNo === standing.carNo || highlightCarNo === standing.carNo;

          return (
            <div
              key={standing.carNo}
              className={`grid grid-cols-[36px_1fr_auto] items-center gap-3 px-4 py-3 transition ${
                active
                  ? `border-l-4 ${getCarBorder(standing.carNo)} bg-slate-50`
                  : ""
              }`}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                {standing.position}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${getCarColor(standing.carNo)}`} />

                  <p className="font-semibold text-slate-950">
                    {t("replay.car")} {standing.carNo}
                  </p>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusClass(
                      standing.insight.status,
                    )}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusDotClass(
                        standing.insight.status,
                      )}`}
                    />
                    {formatStatus(standing.insight.status, t)}
                  </span>

                  {moved !== "same" ? (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {moved === "up"
                        ? t("replay.movedUp")
                        : t("replay.dropped")}
                    </span>
                  ) : null}
                </div>

                <p className="mt-1 truncate text-xs text-slate-500">
                  {standing.team}
                </p>

                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                  <span>
                    {t("replay.lap")} {standing.lap}
                  </span>
                  <span>
                    {t("replay.last")} {standing.lastLapText}
                  </span>
                  <span>
                    {t("replay.best")} {formatLapTime(standing.bestLapSec)}
                  </span>
                  <span>
                    {t("replay.gap")}{" "}
                    {standing.gapSec === null ? "-" : formatDelta(standing.gapSec)}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs text-slate-500">{t("replay.deviation")}</p>
                <p
                  className={`text-sm font-semibold ${
                    standing.insight.status === "ATTENTION"
                      ? "text-red-600"
                      : standing.insight.status === "WATCH"
                        ? "text-amber-600"
                        : "text-emerald-600"
                  }`}
                >
                  {formatDelta(standing.insight.deviationSec)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ActiveEventCard({
  event,
  t,
}: {
  event: ReplayEvent | null;
  t: (key: string) => string;
}) {
  if (!event) {
    return (
      <div className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:block">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
            <Gauge className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-950">
              {t("replay.mechanicInsight")}
            </h3>
            <p className="text-xs text-slate-500">
              {t("replay.noActiveDeviation")}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          {t("replay.fieldStable")}
        </div>
      </div>
    );
  }

  return (
    <div
      id="active-event"
      className={`overflow-hidden rounded-2xl border-2 ${getCarBorder(
        event.carNo,
      )} bg-white shadow-sm`}
    >
      <div className={`h-1.5 w-full ${getCarColor(event.carNo)}`} />

      <div className="p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-red-50 p-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
              {t("replay.deviationDetected")}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-950">
              {t("replay.car")} {event.carNo} — {t("replay.lap")} {event.lap}
            </h3>
            <p className="text-xs text-slate-500">{event.team}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-500">{t("replay.expected")}</p>
            <p className="mt-1 text-lg font-semibold text-slate-950">
              {formatLapTime(event.baselineSec)}
            </p>
          </div>

          <div className="rounded-xl bg-red-50 p-3">
            <p className="text-xs text-red-600">{t("replay.actual")}</p>
            <p className="mt-1 text-lg font-semibold text-red-700">
              {event.lapTimeText}
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">{t("replay.deviation")}</p>
          <p className="mt-1 text-xl font-semibold text-slate-950">
            {formatDelta(event.deviationSec)}
          </p>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t("replay.interpretation")}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            {t(`replay.${event.commentKey}`)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ReplayControlTowerView() {
  const { t } = useI18n();
  const dataset = useMemo(() => getSepangReplayDemoData(), []);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<ReplaySpeed>(10);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [highlightCarNo, setHighlightCarNo] = useState<string | null>(null);
const [focusedCarNo, setFocusedCarNo] =
  useState<string | null>(CUSTOMER_CAR_NO);
const [isFocusMode, setIsFocusMode] = useState(true);
const [playbackEvent, setPlaybackEvent] = useState<ReplayEvent | null>(null);
const [playbackStep, setPlaybackStep] = useState<
  "before" | "incident" | "after"
>("incident");
const [isAutoPlayback, setIsAutoPlayback] = useState(false);
const telemetryCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
const playbackProgress =
  playbackStep === "before"
    ? 33
    : playbackStep === "incident"
    ? 66
    : 100;
  const replayState = useMemo(
    () => buildReplayState(dataset, currentTimeSec),
    [dataset, currentTimeSec],
  );
const focusedStanding =
  replayState.standings.find((standing) => standing.carNo === focusedCarNo) ??
  replayState.standings.find((standing) => standing.carNo === CUSTOMER_CAR_NO) ??
  replayState.leader;

  const attentionCount = replayState.standings.filter(
    (standing) => standing.insight.status === "ATTENTION",
  ).length;

  const watchCount = replayState.standings.filter(
    (standing) => standing.insight.status === "WATCH",
  ).length;

  const fastestLapSec = Math.min(
    ...dataset.cars.flatMap((car) => car.laps.map((lap) => lap.lapTimeSec)),
  );

  const timelineEvents = useMemo(() => {
    const points: ReplayEvent[] = [];

    for (let sec = 0; sec <= dataset.totalRaceSec; sec += 120) {
      const state = buildReplayState(dataset, sec);

      state.events.forEach((event) => {
        const exists = points.some(
          (item) =>
            item.carNo === event.carNo &&
            item.lap === event.lap &&
            item.kind === event.kind,
        );

        if (!exists) points.push(event);
      });
    }

    const buckets = 12;
    const bucketed: ReplayEvent[] = [];

    for (let i = 0; i < buckets; i++) {
      const start = (i / buckets) * dataset.totalRaceSec;
      const end = ((i + 1) / buckets) * dataset.totalRaceSec;

      const inBucket = points.filter(
        (event) => event.raceTimeSec >= start && event.raceTimeSec < end,
      );

      const strongest = inBucket.sort((a, b) => {
        if (a.kind === "deviation" && b.kind !== "deviation") return -1;
        if (a.kind !== "deviation" && b.kind === "deviation") return 1;
        return b.deviationSec - a.deviationSec;
      })[0];

      if (strongest) bucketed.push(strongest);
    }

    return bucketed;
  }, [dataset]);

const visibleTimelineEvents = useMemo(() => {
  if (!isFocusMode || !focusedCarNo) {
    return timelineEvents;
  }

  return timelineEvents.filter((event) => event.carNo === focusedCarNo);
}, [focusedCarNo, isFocusMode, timelineEvents]);

  useEffect(() => {
    if (!isPlaying) return;

    const interval = window.setInterval(() => {
      setCurrentTimeSec((value) => {
        const nextValue = value + speed * 3;
        return nextValue >= dataset.totalRaceSec ? 0 : nextValue;
      });
    }, 300);

    return () => window.clearInterval(interval);
  }, [dataset.totalRaceSec, isPlaying, speed]);

  function flashCar(carNo: string): void {
    setHighlightCarNo(carNo);
    window.setTimeout(() => setHighlightCarNo(null), 1800);
  }

function jumpToEvent(event: ReplayEvent): void {
  setPlaybackEvent(event);
  setPlaybackStep("incident");
  setCurrentTimeSec(event.raceTimeSec);
  setIsPlaying(false);
  setFocusedCarNo(event.carNo);
  setIsFocusMode(true);
  flashCar(event.carNo);

    window.setTimeout(() => {
      document.getElementById("active-event")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
  }

function jumpPlayback(step: "before" | "incident" | "after"): void {
  if (!playbackEvent) return;

  setPlaybackStep(step);

  const offset = step === "before" ? -60 : step === "after" ? 60 : 0;

  setCurrentTimeSec(
    Math.max(
      0,
      Math.min(dataset.totalRaceSec, playbackEvent.raceTimeSec + offset),
    ),
  );
}
useEffect(() => {
  if (!isAutoPlayback || !playbackEvent) return;

  const steps: Array<"before" | "incident" | "after"> = [
    "before",
    "incident",
    "after",
  ];

  let index = 0;

  const interval = window.setInterval(() => {
    const step = steps[index];

    setPlaybackStep(step);

    const offset = step === "before" ? -60 : step === "after" ? 60 : 0;

    setCurrentTimeSec(
      Math.max(
        0,
        Math.min(dataset.totalRaceSec, playbackEvent.raceTimeSec + offset),
      ),
    );

    index += 1;

    if (index >= steps.length) {
      window.clearInterval(interval);
      setIsAutoPlayback(false);
    }
  }, 1200);

  return () => window.clearInterval(interval);
}, [dataset.totalRaceSec, isAutoPlayback, playbackEvent]);

useEffect(() => {
  if (!focusedCarNo) return;

  const node = telemetryCardRefs.current[focusedCarNo];
  if (!node) return;

  node.scrollIntoView({
    behavior: "smooth",
    inline: "center",
    block: "nearest",
  });
}, [focusedCarNo, playbackStep, isAutoPlayback]);

function selectCar(standing: ReplayStanding): void {
  setCurrentTimeSec(standing.cumulativeSec);
  setIsPlaying(false);
  setFocusedCarNo(standing.carNo);
  setIsFocusMode(true);
  flashCar(standing.carNo);
}

  const activeDeviationEvent =
    replayState.activeEvent?.kind === "deviation" ? replayState.activeEvent : null;

  return (
    <div className="h-full overflow-y-auto bg-slate-50 px-3 py-3 pb-8 text-slate-950 sm:px-6 sm:py-4 lg:px-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-3">
        <header className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t("replay.eyebrow")}
              </p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">
                {t("replay.title")}
              </h1>
              <p className="mt-1 text-sm text-slate-500">{t("replay.source")}</p>
            </div>

            <div className="flex items-center justify-between gap-2 lg:justify-end">
              <button
                type="button"
                onClick={() => setIsPlaying((value) => !value)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 sm:flex-none sm:px-4"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? t("replay.pause") : t("replay.play")}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentTimeSec(0);
                  setIsPlaying(false);
                  setFocusedCarNo(CUSTOMER_CAR_NO);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">{t("replay.reset")}</span>
              </button>

              <div className="hidden rounded-xl border border-slate-200 bg-slate-100 p-1 sm:flex">
                {SPEED_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSpeed(option)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      speed === option
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {option}x
                  </button>
                  
                ))}
              </div>
            </div>
          </div>
        </header>

        <MobileHero
  standing={focusedStanding}
  currentTimeSec={currentTimeSec}
  t={t}
/>

<ReplayTimeline
  currentTimeSec={currentTimeSec}
  totalRaceSec={dataset.totalRaceSec}
  setCurrentTimeSec={setCurrentTimeSec}
  setIsPlaying={setIsPlaying}
  events={visibleTimelineEvents}
  focusedCarNo={focusedCarNo}
  isFocusMode={isFocusMode}
  setIsFocusMode={setIsFocusMode}
  onJumpEvent={jumpToEvent}
  t={t}
/>
{playbackEvent && (
<section
  className={`rounded-2xl border bg-white p-3 shadow-sm transition ${
    isAutoPlayback
      ? "border-blue-300 shadow-[0_0_24px_rgba(37,99,235,0.18)]"
      : "border-slate-200"
  }`}
>
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {t("replay.incidentPlayback")}
    </p>

    <div className="mt-2 grid grid-cols-3 gap-2">
      {(["before", "incident", "after"] as const).map((step) => (
        <button
          key={step}
          type="button"
          onClick={() => jumpPlayback(step)}
          className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
            playbackStep === step
              ? "border-blue-500 bg-blue-50 text-blue-700"
              : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          {t(`replay.playback.${step}`)}
        </button>
        
      ))}
<div className="col-span-3 mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
  <div
    className="h-full rounded-full bg-blue-600 transition-all duration-700"
    style={{ width: `${playbackProgress}%` }}
  />
</div>      
</div>

{/* 🔥 ADD THIS AUTO BUTTON HERE */}
<button
  type="button"
  onClick={() => setIsAutoPlayback(true)}
  className="mt-2 w-full rounded-xl bg-slate-950 px-3 py-2 text-sm font-semibold text-white"
>
  {t("replay.autoPlayback")}
</button>

<p className="mt-3 text-sm text-slate-600">
  {t("replay.car")} {playbackEvent.carNo} • {t("replay.lap")}{" "}
  {playbackEvent.lap} • {formatLapTime(playbackEvent.raceTimeSec)}
</p>
  </section>
)}
        <TelemetryStrip
          standings={replayState.standings}
          focusedCarNo={focusedCarNo}
          telemetryCardRefs={telemetryCardRefs}
          highlightCarNo={highlightCarNo}
          onSelectCar={selectCar}
          t={t}
        />

        <section className="hidden grid-cols-2 gap-3 sm:grid lg:grid-cols-4">
          <StatCard
            label={t("replay.leader")}
            value={
              replayState.leader
                ? `${t("replay.car")} ${replayState.leader.carNo}`
                : t("replay.noData")
            }
            hint={replayState.leader?.team ?? t("replay.awaitingReplay")}
            icon={<Trophy className="h-5 w-5" />}
          />
          <StatCard
            label={t("replay.replayTime")}
            value={formatLapTime(currentTimeSec)}
            hint={t("replay.reconstructedTimeline")}
            icon={<Timer className="h-5 w-5" />}
          />
          <StatCard
            label={t("replay.fastestLap")}
            value={formatLapTime(fastestLapSec)}
            hint={t("replay.bestLapDataset")}
            icon={<Gauge className="h-5 w-5" />}
          />
          <StatCard
            label={t("replay.deviations")}
            value={`${attentionCount + watchCount}`}
            hint={`${attentionCount} ${t("replay.statusAttention").toLowerCase()} · ${watchCount} ${t("replay.statusWatch").toLowerCase()}`}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
        </section>

{/* ================= MY CAR ================= */}
<section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
    {t("replay.myCarInsight")}
  </p>

  <p className="mt-1 text-sm text-slate-700">
    {focusedStanding?.insight.status === "ATTENTION"
      ? t("replay.myCarAttention")
      : focusedStanding?.insight.status === "WATCH"
      ? t("replay.myCarWatch")
      : t("replay.myCarStable")}
  </p>

  <div className="mt-2 text-xs text-slate-500">
    {t("replay.car")} {focusedStanding?.carNo} • {t("replay.lap")} {focusedStanding?.lap}
  </div>
</section>

{/* ================= GLOBAL ================= */}
<section className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
  <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
    {activeDeviationEvent
      ? t("replay.globalIncident")
      : t("replay.noGlobalIncident")}
  </p>

  {activeDeviationEvent && (
    <p className="mt-1 text-xs text-slate-500">
      {t("replay.incidentContext", {
        watchCar: `${t("replay.car")} ${focusedStanding?.carNo ?? "-"}`,
        issueCar: `${t("replay.car")} ${activeDeviationEvent.carNo}`,
      })}
    </p>
  )}

  <p className="mt-2 text-sm text-slate-700">
    {activeDeviationEvent
      ? t("replay.activeInsight")
          .replace("{car}", activeDeviationEvent.carNo)
          .replace("{lap}", String(activeDeviationEvent.lap))
          .replace("{expected}", formatLapTime(activeDeviationEvent.baselineSec))
          .replace("{actual}", activeDeviationEvent.lapTimeText)
      : t("replay.fieldStable")}
  </p>
</section>

        <main className="grid grid-cols-1 gap-4 lg:grid-cols-[1.45fr_0.9fr]">
          <div className="lg:order-1">
            <ReplayLeaderboard
              standings={replayState.standings}
              focusedCarNo={focusedCarNo}
              highlightCarNo={highlightCarNo}
              t={t}
            />
          </div>

          <div className="order-first lg:order-2">
            <ActiveEventCard event={activeDeviationEvent} t={t} />
          </div>
        </main>
      </div>
    </div>
  );
}