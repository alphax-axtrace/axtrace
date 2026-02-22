export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="text-[11px] uppercase tracking-wide mb-1"
      style={{ color: "var(--ax-muted)" }}
    >
      {children}
    </div>
  );
}
