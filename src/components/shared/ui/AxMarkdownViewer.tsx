/* ======================================================================
   src/components/shared/ui/AxMarkdownViewer.tsx
   ====================================================================== */

"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  value?: string | null;
  className?: string;
};

export default function AxMarkdownViewer({ value, className = "" }: Props) {
  const content = (value || "").trim();

  if (!content) {
    return null;
  }

  return (
    <div
      className={[
        "prose prose-sm max-w-none",
        "prose-p:my-2",
        "prose-ul:my-2",
        "prose-ol:my-2",
        "prose-li:my-1",
        className,
      ].join(" ")}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
