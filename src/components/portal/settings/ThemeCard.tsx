"use client";

export default function ThemeCard({
  title,
  selected,
  onClick,
  mode,
}: {
  title: string;
  selected: boolean;
  onClick: () => void;
  mode: "light" | "dark" | "system";
}) {
  return (
    <button
      onClick={onClick}
      type="button"
      className="group w-full text-left"
      aria-pressed={selected}
    >
      <div
        className={[
          "relative h-[96px] w-full overflow-hidden rounded-2xl border transition",
          selected
            ? "border-[var(--ax-accent)] ring-2 ring-[var(--ax-accent)]"
            : "border-[var(--ax-border-active)] group-hover:border-[var(--ax-muted)]",
        ].join(" ")}
        style={{ background: "var(--ax-panel)" }}
      >
        {mode === "light" ? (
          <div className="absolute inset-0 bg-white">
            <div className="absolute left-4 top-4 h-2 w-10 rounded bg-black/10" />
            <div className="absolute left-4 top-8 h-2 w-16 rounded bg-black/10" />
            <div className="absolute left-4 top-12 h-2 w-12 rounded bg-black/10" />
          </div>
        ) : null}

        {mode === "dark" ? (
          <div className="absolute inset-0 bg-[#1b1f2a]">
            <div className="absolute left-4 top-4 h-2 w-10 rounded bg-white/10" />
            <div className="absolute left-4 top-8 h-2 w-16 rounded bg-white/10" />
            <div className="absolute left-4 top-12 h-2 w-12 rounded bg-white/10" />
          </div>
        ) : null}

        {mode === "system" ? (
          <>
            <div className="absolute inset-y-0 left-0 w-1/2 bg-white">
              <div className="absolute left-4 top-4 h-2 w-10 rounded bg-black/10" />
              <div className="absolute left-4 top-8 h-2 w-16 rounded bg-black/10" />
            </div>
            <div className="absolute inset-y-0 right-0 w-1/2 bg-[#1b1f2a]">
              <div className="absolute left-4 top-4 h-2 w-10 rounded bg-white/10" />
              <div className="absolute left-4 top-8 h-2 w-16 rounded bg-white/10" />
            </div>
            <div className="absolute inset-y-0 left-1/2 w-px bg-black/10" />
          </>
        ) : null}
      </div>

      <div
        className="mt-3 text-center text-sm font-medium"
        style={{ color: "var(--ax-text)" }}
      >
        {title}
      </div>
    </button>
  );
}