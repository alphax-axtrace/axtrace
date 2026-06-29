"use client";

import { useEffect, useState } from "react";

import { Check, Copy } from "lucide-react";

import { useI18n } from "@/i18n/LanguageProvider";

type AxCopyButtonSize = "xs" | "sm" | "md";

type Props = {
  text: string;
  size?: AxCopyButtonSize;
  className?: string;
};

const SIZE_CLASS: Record<AxCopyButtonSize, string> = {
  xs: "h-5 w-5",
  sm: "h-6 w-6",
  md: "h-8 w-8",
};

const ICON_SIZE: Record<AxCopyButtonSize, number> = {
  xs: 12,
  sm: 14,
  md: 16,
};

export default function AxCopyButton({ text, size = "sm", className }: Props) {
  const { t } = useI18n();

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCopied(false);
    }, 2000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [copied]);

  async function handleCopy(): Promise<void> {
    if (!text.trim()) {
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch (error) {
      console.error("[AxCopyButton] copy failed", error);
    }
  }

  return (
    <button
      type="button"
      onClick={() => {
        void handleCopy();
      }}
      aria-label={copied ? t("common.copied") : t("common.copy")}
      title={copied ? t("common.copied") : t("common.copy")}
      className={[
        "inline-flex items-center justify-center rounded-md",
        "text-slate-400 transition-all duration-200",
        "hover:bg-slate-100 hover:text-slate-700",
        "focus:outline-none focus:ring-2 focus:ring-blue-500",
        copied ? "text-emerald-600" : "",
        SIZE_CLASS[size],
        className ?? "",
      ].join(" ")}
    >
      {copied ? (
        <Check
          size={ICON_SIZE[size]}
          className="animate-in zoom-in duration-200"
        />
      ) : (
        <Copy size={ICON_SIZE[size]} />
      )}
    </button>
  );
}
