"use client";

import Image from "next/image";
import { useSyncExternalStore } from "react";

type Props = {
  title: string;
};

// Subscribe to data-theme changes safely (React 19 compliant)
function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function getSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

export default function WelcomeHeader({ title }: Props) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, () => "dark");

  const src =
    mode === "dark"
      ? "/axtrace-logo-black.svg"
      : "/axtrace-logo-white.svg";

  return (
    <div className="mb-2 flex items-center gap-2">
      <Image
        src={src}
        alt="AxTrace Logo"
        width={28}
        height={28}
        priority
      />
      <div
        className="text-base font-semibold"
        style={{ color: "var(--ax-text)" }}
      >
        {title}
      </div>
    </div>
  );
}
