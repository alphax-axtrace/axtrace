"use client";

export default function SettingsPlaceholderPanel({
  t,
  title,
}: {
  t: (key: string) => string;
  title: string;
}) {
  return (
    <div className="ax-muted">
      <div className="ax-card p-4">
        <div className="text-sm font-semibold text-[var(--ax-text)]">
          {title}
        </div>
        <div className="mt-1 text-sm">{t("settings.sectionComingSoon")}</div>
      </div>
    </div>
  );
}