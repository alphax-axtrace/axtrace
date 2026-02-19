"use client";

import ClassicRoot from "./classic/ClassicRoot";
import WorkspaceRoot from "./workspace/WorkspaceRoot";

export type UiVariant = "classic" | "workspace";

type Props = {
  initialVariant: UiVariant;
};

export default function PortalRoot({ initialVariant }: Props) {
  return initialVariant === "workspace" ? <WorkspaceRoot /> : <ClassicRoot />;
}
