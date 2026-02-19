import * as React from "react";

export type CardProps = {
  title: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function Card({ title, right, children, className }: CardProps) {
  return (
    <section className={["ax-card", "relative", "overflow-visible", className ?? ""].join(" ")}>
      <header
        className="px-5 py-4 border-b flex items-center justify-between"
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <h2
          className="text-xs font-semibold tracking-wide uppercase"
          style={{ color: "var(--ax-muted)" }}
        >
          {title}
        </h2>
        {right}
      </header>

      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

export default Card;
