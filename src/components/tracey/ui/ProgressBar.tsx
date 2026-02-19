type Tone = "neutral" | "success" | "warning" | "danger";

export function ProgressBar({
  value,
  tone = "neutral",
}: {
  value: number;
  tone?: Tone;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));

  const gradientMap: Record<Tone, string> = {
    neutral: "linear-gradient(90deg, #64748b, #94a3b8)",
    success: "linear-gradient(90deg, #059669, #34d399)",
    warning: "linear-gradient(90deg, #d97706, #fbbf24)",
    danger: "linear-gradient(90deg, #dc2626, #f87171)",
  };

  return (
    <div className="w-full">
      <div
        className="
          relative
          h-4
          rounded-full
          bg-zinc-100
          dark:bg-white/5
          border border-zinc-200 dark:border-white/10
          overflow-hidden
        "
      >
        <div
          className="h-full transition-all duration-700 ease-out rounded-full"
          style={{
            width: `${pct}%`,
            background: gradientMap[tone],
          }}
        />
      </div>
    </div>
  );
}
