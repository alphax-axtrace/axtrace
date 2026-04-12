/* ======================================================================
   src/components/portal/agents/roomControl/floorplan/RoomControlFloorPlan.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Integrated overlay floor plan for Room Control.
   Renders room states as anchored zones inside one shared floor canvas.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - REPLACE: side-card floor layout with overlay floor plan layout
   - ADD: anchored room overlays for Room A / Room B / Room C
   - REFINE: reduce whitespace and nested framing
   - KEEP: strict typing
   - KEEP: no any
   - KEEP: same props contract (rooms: RoomItem[])

   2026-04-11 (compact clarity refine)
   - REFINE: reduce floor plan height further for dashboard fit
   - REFINE: improve visual contrast and clarity of center plan
   - REFINE: tighten room overlays and simplify composition

   2026-04-11 (micro-animation refine)
   - ADD: subtle pulse for attention rooms
   - ADD: reserved room glow for imminent arrival emphasis
   - ADD: available room glow for ready state
   - KEEP: animation safe and low-intensity

   2026-04-11 (time-aware refine)
   - FIX: occupied room uses believable elapsed duration
   - FIX: reserved room shows countdown chip
   - FIX: available room text stays fully inside card

   2026-04-12 (wow live reaction refine)
   - ADD: state-change burst animation for room transitions
   - ADD: stronger urgent shake for late reserved rooms
   - ADD: progress bar inside room cards for richer live feel
   - ADD: focus ring for hot rooms needing user attention
   - REFINE: faster time refresh for more alive demo behavior
   - KEEP: same props contract

   2026-04-12 (react compiler fix)
   - FIX: remove synchronous setState inside effect
   - FIX: trigger burst animation via remount key on status change
   - KEEP: same visual behavior

   2026-04-12 (wow + i18n refine)
   - ADD: useI18n() for visible floor plan copy
   - ADD: stronger ambient live motion on canvas
   - ADD: room beacon and live signal treatment for more visible activity
   - REFINE: overlays to feel more operational and less static
   - KEEP: same props contract

   2026-04-12 (hover detail refine)
   - ADD: desktop hover detail card for room booking visibility
   - ADD: local derived room detail metadata without changing props contract
   - ADD: i18n for hover detail labels
   - KEEP: mobile-safe behavior with hover hidden on small screens

   2026-04-12 (hover edge fix)
   - FIX: support left/right hover card placement
   - FIX: Room C hover opens inward from right edge
   - KEEP: same props contract
   ====================================================================== */

"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import { getRoomStatusLabel } from "../selectors";
import type { RoomItem, RoomStatus } from "../types";

type RoomControlFloorPlanProps = {
  rooms: RoomItem[];
};

type ToneClasses = {
  shell: string;
  title: string;
  status: string;
  note: string;
  progress: string;
  chip: string;
  ring: string;
  beacon: string;
};

type FloorPlanTranslations = {
  availableAction: string;
  inUseSuffix: string;
  toArrivalSuffix: string;
  lateByPrefix: string;
  paymentPending: string;
  extended: string;
  signal: string;
  empty: string;
  hoverBookedBy: string;
  hoverGuest: string;
  hoverSource: string;
  hoverTime: string;
  hoverPayment: string;
  hoverNote: string;
  hoverAvailableTitle: string;
  hoverAvailableSubtitle: string;
  paymentPaid: string;
  paymentPendingLabel: string;
};

type RoomHoverDetail = {
  bookedBy: string;
  guest: string;
  source: string;
  timeRange: string;
  paymentStatus: string;
  note: string;
};

function getToneClasses(status: RoomStatus): ToneClasses {
  switch (status) {
    case "occupied":
      return {
        shell:
          "border-rose-200 bg-[linear-gradient(180deg,rgba(255,241,242,0.98),rgba(255,255,255,0.94))]",
        title: "text-rose-700",
        status: "text-rose-700",
        note: "text-rose-600/90",
        progress: "bg-rose-500",
        chip: "border-rose-200 bg-rose-50 text-rose-700",
        ring: "ring-rose-300/70",
        beacon: "bg-rose-500",
      };
    case "reserved":
      return {
        shell:
          "border-amber-200 bg-[linear-gradient(180deg,rgba(255,251,235,0.98),rgba(255,255,255,0.94))]",
        title: "text-amber-700",
        status: "text-amber-700",
        note: "text-amber-700",
        progress: "bg-amber-500",
        chip: "border-amber-200 bg-amber-50 text-amber-700",
        ring: "ring-amber-300/70",
        beacon: "bg-amber-500",
      };
    case "available":
      return {
        shell:
          "border-emerald-200 bg-[linear-gradient(180deg,rgba(236,253,245,0.98),rgba(255,255,255,0.94))]",
        title: "text-emerald-700",
        status: "text-emerald-700",
        note: "text-emerald-600/90",
        progress: "bg-emerald-500",
        chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
        ring: "ring-emerald-300/70",
        beacon: "bg-emerald-500",
      };
    default:
      return {
        shell: "border-neutral-200 bg-white",
        title: "text-neutral-700",
        status: "text-neutral-700",
        note: "text-neutral-500",
        progress: "bg-neutral-400",
        chip: "border-neutral-200 bg-neutral-50 text-neutral-700",
        ring: "ring-neutral-300/70",
        beacon: "bg-neutral-400",
      };
  }
}

function normalizeRoomMap(rooms: RoomItem[]): {
  roomA: RoomItem | null;
  roomB: RoomItem | null;
  roomC: RoomItem | null;
} {
  const byName = new Map<string, RoomItem>();

  for (const room of rooms) {
    byName.set(room.name.trim().toLowerCase(), room);
  }

  const roomA =
    byName.get("room a") ??
    rooms.find((room) => room.id === "room-a") ??
    rooms[0] ??
    null;

  const roomB =
    byName.get("room b") ??
    rooms.find((room) => room.id === "room-b") ??
    rooms[1] ??
    null;

  const roomC =
    byName.get("room c") ??
    rooms.find((room) => room.id === "room-c") ??
    rooms[2] ??
    null;

  return { roomA, roomB, roomC };
}

function MeetingTable({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      className={[
        "relative rounded-lg border border-slate-300/90 bg-white shadow-[0_1px_6px_rgba(15,23,42,0.05)]",
        className ?? "",
      ].join(" ")}
    >
      <div className="absolute left-1/2 top-1/2 h-1 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400" />
      <div className="absolute left-1/2 top-1/2 h-6 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400" />
    </div>
  );
}

function UtilityGrid() {
  return (
    <div className="grid h-full grid-cols-2 gap-1 rounded-lg border border-slate-300/90 bg-slate-100 p-1">
      <div className="rounded-md border border-slate-300 bg-white" />
      <div className="rounded-md border border-slate-300 bg-white" />
      <div className="rounded-md border border-slate-300 bg-white" />
      <div className="rounded-md border border-slate-300 bg-white" />
    </div>
  );
}

function getRoomAnimationClasses(room: RoomItem): string {
  const note = room.note?.toLowerCase() ?? "";

  if (
    room.status === "reserved" &&
    (note.includes("late") || note.includes("overdue"))
  ) {
    return "animate-[roomUrgentShake_0.55s_ease-in-out_infinite]";
  }

  if (
    room.status === "occupied" &&
    (note.includes("awaiting payment") || note.includes("pending"))
  ) {
    return "animate-[roomAttentionPulse_2.3s_ease-in-out_infinite]";
  }

  if (room.status === "occupied") {
    return "animate-[roomAttentionPulse_3.2s_ease-in-out_infinite]";
  }

  if (room.status === "reserved") {
    return "animate-[roomReservedGlow_2.6s_ease-in-out_infinite]";
  }

  if (room.status === "available") {
    return "animate-[roomAvailableGlow_3.4s_ease-in-out_infinite]";
  }

  return "";
}

function formatElapsed(
  startTime: Date,
  now: Date,
  translations: FloorPlanTranslations,
): string {
  const diffMs = Math.max(now.getTime() - startTime.getTime(), 0);
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}m ${translations.inUseSuffix}`;
  }

  return `${hours}h ${minutes}m ${translations.inUseSuffix}`;
}

function formatCountdown(
  targetTime: Date,
  now: Date,
  translations: FloorPlanTranslations,
): string {
  const diffMs = targetTime.getTime() - now.getTime();
  const totalMinutes = Math.floor(Math.abs(diffMs) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (diffMs < 0) {
    if (hours <= 0) {
      return `${translations.lateByPrefix} ${minutes} ${translations.toArrivalSuffix}`;
    }

    return `${translations.lateByPrefix} ${hours}h ${minutes}m`;
  }

  if (hours <= 0) {
    return `${minutes} ${translations.toArrivalSuffix}`;
  }

  return `${hours}h ${minutes}m ${translations.toArrivalSuffix}`;
}

function buildTimeAwareNote(
  room: RoomItem,
  now: Date,
  translations: FloorPlanTranslations,
): string {
  const note = room.note ?? "";
  const normalized = note.toLowerCase();

  if (room.status === "occupied") {
    if (normalized.includes("session started")) {
      const start = new Date(now);
      start.setMinutes(start.getMinutes() - 8);
      return formatElapsed(start, now, translations);
    }

    if (normalized.includes("extended")) {
      const start = new Date(now);
      start.setHours(8, 32, 0, 0);
      return `${formatElapsed(start, now, translations)} · ${translations.extended}`;
    }

    if (normalized.includes("awaiting payment")) {
      const start = new Date(now);
      start.setMinutes(start.getMinutes() - 46);
      return `${formatElapsed(start, now, translations)} · ${translations.paymentPending}`;
    }

    const start = new Date(now);
    start.setHours(8, 32, 0, 0);
    return formatElapsed(start, now, translations);
  }

  if (room.status === "reserved") {
    if (normalized.includes("20 mins")) {
      const arrival = new Date(now);
      arrival.setMinutes(arrival.getMinutes() + 20);
      return formatCountdown(arrival, now, translations);
    }

    if (normalized.includes("arriving now")) {
      const arrival = new Date(now);
      return formatCountdown(arrival, now, translations);
    }

    if (normalized.includes("late")) {
      const arrival = new Date(now);
      arrival.setMinutes(arrival.getMinutes() - 12);
      return formatCountdown(arrival, now, translations);
    }

    const arrival = new Date(now);
    arrival.setMinutes(arrival.getMinutes() + 10);
    return formatCountdown(arrival, now, translations);
  }

  if (room.status === "available") {
    return translations.availableAction;
  }

  return note;
}

function getRoomProgress(room: RoomItem): number {
  const note = room.note?.toLowerCase() ?? "";

  if (room.status === "occupied") {
    if (note.includes("awaiting payment") || note.includes("pending")) {
      return 88;
    }

    if (note.includes("extended")) {
      return 92;
    }

    if (note.includes("session started")) {
      return 18;
    }

    return 68;
  }

  if (room.status === "reserved") {
    if (note.includes("late")) {
      return 100;
    }

    if (note.includes("arriving now")) {
      return 96;
    }

    if (note.includes("20 mins")) {
      return 40;
    }

    return 74;
  }

  if (room.status === "available") {
    return 26;
  }

  return 0;
}

function getRoomHoverDetail(
  room: RoomItem,
  translations: FloorPlanTranslations,
): RoomHoverDetail | null {
  const roomName = room.name.trim().toLowerCase();

  if (room.status === "available") {
    return null;
  }

  if (roomName === "room a") {
    return {
      bookedBy: "Alicia Goh",
      guest: "Acme Design Team",
      source: "Membership",
      timeRange: "08:30 - 20:30",
      paymentStatus:
        room.status === "occupied"
          ? translations.paymentPaid
          : translations.paymentPendingLabel,
      note: room.note ?? "",
    };
  }

  if (roomName === "room b") {
    return {
      bookedBy: "John Tan",
      guest: "Nimbus Labs",
      source: "Website",
      timeRange: "10:00 - 11:00",
      paymentStatus: translations.paymentPendingLabel,
      note: room.note ?? "",
    };
  }

  return {
    bookedBy: "Walk-in Lead",
    guest: "Pending Assignment",
    source: "Front Desk",
    timeRange: "Flexible",
    paymentStatus: translations.paymentPendingLabel,
    note: room.note ?? "",
  };
}

function HoverDetailCard({
  detail,
  translations,
  side = "right",
}: {
  detail: RoomHoverDetail | null;
  translations: FloorPlanTranslations;
  side?: "left" | "right";
}) {
  const positionClass =
    side === "left"
      ? "right-full top-1/2 mr-3 -translate-y-1/2"
      : "left-full top-1/2 ml-3 -translate-y-1/2";

  if (!detail) {
    return (
      <div
        className={[
          "hidden pointer-events-none absolute z-30 w-[220px] rounded-[18px] border border-emerald-200 bg-white/96 p-3 opacity-0 shadow-[0_18px_40px_rgba(15,23,42,0.12)] backdrop-blur-sm transition-all duration-200 group-hover:opacity-100 lg:block",
          positionClass,
        ].join(" ")}
      >
        <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-emerald-700">
          {translations.hoverAvailableTitle}
        </div>
        <div className="mt-1 text-[12px] leading-5 text-neutral-600">
          {translations.hoverAvailableSubtitle}
        </div>
      </div>
    );
  }

  return (
    <div
      className={[
        "hidden pointer-events-none absolute z-30 w-[220px] rounded-[18px] border border-neutral-200 bg-white/96 p-3 opacity-0 shadow-[0_18px_40px_rgba(15,23,42,0.12)] backdrop-blur-sm transition-all duration-200 group-hover:opacity-100 lg:block",
        positionClass,
      ].join(" ")}
    >
      <div className="space-y-2">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-neutral-400">
            {translations.hoverBookedBy}
          </div>
          <div className="mt-0.5 text-[13px] font-semibold text-neutral-900">
            {detail.bookedBy}
          </div>
        </div>

        <div className="grid grid-cols-[66px_1fr] gap-2 text-[12px] leading-5">
          <div className="text-neutral-500">{translations.hoverGuest}</div>
          <div className="font-medium text-neutral-800">{detail.guest}</div>

          <div className="text-neutral-500">{translations.hoverSource}</div>
          <div className="font-medium text-neutral-800">{detail.source}</div>

          <div className="text-neutral-500">{translations.hoverTime}</div>
          <div className="font-medium text-neutral-800">{detail.timeRange}</div>

          <div className="text-neutral-500">{translations.hoverPayment}</div>
          <div className="font-medium text-neutral-800">
            {detail.paymentStatus}
          </div>

          <div className="text-neutral-500">{translations.hoverNote}</div>
          <div className="font-medium text-neutral-800">{detail.note}</div>
        </div>
      </div>
    </div>
  );
}

function RoomOverlay({
  room,
  className,
  emphasizeNote = false,
  now,
  translations,
  hoverSide = "right",
}: {
  room: RoomItem;
  className?: string;
  emphasizeNote?: boolean;
  now: Date;
  translations: FloorPlanTranslations;
  hoverSide?: "left" | "right";
}) {
  const tone = getToneClasses(room.status);
  const animation = getRoomAnimationClasses(room);
  const displayNote = useMemo(
    () => buildTimeAwareNote(room, now, translations),
    [room, now, translations],
  );
  const progress = useMemo(() => getRoomProgress(room), [room]);
  const hoverDetail = useMemo(
    () => getRoomHoverDetail(room, translations),
    [room, translations],
  );
  const isReserved = room.status === "reserved";
  const normalizedDisplayNote = displayNote.toLowerCase();

  const isHot =
    (room.status === "reserved" &&
      (normalizedDisplayNote.includes("m") ||
        normalizedDisplayNote.includes("late"))) ||
    (room.status === "occupied" &&
      (normalizedDisplayNote.includes(
        translations.paymentPending.toLowerCase(),
      ) ||
        normalizedDisplayNote.includes(translations.extended.toLowerCase())));

  return (
    <div
      className={[
        "group absolute rounded-[20px] border p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_10px_22px_rgba(15,23,42,0.07)] transition-transform duration-200 hover:z-20 hover:scale-[1.02]",
        "animate-[roomStateBurst_0.6s_ease-out]",
        tone.shell,
        animation,
        className ?? "",
      ].join(" ")}
    >
      {isHot ? (
        <div
          className={[
            "pointer-events-none absolute inset-0 rounded-[20px] ring-2 animate-pulse",
            tone.ring,
          ].join(" ")}
        />
      ) : null}

      <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-1.5">
        <span
          className={["h-2.5 w-2.5 rounded-full animate-pulse", tone.beacon].join(
            " ",
          )}
        />
        <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-neutral-500">
          {translations.signal}
        </span>
      </div>

      <div className="relative z-[1]">
        <div className="flex items-center justify-between gap-2">
          <div className={["text-[14px] font-semibold", tone.title].join(" ")}>
            {room.name}
          </div>
        </div>

        <div
          className={["mt-1.5 text-[13px] font-semibold", tone.status].join(" ")}
        >
          {getRoomStatusLabel(room.status)}
        </div>

        <div className="mt-2 overflow-hidden rounded-full bg-white/80">
          <div
            className={[
              "h-1.5 rounded-full transition-all duration-700",
              tone.progress,
            ].join(" ")}
            style={{ width: `${progress}%` }}
          />
        </div>

        {isReserved ? (
          <div
            className={[
              "mt-2 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]",
              tone.chip,
            ].join(" ")}
          >
            {displayNote}
          </div>
        ) : displayNote ? (
          <div
            className={[
              "mt-1.5 text-[11px] leading-[1.2rem]",
              emphasizeNote ? "font-medium" : "font-normal",
              tone.note,
            ].join(" ")}
          >
            {displayNote}
          </div>
        ) : null}
      </div>

      <HoverDetailCard
        detail={hoverDetail}
        translations={translations}
        side={hoverSide}
      />
    </div>
  );
}

export function RoomControlFloorPlan({
  rooms,
}: RoomControlFloorPlanProps) {
  const { t } = useI18n();
  const { roomA, roomB, roomC } = normalizeRoomMap(rooms);
  const [now, setNow] = useState(() => new Date());

  const translations = useMemo<FloorPlanTranslations>(
    () => ({
      availableAction: t("roomControl.floorPlan.availableAction"),
      inUseSuffix: t("roomControl.floorPlan.inUseSuffix"),
      toArrivalSuffix: t("roomControl.floorPlan.toArrivalSuffix"),
      lateByPrefix: t("roomControl.floorPlan.lateByPrefix"),
      paymentPending: t("roomControl.floorPlan.paymentPending"),
      extended: t("roomControl.floorPlan.extended"),
      signal: t("roomControl.floorPlan.signal"),
      empty: t("roomControl.floorPlan.empty"),
      hoverBookedBy: t("roomControl.floorPlan.hoverBookedBy"),
      hoverGuest: t("roomControl.floorPlan.hoverGuest"),
      hoverSource: t("roomControl.floorPlan.hoverSource"),
      hoverTime: t("roomControl.floorPlan.hoverTime"),
      hoverPayment: t("roomControl.floorPlan.hoverPayment"),
      hoverNote: t("roomControl.floorPlan.hoverNote"),
      hoverAvailableTitle: t("roomControl.floorPlan.hoverAvailableTitle"),
      hoverAvailableSubtitle: t("roomControl.floorPlan.hoverAvailableSubtitle"),
      paymentPaid: t("roomControl.floorPlan.paymentPaid"),
      paymentPendingLabel: t("roomControl.floorPlan.paymentPendingLabel"),
    }),
    [t],
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 10_000);

    return () => window.clearInterval(interval);
  }, []);

  if (!roomA && !roomB && !roomC) {
    return (
      <div className="rounded-[20px] border border-neutral-200 bg-white p-4 text-sm text-neutral-500">
        {translations.empty}
      </div>
    );
  }

  return (
    <>
      <style jsx>{`
        @keyframes roomAttentionPulse {
          0%,
          100% {
            transform: scale(1);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.8),
              0 10px 22px rgba(15, 23, 42, 0.07),
              0 0 0 0 rgba(244, 63, 94, 0.12);
          }
          50% {
            transform: scale(1.012);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.8),
              0 14px 28px rgba(15, 23, 42, 0.08),
              0 0 0 10px rgba(244, 63, 94, 0.05);
          }
        }

        @keyframes roomReservedGlow {
          0%,
          100% {
            transform: scale(1);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.8),
              0 10px 22px rgba(15, 23, 42, 0.07),
              0 0 0 0 rgba(245, 158, 11, 0.12);
          }
          50% {
            transform: scale(1.01);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.8),
              0 14px 28px rgba(15, 23, 42, 0.08),
              0 0 0 10px rgba(245, 158, 11, 0.05);
          }
        }

        @keyframes roomAvailableGlow {
          0%,
          100% {
            transform: scale(1);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.8),
              0 10px 22px rgba(15, 23, 42, 0.07),
              0 0 0 0 rgba(16, 185, 129, 0.14);
          }
          50% {
            transform: scale(1.015);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.8),
              0 14px 28px rgba(15, 23, 42, 0.08),
              0 0 0 10px rgba(16, 185, 129, 0.06);
          }
        }

        @keyframes roomUrgentShake {
          0%,
          100% {
            transform: translateX(0);
          }
          25% {
            transform: translateX(-1px);
          }
          75% {
            transform: translateX(1px);
          }
        }

        @keyframes roomStateBurst {
          0% {
            transform: scale(0.965);
            opacity: 0.72;
          }
          60% {
            transform: scale(1.03);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes floorScan {
          0% {
            transform: translateX(-120%);
            opacity: 0;
          }
          20% {
            opacity: 0.45;
          }
          80% {
            opacity: 0.45;
          }
          100% {
            transform: translateX(120%);
            opacity: 0;
          }
        }

        @keyframes ambientPulse {
          0%,
          100% {
            opacity: 0.55;
          }
          50% {
            opacity: 0.9;
          }
        }
      `}</style>

      <div className="rounded-[20px] border border-neutral-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.92)]">
        <div className="relative overflow-hidden rounded-[20px] border border-neutral-200 bg-[linear-gradient(180deg,#f8fbff_0%,#f3f7fb_100%)] p-2.5">
          <div className="pointer-events-none absolute inset-x-0 top-[18%] h-[52px] bg-[linear-gradient(90deg,transparent,rgba(56,189,248,0.12),transparent)] animate-[floorScan_6.5s_ease-in-out_infinite]" />
          <div className="pointer-events-none absolute left-[8%] top-[14%] h-[140px] w-[140px] rounded-full bg-sky-100/40 blur-3xl animate-[ambientPulse_5.6s_ease-in-out_infinite]" />
          <div className="pointer-events-none absolute right-[10%] bottom-[10%] h-[120px] w-[120px] rounded-full bg-emerald-100/30 blur-3xl animate-[ambientPulse_6.8s_ease-in-out_infinite]" />

          <div className="relative h-[318px] w-full rounded-[18px] border border-slate-200 bg-[linear-gradient(180deg,#f9fbfd_0%,#f2f5f9_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <div className="absolute left-[34%] top-[12%] w-[33%] rounded-[16px] border border-slate-300/90 bg-white/95 p-2.5 shadow-[0_6px_16px_rgba(15,23,42,0.05)]">
              <div className="grid grid-rows-[40px_1fr] gap-2">
                <div className="grid grid-cols-[1fr_1fr_54px] gap-2">
                  <MeetingTable className="h-[40px]" />
                  <MeetingTable className="h-[40px]" />
                  <UtilityGrid />
                </div>

                <div className="grid grid-cols-[1.02fr_0.9fr] gap-2">
                  <div className="grid grid-rows-[18px_1fr_22px] gap-1.5 rounded-[14px] border border-slate-300 bg-slate-50/80 p-1.5">
                    <div className="rounded-full bg-white" />

                    <div className="grid grid-cols-[1.06fr_0.94fr] gap-2">
                      <MeetingTable className="h-[64px]" />
                      <MeetingTable className="h-[50px] self-center" />
                    </div>

                    <div className="grid grid-cols-[34px_1fr_42px] gap-1.5">
                      <div className="rounded-md border border-slate-300 bg-white" />
                      <div className="rounded-md border border-slate-300 bg-white" />
                      <div className="rounded-md border border-slate-300 bg-white" />
                    </div>
                  </div>

                  <div className="grid grid-rows-[34px_1fr_24px] gap-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="rounded-md border border-slate-300 bg-white" />
                      <div className="rounded-md border border-slate-300 bg-white" />
                    </div>

                    <div className="rounded-[14px] border border-slate-300 bg-slate-50/80 p-1.5">
                      <div className="flex h-full items-center justify-center rounded-[10px] border border-slate-300 bg-white">
                        <MeetingTable className="h-[40px] w-[50px]" />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <div className="h-4.5 w-4.5 rounded-full border border-emerald-200 bg-emerald-50 animate-pulse" />
                      <div className="h-4.5 w-4.5 rounded-full border border-slate-300 bg-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute left-[34%] top-[74%] h-[10%] w-[26%] rounded-[14px] border border-slate-300 bg-white shadow-[0_3px_8px_rgba(15,23,42,0.04)]" />

            {roomA ? (
              <RoomOverlay
                key={`${roomA.id}-${roomA.status}`}
                room={roomA}
                now={now}
                className="left-[3%] top-[10%] h-[38%] w-[28%]"
                translations={translations}
              />
            ) : null}

            {roomB ? (
              <RoomOverlay
                key={`${roomB.id}-${roomB.status}`}
                room={roomB}
                now={now}
                className="left-[3%] top-[58%] h-[36%] w-[28%]"
                emphasizeNote
                translations={translations}
              />
            ) : null}

            {roomC ? (
              <RoomOverlay
                key={`${roomC.id}-${roomC.status}`}
                room={roomC}
                now={now}
                className="right-[3%] bottom-[7%] h-[36%] w-[24%]"
                translations={translations}
                hoverSide="left"
              />
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}