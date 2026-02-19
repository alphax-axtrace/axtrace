type Tone = "neutral" | "success" | "warning" | "danger";

export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: Tone;
}) {
  const toneMap: Record<Tone, string> = {
    neutral:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:border-zinc-800",

    // ✅ FIXED SUCCESS (balanced for both themes)
    success:
      "bg-emerald-50 text-emerald-700 border-emerald-200 " +
      "dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",

    warning:
      "bg-amber-50 text-amber-700 border-amber-200 " +
      "dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",

    danger:
      "bg-rose-50 text-rose-700 border-rose-200 " +
      "dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 text-[11px] font-semibold border rounded-md ${toneMap[tone]}`}
    >
      {children}
    </span>
  );
}
