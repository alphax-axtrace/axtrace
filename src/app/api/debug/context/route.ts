import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/auth/authorizeRequest";

export async function GET(req: Request) {
  try {
    const decision = await authorizeRequest(req);

    return NextResponse.json({
      ok: true,
      currentEmail: decision.context.sessionUser?.email ?? null,
      currentUserId: decision.context.sessionUser?.userId ?? null,
      authorization: {
        ok: decision.ok,
        reason: decision.reason,
        resolvedTenantId: decision.resolvedTenantId,
        role: decision.role,
      },
      context: {
        host: decision.context.host,
        env: decision.context.env,
        hostTenantId: decision.context.hostTenantId,
        uiTenantHint: decision.context.uiTenantHint,
        resolvedTenantId: decision.context.resolvedTenantId,
        sharedPortal: decision.context.sharedPortal,
        requireLogin: decision.context.requireLogin,
        authProvider: decision.context.authProvider,
        sessionUser: decision.context.sessionUser,
      },
      userProfile: decision.userProfile,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      },
      { status: 500 }
    );
  }
}