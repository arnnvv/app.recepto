import type { PlayConfiguration } from "@app/types/model/plays";
import type { ColorScheme } from "@utils/color-scheme";

/** Props for PlayConfigSidebar component */
export type PlayConfigSidebarProps = {
  onClose: () => void;
  playData: PlayConfiguration;
  mode: "edit" | "create";
  companyPlayId?: string;
  playId?: string;
  selectedInstanceId?: string;
  isRecommended?: boolean;
  onSuccess?: () => void;
  onAutomationSaveSuccess?: (playData: {
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: ColorScheme;
  }) => void;
  onSelectPlay?: (play: Pick<PlayConfiguration, "id" | "title" | "instances">, instanceId?: string) => void;
  initialTab?: "playStrategy" | "configure";
};

/** Pending play selection when user switches plays with unsaved changes */
export type PendingPlaySelection = {
  play: Pick<PlayConfiguration, "id" | "title" | "instances">;
  instanceId?: string;
};
