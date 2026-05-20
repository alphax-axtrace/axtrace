import { NextRequest, NextResponse } from "next/server";

import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

type AvailabilityMode =
  | "ALL_DAY"
  | "AFTER"
  | "BEFORE"
  | "BETWEEN"
  | "OFF"
  | "UNAVAILABLE"
  | "NEED_HELP"
  | "LEAVE"
  | "HALF_DAY_AM"
  | "HALF_DAY_PM"
  | "NO_PAY_LEAVE"
  | "HALF_DAY_NO_PAY_AM"
  | "HALF_DAY_NO_PAY_PM"
  | "OFF_IN_LIEU"
  | "PUBLIC_HOLIDAY_OFF";

type AvailabilityEntry = {
  date: string;
  availability_mode: AvailabilityMode;
  start_time?: string;
  end_time?: string;
  note?: string;
};

type SaveBody = {
  token?: string;
  availability_mode?: "part_time" | "full_time";
  entries?: AvailabilityEntry[];
};

type CruResult = {
  ok?: boolean;
  saved?: boolean;
  status?: number;
  error?: unknown;
  [key: string]: unknown;
};

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SaveBody;

const token = body.token?.trim();

const entries = Array.isArray(body.entries)
  ? body.entries
  : [];

function getWeekDatesFromEntries(
  inputEntries: AvailabilityEntry[],
) {
  const firstDate = inputEntries[0]?.date;

  if (!firstDate) {
    return [];
  }

  const start = new Date(`${firstDate}T00:00:00`);

  if (Number.isNaN(start.getTime())) {
    return inputEntries.map(
      (entry) => entry.date,
    );
  }

  const day = start.getDay();

  const diffToMonday =
    day === 0 ? -6 : 1 - day;

  const monday = new Date(start);

  monday.setDate(
    start.getDate() + diffToMonday,
  );

  return Array.from({ length: 7 }).map(
    (_, index) => {
      const current = new Date(monday);

      current.setDate(
        monday.getDate() + index,
      );

      const year = current.getFullYear();

      const month = String(
        current.getMonth() + 1,
      ).padStart(2, "0");

      const date = String(
        current.getDate(),
      ).padStart(2, "0");

      return `${year}-${month}-${date}`;
    },
  );
}

const existingByDate = new Map(
  entries.map((entry) => [
    entry.date,
    entry,
  ]),
);

const isFullTime =
  body.availability_mode === "full_time" ||
  entries.some((entry) =>
  [
    "LEAVE",
    "HALF_DAY_AM",
    "HALF_DAY_PM",
    "NO_PAY_LEAVE",
    "HALF_DAY_NO_PAY_AM",
    "HALF_DAY_NO_PAY_PM",
    "OFF_IN_LIEU",
    "PUBLIC_HOLIDAY_OFF",
  ].includes(entry.availability_mode),
);

if (entries.length === 0) {
  return NextResponse.json(
    {
      ok: false,
      saved: false,
      error: "entries must not be empty",
    },
    { status: 400 },
  );
}

const normalizedEntries = getWeekDatesFromEntries(entries).map((date) => {
  const existing = existingByDate.get(date);

  if (existing) {
    return existing;
  }

  return {
    date,
    availability_mode: isFullTime ? "ALL_DAY" : "UNAVAILABLE",
    note: "",
  };
});

    if (!token) {
      return NextResponse.json(
        {
          ok: false,
          saved: false,
          error: "token is required",
        },
        { status: 400 },
      );
    }

    const cruBody = {
      agent: "scheduler",
      entity: "workforce_availability",
      action: "upsert",
      payload: {
        input: {
          token,
          entries: normalizedEntries,
        },
      },
    };

    const result = (await runAxCruAction({
      tenant: "infinix",
      actor: "worker_magic_link",
      body: cruBody,
    })) as CruResult;

    console.log("[availability/save] after cru", result);

    return NextResponse.json(result, {
      status: result.ok ? 200 : result.status ?? 500,
    });
  } catch (error) {
    console.error("[availability/save] error", error);

    return NextResponse.json(
      {
        ok: false,
        saved: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to save availability",
      },
      { status: 500 },
    );
  }
}