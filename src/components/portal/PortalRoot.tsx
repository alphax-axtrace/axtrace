"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";

import ClassicRoot from "./classic/ClassicRoot";
import WorkspaceRoot from "./workspace/WorkspaceRoot";

export type UiVariant = "classic" | "workspace";

type Props = {
  initialVariant: UiVariant;
};

function variantFromParams(sp: ReturnType<typeof useSearchParams>): UiVariant | null {
  if (!sp) return null;

  const mode = (sp.get("mode") || "").toLowerCase();
  if (mode === "operational") return "workspace";
  if (mode === "conversational") return "classic";

  const ui = (sp.get("ui") || "").toLowerCase();
  if (ui === "workspace") return "workspace";
  if (ui === "classic") return "classic";

  return null;
}

export default function PortalRoot({ initialVariant }: Props) {
  const searchParams = useSearchParams();

  const variant: UiVariant = useMemo(() => {
    return variantFromParams(searchParams) ?? initialVariant;
  }, [searchParams, initialVariant]);

  // Investor WOW: tiny “reconfigure” animation on switch
  return (
    <div key={variant} className="h-full w-full animate-[axFadeIn_.18s_ease-out]">
      <style jsx global>{`
        @keyframes axFadeIn {
          from {
            opacity: 0;
            transform: scale(0.985);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>

      {variant === "workspace" ? <WorkspaceRoot /> : <ClassicRoot />}
    </div>
  );
}