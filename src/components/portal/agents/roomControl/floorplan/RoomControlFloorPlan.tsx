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
   ====================================================================== */

"use client";

import { useEffect, useMemo, useState } from "react";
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
};

function getToneClasses(status: RoomStatus): ToneClasses {
  switch (status) {
    case "occupied":
      return {
        shell:
          "border-rose-200 bg-[linear-gradient(180deg,rgba(244,63,94,0.26),rgba(244,63,94,0.10))]",
        title: "text-rose-700",
        status: "text-rose-700",
        note: "text-rose-600/90",
      };
    case "reserved":
      return {
        shell:
          "border-amber-200 bg-[linear-gradient(180deg,rgba(245,158,11,0.26),rgba(245,158,11,0.10))]",
        title: "text-amber-700",
        status: "text-amber-700",
        note: "text-amber-700",
      };
    case "available":
      return {
        shell:
          "border-emerald-200 bg-[linear-gradient(180deg,rgba(16,185,129,0.26),rgba(16,185,129,0.10))]",
        title: "text-emerald-700",
        status: "text-emerald-700",
        note: "text-emerald-600/90",
      };
    default:
      return {
        shell: "border-neutral-200 bg-white",
        title: "text-neutral-700",
        status: "text-neutral-700",
        note: "text-neutral-500",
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
        "relative rounded-lg border border-slate-400/90 bg-white shadow-[0_1px_6px_rgba(15,23,42,0.06)]",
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
    <div className="grid h-full grid-cols-2 gap-1 rounded-lg border border-slate-400/90 bg-slate-100 p-1">
      <div className="rounded-md border border-slate-300 bg-white" />
      <div className="rounded-md border border-slate-300 bg-white" />
      <div className="rounded-md border border-slate-300 bg-white" />
      <div className="rounded-md border border-slate-300 bg-white" />
    </div>
  );
}

function getRoomAnimationClasses(room: RoomItem): string {
  const note = room.note?.toLowerCase() ?? "";

  if (room.status === "occupied") {
    return "animate-[roomAttentionPulse_3.2s_ease-in-out_infinite]";
  }

  if (room.status === "reserved" && note.includes("arriving")) {
    return "animate-[roomReservedGlow_2.8s_ease-in-out_infinite]";
  }

  if (room.status === "available") {
    return "animate-[roomAvailableGlow_3.5s_ease-in-out_infinite]";
  }

  return "";
}

function formatElapsed(startTime: Date, now: Date): string {
  const diffMs = Math.max(now.getTime() - startTime.getTime(), 0);
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}m in use`;
  }

  return `${hours}h ${minutes}m in use`;
}

function formatCountdown(targetTime: Date, now: Date): string {
  const diffMs = Math.max(targetTime.getTime() - now.getTime(), 0);
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes} mins to arrival`;
  }

  return `${hours}h ${minutes}m to arrival`;
}

function buildTimeAwareNote(room: RoomItem, now: Date): string {
  if (room.status === "occupied") {
    const start = new Date(now);
    start.setHours(8, 32, 0, 0);
    return formatElapsed(start, now);
  }

  if (room.status === "reserved") {
    const arrival = new Date(now);
    arrival.setMinutes(arrival.getMinutes() + 10);
    return formatCountdown(arrival, now);
  }

  if (room.status === "available") {
    return "Tap to assign / book";
  }

  return room.note ?? "";
}

function RoomOverlay({
  room,
  className,
  emphasizeNote = false,
  now,
}: {
  room: RoomItem;
  className?: string;
  emphasizeNote?: boolean;
  now: Date;
}) {
  const tone = getToneClasses(room.status);
  const animation = getRoomAnimationClasses(room);
  const displayNote = useMemo(() => buildTimeAwareNote(room, now), [room, now]);
  const isAvailable = room.status === "available";
  const isReserved = room.status === "reserved";

  return (
    <div
      className={[
        "absolute rounded-[18px] border p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.58),0_6px_14px_rgba(15,23,42,0.04)] transition-transform duration-200 hover:scale-[1.02]",
        tone.shell,
        animation,
        className ?? "",
      ].join(" ")}
    >
      {isAvailable ? (
        <div className="absolute right-2 top-2 flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-semibold text-emerald-600">
            LIVE
          </span>
        </div>
      ) : null}

      <div className={["text-[14px] font-semibold", tone.title].join(" ")}>
        {room.name}
      </div>

      <div className={["mt-1.5 text-[13px] font-semibold", tone.status].join(" ")}>
        {getRoomStatusLabel(room.status)}
      </div>

      {isReserved ? (
        <div className="mt-2 inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-amber-700">
          {displayNote}
        </div>
      ) : displayNote ? (
        <div
          className={[
            "mt-1.5 text-[11px] leading-[1.2rem]",
            emphasizeNote || isAvailable ? "font-medium" : "font-normal",
            tone.note,
          ].join(" ")}
        >
          {displayNote}
        </div>
      ) : null}
    </div>
  );
}

export function RoomControlFloorPlan({
  rooms,
}: RoomControlFloorPlanProps) {
  const { roomA, roomB, roomC } = normalizeRoomMap(rooms);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 30_000);

    return () => window.clearInterval(interval);
  }, []);

  if (!roomA && !roomB && !roomC) {
    return (
      <div className="rounded-[20px] border border-neutral-200 bg-white p-4 text-sm text-neutral-500">
        No room layout available.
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
              inset 0 1px 0 rgba(255, 255, 255, 0.58),
              0 6px 14px rgba(15, 23, 42, 0.04),
              0 0 0 0 rgba(244, 63, 94, 0.16);
          }
          50% {
            transform: scale(1.01);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.58),
              0 8px 18px rgba(15, 23, 42, 0.05),
              0 0 0 8px rgba(244, 63, 94, 0.04);
          }
        }

        @keyframes roomReservedGlow {
          0%,
          100% {
            transform: scale(1);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.58),
              0 6px 14px rgba(15, 23, 42, 0.04),
              0 0 0 0 rgba(245, 158, 11, 0.14);
          }
          50% {
            transform: scale(1.008);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.58),
              0 8px 18px rgba(15, 23, 42, 0.05),
              0 0 0 10px rgba(245, 158, 11, 0.04);
          }
        }

        @keyframes roomAvailableGlow {
          0%,
          100% {
            transform: scale(1);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.58),
              0 6px 14px rgba(15, 23, 42, 0.04),
              0 0 0 0 rgba(16, 185, 129, 0.18);
          }
          50% {
            transform: scale(1.015);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.58),
              0 10px 22px rgba(15, 23, 42, 0.06),
              0 0 0 10px rgba(16, 185, 129, 0.05);
          }
        }
      `}</style>

      <div className="rounded-[20px] border border-neutral-200 bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.92)]">
        <div className="relative overflow-hidden rounded-[20px] border border-neutral-200 bg-slate-50/65 p-2.5">
          <div className="relative h-[318px] w-full rounded-[18px] border border-neutral-200 bg-[linear-gradient(180deg,#f9fbfd_0%,#f2f5f9_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <div className="absolute left-[34%] top-[12%] w-[33%] rounded-[16px] border border-slate-400/90 bg-white p-2.5 shadow-[0_5px_12px_rgba(15,23,42,0.05)]">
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
                      <div className="h-4.5 w-4.5 rounded-full border border-emerald-200 bg-emerald-50" />
                      <div className="h-4.5 w-4.5 rounded-full border border-slate-300 bg-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute left-[34%] top-[74%] h-[10%] w-[26%] rounded-[14px] border border-slate-300 bg-white shadow-[0_3px_8px_rgba(15,23,42,0.04)]" />

            {roomA ? (
              <RoomOverlay
                room={roomA}
                now={now}
                className="left-[3%] top-[10%] h-[38%] w-[28%]"
              />
            ) : null}

            {roomB ? (
              <RoomOverlay
                room={roomB}
                now={now}
                className="left-[3%] top-[58%] h-[27%] w-[28%]"
                emphasizeNote
              />
            ) : null}

            {roomC ? (
              <RoomOverlay
                room={roomC}
                now={now}
                className="right-[3%] bottom-[7%] h-[26%] w-[24%]"
              />
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}