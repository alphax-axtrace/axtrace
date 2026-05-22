/* ======================================================================
   src/app/api/workforce/availability/request/route.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-21
    - ADD: availability token generation with signed payload
    - ADD: availability link construction (/a/{token}?lang=)
    - ADD: multi-language availability message builder
    - ADD: CRU send_availability trigger via runAxCruAction
    - ADD: backend_send and cru_response in response for traceability
    - KEEP: phone/url/message response fields for backward compatibility
    - RESULT: API now supports backend WhatsApp send while preserving frontend fallback data
   ====================================================================== */

import { createHmac, randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { runAxCruAction } from "@/lib/axCru/runAxCruAction";

export const runtime = "nodejs";

const DEFAULT_AVAILABILITY_LINK_TTL_DAYS = 7;

function resolveAvailabilityLinkTtlSeconds(): number {
  const raw =
    process.env
      .AX_WORKFORCE_AVAILABILITY_LINK_TTL_DAYS;

  const days = Number(raw);

  const safeDays =
    Number.isFinite(days) &&
    days > 0 &&
    days <= 30
      ? days
      : DEFAULT_AVAILABILITY_LINK_TTL_DAYS;

  return safeDays * 24 * 60 * 60;
}

type AvailabilityRequestBody = {
  mode?: "copy_link" | "send_whatsapp";
  worker_id: string;
  worker_name?: string;
  phone?: string;
  preferred_language?: string;
  employment_type?: string;
  tenant?: string;
};

type TokenPayload = {
  tenant: string;
  worker_id: string;
  worker_name?: string;
  employment_type?: string;
  week_start: string;
  exp: number;
  nonce: string;
  lang: string;
};

function getNextMonday(): string {
  const date = new Date();

  date.setHours(0, 0, 0, 0);

  const day = date.getDay();
  const daysUntilNextMonday = day === 0 ? 1 : 8 - day;

  date.setDate(date.getDate() + daysUntilNextMonday);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const dateOfMonth = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${dateOfMonth}`;
}

function normalizeLanguage(value?: string): string {
  const language =
    value?.trim().toLowerCase();

  if (!language) {
    return "en";
  }

  if (language === "zh") {
    return "zh-CN";
  }

  if (language === "ms") {
    return "ms-MY";
  }

  if (language === "th") {
    return "th-TH";
  }

  return value!.trim();
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function signToken(payload: TokenPayload): string {
  const secret =
    process.env.AX_WORKFORCE_AVAILABILITY_TOKEN_SECRET;

  if (!secret) {
    throw new Error(
      "Missing AX_WORKFORCE_AVAILABILITY_TOKEN_SECRET",
    );
  }

  const encodedPayload = base64UrlEncode(
    JSON.stringify(payload),
  );

  const signature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

  return `${encodedPayload}.${signature}`;
}

function getOrigin(request: NextRequest): string {
  const forwardedProto =
    request.headers.get("x-forwarded-proto");

  const forwardedHost =
    request.headers.get("x-forwarded-host");

  const host =
    forwardedHost ||
    request.headers.get("host");

  if (!host) {
    throw new Error("Missing request host");
  }

  const proto =
    forwardedProto ||
    (host.includes("localhost")
      ? "http"
      : "https");

  return `${proto}://${host}`;
}

function buildMessage(params: {
  workerName?: string;
  language: string;
  url: string;
}): string {
  const name = params.workerName?.trim();
  const language = params.language.toLowerCase();

  if (language.startsWith("zh")) {
    return `${name ? `${name}，` : ""}你好\n\n请更新你下周的可上班时间：\n${params.url}`;
  }

  if (language.startsWith("ms")) {
    return `Hi${name ? ` ${name}` : ""}\n\nSila kemas kini ketersediaan anda untuk minggu depan:\n${params.url}`;
  }

  if (language.startsWith("th")) {
    return `สวัสดี${name ? ` ${name}` : ""}\n\nกรุณาอัปเดตเวลาที่คุณพร้อมทำงานสำหรับสัปดาห์หน้า:\n${params.url}`;
  }

  return `Hi${name ? ` ${name}` : ""}\n\nPlease update your availability for next week:\n${params.url}`;
}

export async function POST(request: NextRequest) {
  try {
    console.log(
      "[availability env check before sign]",
      Boolean(
        process.env.AX_WORKFORCE_AVAILABILITY_TOKEN_SECRET,
      ),
    );

    const body =
      (await request.json()) as AvailabilityRequestBody;

    if (!body.worker_id?.trim()) {
      return NextResponse.json(
        {
          error: "worker_id is required",
        },
        {
          status: 400,
        },
      );
    }

    if (!body.phone?.trim()) {
      return NextResponse.json(
        {
          error: "worker phone is required",
        },
        {
          status: 400,
        },
      );
    }

    const tenant =
      body.tenant?.trim() ||
      request.nextUrl.searchParams.get("tenant") ||
      "infinix";

    const language = normalizeLanguage(
      body.preferred_language,
    );

    const weekStart = getNextMonday();

    const payload: TokenPayload = {
      tenant,
      worker_id: body.worker_id.trim(),
      worker_name: body.worker_name?.trim() || undefined,
      employment_type: body.employment_type?.trim() || undefined,
      week_start: weekStart,
      exp:
        Math.floor(Date.now() / 1000) +
        resolveAvailabilityLinkTtlSeconds(),
      nonce: randomBytes(12).toString("hex"),
      lang: language,
    };

    const token = signToken(payload);

    const origin = getOrigin(request);

    const availabilityUrl =
      `${origin}/a/${token}?lang=${encodeURIComponent(language)}`;

    const message = buildMessage({
      workerName: body.worker_name,
      language,
      url: availabilityUrl,
    });

    const mode =
      body.mode || "send_whatsapp";

    if (mode === "copy_link") {
      return NextResponse.json(
        {
          ok: true,
          backend_send: false,
          phone: body.phone,
          worker_id: body.worker_id.trim(),
          tenant,
          week_start: weekStart,
          lang: language,
          url: availabilityUrl,
          message,
        },
        {
          status: 200,
        },
      );
    }

    const sendResult = await runAxCruAction({
      tenant,
      actor: "scheduler-workforce-availability-request",
      body: {
        agent: "scheduler",
        entity: "workforce_availability",
        action: "send_availability",
        payload: {
          input: {
            workers: [
              {
                worker_id: body.worker_id.trim(),
                worker_name: body.worker_name?.trim() || "Worker",
                phone: body.phone.trim(),
                availability_link: availabilityUrl,
              },
            ],
          },
        },
      },
    });

    return NextResponse.json(
      {
        ok: Boolean(sendResult.ok),
        phone: body.phone,
        worker_id: body.worker_id.trim(),
        tenant,
        week_start: weekStart,
        lang: language,
        url: availabilityUrl,
        message,

        // ADDITIVE: backend WhatsApp send result
        backend_send: true,
        cru_response: sendResult,
      },
      {
        status: sendResult.ok ? 200 : 502,
      },
    );
  } catch (error) {
    console.error(
      "[workforce availability request]",
      error,
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create availability request",
      },
      {
        status: 500,
      },
    );
  }
}