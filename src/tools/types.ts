import type { ComponentType } from "react";

import type { ReactNode } from "react";

export type ToolCategoryId =
  | "office"
  | "pdf"
  | "design"
  | "writing"
  | "study"
  | "campus";

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  dotColor: string;
}

export interface ToolWorkspaceProps {
  attachedFiles?: File[];
  initialPrompt?: string;
  onSaveProject?: (title: string, preview?: string, data?: unknown) => void;
  onRegisterBackHandler?: (handler: (() => boolean) | null) => void;
  onRegisterHeaderActions?: (actions: ReactNode) => void;
}

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  category: ToolCategoryId;
  description: string;
  keywords: string[];
  badge?: string;
  samplePrompt: string;
  component: ComponentType<ToolWorkspaceProps>;
}
