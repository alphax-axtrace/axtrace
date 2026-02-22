"use client";

import type { AppKey } from "../apps";

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-2xl border p-4"
      style={{
        borderColor: "var(--ax-border-active)",
        background: "var(--ax-panel)",
        color: "var(--ax-text)",
      }}
    >
      <div className="text-sm font-semibold">{title}</div>
      <div className="mt-2 text-sm whitespace-pre-wrap leading-relaxed">
        {children}
      </div>
    </div>
  );
}

// Very light heuristics (today MVP)
function extractSources(text: string) {
  const lines = text.split("\n");
  const urls: string[] = [];
  for (const line of lines) {
    const m = line.match(/^\s*Source:\s*(https?:\/\/\S+)/i);
    if (m?.[1]) urls.push(m[1]);
  }
  return urls;
}

export default function WorkspaceCards({
  appKey,
  text,
}: {
  appKey: AppKey;
  text: string;
}) {
  if (!text?.trim()) {
    return (
      <Card title="Ready">
        Run a prompt below. Output will appear here as structured cards.
      </Card>
    );
  }

  // SEO: make it feel “system”, not HTML dump
  if (appKey === "seo_flow") {
    const hasJsonLd = /"@context"|schema\.org|FAQPage/i.test(text);
    const hasFaq = /FAQ|<details>|<summary>/i.test(text);

    return (
      <div className="space-y-3">
        <Card title="SEO Summary">
          {text.length > 900 ? text.slice(0, 900) + "\n\n(Preview truncated…)" : text}
        </Card>

        {hasFaq ? (
          <Card title="FAQ Preview">
            {text}
          </Card>
        ) : null}

        {hasJsonLd ? (
          <Card title="Schema (JSON-LD)">
            {text}
          </Card>
        ) : null}
      </div>
    );
  }

  // HR: board-readable cards (today simple)
  if (appKey === "hr") {
    return (
      <div className="space-y-3">
        <Card title="Executive Summary">{text}</Card>
      </div>
    );
  }

  // Tracey: show sources card even today
  if (appKey === "tracey") {
    const sources = extractSources(text);
    return (
      <div className="space-y-3">
        <Card title="Executive Insight">{text}</Card>
        {sources.length ? (
          <Card title="Evidence Sources">
            {sources.map((u) => `• ${u}`).join("\n")}
          </Card>
        ) : null}
      </div>
    );
  }

  // Fallback
  return (
    <div className="space-y-3">
      <Card title="Generated Output">{text}</Card>
    </div>
  );
}
