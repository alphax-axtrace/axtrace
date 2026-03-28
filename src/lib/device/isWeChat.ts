/* ======================================================================
   src/lib/device/isWeChat.ts

   PURPOSE
   ----------------------------------------------------------------------
   Detect whether the current browser is WeChat.

   DESIGN
   ----------------------------------------------------------------------
   - SSR safe
   - additive-only
   ====================================================================== */

export function isWeChatBrowser(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }

  const userAgent = navigator.userAgent || "";
  return /MicroMessenger/i.test(userAgent);
}