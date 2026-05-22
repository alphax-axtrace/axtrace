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

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as SaveBody;

    const token = body.token?.trim();

    const entries = Array.isArray(body.entries)
      ? body.entries
      : [];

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

    const normalizedEntries =
      getWeekDatesFromEntries(entries).map(
        (date) => {
          const existing =
            existingByDate.get(date);

          if (existing) {
            return existing;
          }

          return {
            date,
            availability_mode: isFullTime
              ? "ALL_DAY"
              : "UNAVAILABLE",
            note: "",
          } satisfies AvailabilityEntry;
        },
      );

    const availabilityResult =
      (await runAxCruAction({
        tenant: "infinix",
        actor: "worker_magic_link",
        body: {
          agent: "scheduler",
          entity: "workforce_availability",
          action: "upsert",
          payload: {
            input: {
              token,
              entries: normalizedEntries,
            },
          },
        },
      })) as CruResult;

    console.log(
      "[availability/save] after availability cru",
      availabilityResult,
    );

    if (!availabilityResult.ok) {
      return NextResponse.json(
        availabilityResult,
        {
          status:
            availabilityResult.status ??
            500,
        },
      );
    }

    let autoScheduleResult: CruResult = {
      ok: false,
      error:
        "FT auto schedule not triggered",
    };

    try {
      autoScheduleResult =
        (await runAxCruAction({
          tenant: "infinix",
          actor: "worker_magic_link",
          body: {
            agent: "scheduler",
            entity:
              "ft_fixed_outlet_schedule",
            action:
              "generate_from_availability",
            payload: {
              input: {
                token,
                entries: normalizedEntries,
              },
            },
          },
        })) as CruResult;
    } catch (autoError) {
      console.error(
        "[availability/save] ft auto schedule failed",
        autoError,
      );

      autoScheduleResult = {
        ok: false,
        error:
          autoError instanceof Error
            ? autoError.message
            : "FT auto schedule generation failed",
      };
    }

    console.log(
      "[availability/save] after ft auto schedule cru",
      autoScheduleResult,
    );

    return NextResponse.json(
      {
        ...availabilityResult,
        ok: true,
        saved: true,
        ft_auto_schedule:
          autoScheduleResult,
        ft_auto_schedule_warning:
          autoScheduleResult.ok
            ? undefined
            : "Availability saved, but FT auto schedule generation failed.",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(
      "[availability/save] error",
      error,
    );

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