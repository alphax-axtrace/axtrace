/* ======================================================================
   src/app/api/messaging/dispatch/send/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Thin Next.js route for messaging dispatch send/preview.

   DESIGN
   ----------------------------------------------------------------------
   Gateway-first:
   - route stays thin
   - no direct DynamoDB access
   - no AWS SDK usage
   - all messaging dispatch proxy logic lives in lib

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-06
   - REFACTOR: align messaging dispatch route to scheduler master thin-route pattern
   - MOVE: proxy and validation logic into lib/messaging/sendMessagingDispatch
   - KEEP: gateway-first design
   - KEEP: no logic in route besides request-to-lib and error response

   2026-04-07
   - HARDEN: preserve upstream status/body when available
   - HARDEN: return safer structured error payload for unexpected exceptions
   - IMPROVE: keep thin-route pattern while improving observability
   ====================================================================== */

export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { sendMessagingDispatch } from "@/lib/messaging/sendMessagingDispatch";

export async function POST(req: Request) {
  try {
    const result = await sendMessagingDispatch(req);

    return NextResponse.json(result.body, {
      status: result.status,
    });
  } catch (e: unknown) {
    const reason =
      e instanceof Error ? e.message : "Failed to dispatch messaging request";

    return NextResponse.json(
      {
        ok: false,
        reason,
        error: reason,
      },
      { status: 500 }
    );
  }
}