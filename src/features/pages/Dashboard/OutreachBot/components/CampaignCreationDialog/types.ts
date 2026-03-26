import type { TemplateDrip, PlayTemplateDripMapping, DripPreviewGeneratedTemplate } from "@services/api/backend";
import type { DripPreviewStreamResponse } from "@services/api/backend";
import type { DripTemplateVariable } from "@services/api/backend";
import type { DripNode, DripEdge } from "@services/api/backend";
import type { StepKey } from "./constants";

export interface CampaignCreationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** When provided (e.g. from PlayDetail), key contacts for this play are shown in the lead timeline step */
  playId?: string;
  /** When "edit", dialog shows edit copy and pre-fills with initialDripId when provided */
  mode?: "create" | "edit";
  /** When provided (and mode is "edit"), this template is pre-selected in the first step */
  initialDripId?: string;
  /** When provided (e.g. from Launch Campaign), use this template directly; used when template may not yet be in API (e.g. created from scratch) */
  initialDrip?: TemplateDrip | null;
  /** Optional step to open first when dialog mounts */
  initialStep?: "select_sequence" | "required_inputs" | "lead_timeline" | "select_outreach_profile" | "sequence_review";
  /** When "copy_from_play", step 1 shows plays with drips to copy from instead of template library */
  sourceType?: "template_library" | "copy_from_play";
  /** Optional override: company for which outreach is being configured (superadmin can configure for other companies). */
  selectedCompanyId?: string;
  /** When true (and playId is not provided), dialog shows an initial step to select one or more plays to apply the setup to. */
  enablePlaySelection?: boolean;
}

export interface MessagingReviewStepProps {
  /** Generated templates for the active play (used to build per-node lookup) */
  activePlayGeneratedTemplates: DripPreviewGeneratedTemplate[];
  messagingReviewCardIndex: number;
  setMessagingReviewCardIndex: React.Dispatch<React.SetStateAction<number>>;
  editedVariablesByTemplateId: Record<string, Record<string, string>>;
  setEditedVariablesByTemplateId: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  messageTemplates: Array<{ id: string; title: string; variables_used?: DripTemplateVariable[] }>;
  getChannelIcon: (channel: string) => React.ReactNode;
  Styles: Record<string, string>;
  selectedDripName: string;
  selectedPlaysList: Array<{
    id: string;
    title: string;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
    playColor: { primary: string };
  }>;
  isGenerating: boolean;
  dripPreviewLeadPayload: DripPreviewStreamResponse["payload"] | null;
  activePlayIndex: number;
  setActivePlayIndex: (idx: number) => void;
  isGeneratingByPlayId?: Record<string, boolean>;
  hasDataByPlayId?: Record<string, boolean>;
  expectedActionNodesCount?: number;
  generatedNodeIds?: Set<string>;
  uniqueTemplateEntries?: Array<{
    templateId: string;
    templateName: string;
    channel: string;
    stepType: string;
    nodeIds: string[];
    count: number;
  }>;
  dripNodes?: DripNode[];
  dripEdges?: DripEdge[];
}

export type { StepKey };
