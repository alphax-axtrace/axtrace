"use client";

import { useI18n } from "@/i18n/LanguageProvider";

type Props = {
  expanded: boolean;
  onToggle: () => void;
};

export default function AxCollapseAllToggle({
  expanded,
  onToggle,
}: Props) {
  const { t } = useI18n();

  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
    >
      <span>
        {expanded ? "⌃" : "⌄"}
      </span>

      <span>
        {expanded
          ? t("common.collapseAll")
          : t("common.expandAll")}
      </span>
    </button>
  );
}