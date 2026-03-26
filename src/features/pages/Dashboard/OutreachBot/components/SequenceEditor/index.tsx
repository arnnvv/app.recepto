import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Pencil, Pause, Play, AlertTriangle, Rocket } from "lucide-react";
import TemplateIcon from "@assets/icons/outreach/template-icon.png";
import FromScratchIcon from "@assets/icons/outreach/from-scratch.png";
import Styles from "./index.module.scss";
import { useAppDispatch, useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import {
  useFetchTemplateDripQuery,
  useFetchDripTemplateQuery,
  useGetPlayTemplateDripMappingsQuery,
  useCreateDripMutation,
  useUpdateDripMutation,
  useAssignPlayTemplateDripMutation,
  CreateDripRequest,
  DripNode,
  DripEdge,
  ApiEdge,
  OutreachChannel,
  OutreachConditionType,
  OutreachNodeType,
  OutreachStepType,
  OutreachAutomationMode,
  OutreachEdgeType,
} from "@services/api/backend/outreach";
import { formatRelativeDate, handleLeadTime } from "@utils/date";
import AnimatedOrb from "@app/components/AnimatedOrb";
import ContentShimmer from "@app/components/ContentShimmer";
import { getTemplateCardBackground } from "@utils/template-card-backgrounds";
import {
  setTemplateMode,
  setOpenTemplateSelectionModal,
  setIsActionSelectionModalOpen,
  setClickedAddButtonSourceId,
  setClickedAddButtonEdgeType,
  VariableOverride,
  setSelectedDripTemplate,
  setSelectedNode,
} from "@store/slices/template-node";
import TemplateSelectEditModal from "./StepPreviewConfigDrawer";
import CreateTemplateDripModal from "./CreateTemplateDripModal";
import ActionSelectionModal, { BlockDefinition } from "./ActionSelectionModal";
import DelayInputModal from "./DelayInputModal";
import { DripTemplate, ApiNode, TemplateDrip } from "@app/services/api/backend/outreach";
import { useUpdateCampaignStatusMutation } from "@services/api/backend/campaign";
import { requiresTemplate as requiresTemplateForAction } from "@utils/constants";
import { calculateTreeLayout } from "@utils/layoutUtils";
import { showToast } from "@app/components/CustomToast";
import { PlayPreviewProvider } from "./DripSelectionModal/DripNode/PlayPreviewContext";
import TemplateNode from "./DripSelectionModal/DripNode";
import Button from "@components/Button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@app/components/Dialog";
interface SequenceEditorProps {
  playId: string;
  currentTemplateId: string | null;
  /** When true, open CreateTemplateDripModal once and then call onCreateTemplateModalOpened */
  openCreateTemplateModalOnce?: boolean;
  /** Called after opening CreateTemplateDripModal when openCreateTemplateModalOnce was true */
  onCreateTemplateModalOpened?: () => void;
  /** Called when CreateTemplateDripModal is closed (without completing) */
  onCreateTemplateModalClosed?: () => void;
  /** When true, show minimal CTA to reopen setup sheet (e.g. "Choose a template") */
  showSetupCta?: boolean;
  /** Called when user clicks the setup CTA to reopen the setup sheet */
  onOpenSetupSheet?: () => void;
  /** Called when user chooses "Use a template" in the empty state; if provided, opens template flow directly without the sheet */
  onSelectTemplates?: () => void;
  /** Called when user clicks Edit sequence to open the sequence setup dialog in edit mode */
  onOpenEditSequence?: () => void;
  /** Called when user clicks Save in the floating control bar (Setup step only) */
  onSave?: () => void;
  /** When true, Save button shows loading state */
  isSaving?: boolean;
  /** Called when user clicks Launch Campaign (sequence not yet assigned to this play) */
  onLaunchCampaign?: () => void;
  /** Called when dirty state changes (unsaved edits) */
  onDirtyChange?: (isDirty: boolean) => void;
}

const SequenceEditor: React.FC<SequenceEditorProps> = ({
  playId,
  currentTemplateId,
  openCreateTemplateModalOnce = false,
  onCreateTemplateModalOpened,
  onCreateTemplateModalClosed,
  onOpenSetupSheet,
  onSelectTemplates,
  onOpenEditSequence,
  onSave,
  isSaving = false,
  onLaunchCampaign,
  onDirtyChange,
}) => {
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);
  const mode = useAppSelector((state) => state.templateNode.mode);
  const openTemplateSelectionModal = useAppSelector((state) => state.templateNode.openTemplateSelectionModal);
  const selectedNodeForModal = useAppSelector((state) => state.templateNode.selectedNode);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const [isCreateTemplateDripModalOpen, setIsCreateTemplateDripModalOpen] = useState(false);
  const isActionSelectionModalOpen = useAppSelector((state) => state.templateNode.isActionSelectionModalOpen);
  const clickedAddButtonSourceId = useAppSelector((state) => state.templateNode.clickedAddButtonSourceId);
  const clickedAddButtonEdgeType = useAppSelector((state) => state.templateNode.clickedAddButtonEdgeType);
  const [isActionTemplateSelectionModalOpen, setIsActionTemplateSelectionModalOpen] = useState(false);
  const [isDelayInputModalOpen, setIsDelayInputModalOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<{ action: string; channel: string } | null>(null);
  const [pendingNodeData, setPendingNodeData] = useState<{
    action: string;
    channel: string;
    templateId?: string;
    isCondition: boolean;
    sourceNodeId?: string;
    edgeType?: OutreachEdgeType;
    variableOverrides?: VariableOverride[];
    description?: string;
  } | null>(null);
  const [pendingBlockData, setPendingBlockData] = useState<{
    blockId: string;
    sourceNodeId?: string | null;
  } | null>(null);
  const [isBlockTemplateSelectionModalOpen, setIsBlockTemplateSelectionModalOpen] = useState(false);
  const [isPauseResumeDialogOpen, setIsPauseResumeDialogOpen] = useState(false);
  const [pauseResumeAction, setPauseResumeAction] = useState<"pause" | "resume" | null>(null);
  const visualizerPanelRef = React.useRef<HTMLDivElement>(null);
  const drawerSlotRef = React.useRef<HTMLDivElement>(null);
  const [drawerSlotReady, setDrawerSlotReady] = useState(false);
  const lastSavedSnapshotRef = useRef<string | null>(null);
  const templateJustLoadedFromApiRef = useRef(false);

  const { data: templates, isLoading: isTemplatesLoading } = useFetchTemplateDripQuery({
    companyId: activeCompany?.id || "",
  });
  const { data: dripTemplates } = useFetchDripTemplateQuery(
    { companyId: activeCompany?.id ?? "" },
    { skip: !activeCompany?.id }
  );
  const { data: playDripMappings, isLoading: isPlayDripMappingsLoading } = useGetPlayTemplateDripMappingsQuery(
    { companyId: activeCompany?.id ?? "" },
    { skip: !activeCompany?.id }
  );
  const [updateCampaignStatus, { isLoading: isUpdatingCampaignStatus }] = useUpdateCampaignStatusMutation();
  const [pendingStatus, setPendingStatus] = useState<"inactive" | "active" | null>(null);

  // Only consider campaign status for the *current* template assigned to this play (not any other drip on the play)
  const currentTemplateMapping = useMemo(() => {
    if (!playDripMappings || !selectedDripTemplate?.id) return null;
    return playDripMappings.find((m) => m.play.id === playId && m.drip_id === selectedDripTemplate?.id) ?? null;
  }, [playDripMappings, playId, selectedDripTemplate?.id]);

  const campaignStatus = useMemo(() => {
    if (!currentTemplateMapping?.status) return null;
    return currentTemplateMapping.status;
  }, [currentTemplateMapping]);

  const displayIsActive = pendingStatus !== null ? pendingStatus === "active" : campaignStatus === "active";

  const campaignStatusKnown = pendingStatus !== null || campaignStatus !== null;

  const showLaunchCampaign =
    selectedDripTemplate != null &&
    selectedDripTemplate.nodes.length > 0 &&
    currentTemplateMapping == null &&
    onLaunchCampaign != null;

  const isPauseAction = pauseResumeAction === "pause" || (pauseResumeAction === null && displayIsActive);
  const pauseResumeDialogTitle = isPauseAction ? "Pause campaign" : "Resume campaign";
  const pauseResumeDialogDescription = isPauseAction
    ? "Are you sure you want to pause this campaign? It will stop sending new messages until resumed."
    : "Are you sure you want to resume this campaign? It will start sending new messages again.";

  const handlePauseResumeDialogClose = useCallback(() => {
    setIsPauseResumeDialogOpen(false);
    setPauseResumeAction(null);
  }, []);

  const handlePauseResumeClick = useCallback(() => {
    if (!campaignStatusKnown) return;

    const nextAction: "pause" | "resume" = displayIsActive ? "pause" : "resume";
    setPauseResumeAction(nextAction);
    setIsPauseResumeDialogOpen(true);
  }, [campaignStatusKnown, displayIsActive]);

  const handleConfirmPauseResume = useCallback(() => {
    if (!campaignStatusKnown) return;

    const nextStatus = displayIsActive ? "inactive" : "active";
    setPendingStatus(nextStatus);
    handlePauseResumeDialogClose();
    updateCampaignStatus({
      play_id: playId,
      status: nextStatus,
      companyId: activeCompany?.id,
    })
      .unwrap()
      .then(() => {
        if (nextStatus === "inactive") {
          showToast.success("Campaign paused successfully", "Campaign paused");
        } else {
          showToast.success("Campaign resumed successfully", "Campaign resumed");
        }
      })
      .catch(() => {
        showToast.error("Failed to update campaign status. Please try again.", "Update failed");
      })
      .finally(() => {
        setPendingStatus(null);
      });
  }, [
    campaignStatusKnown,
    displayIsActive,
    handlePauseResumeDialogClose,
    updateCampaignStatus,
    playId,
    activeCompany?.id,
  ]);

  const playDripMappingCreatedLabel = useMemo(() => {
    if (!playDripMappings || !selectedDripTemplate?.id || !playId) return null;
    const mapping = playDripMappings.find((m) => m.play.id === playId && m.drip_id === selectedDripTemplate?.id);
    if (!mapping?.created_at) return null;
    return formatRelativeDate(handleLeadTime(mapping.created_at));
  }, [playDripMappings, selectedDripTemplate?.id, playId]);

  const isResolvingSequence = useMemo(() => {
    if (isPlayDripMappingsLoading) return true;
    if (currentTemplateId != null && selectedDripTemplate == null && isTemplatesLoading) return true;
    return false;
  }, [isPlayDripMappingsLoading, currentTemplateId, selectedDripTemplate, isTemplatesLoading]);

  const [createDrip] = useCreateDripMutation();
  const [updateDrip] = useUpdateDripMutation();
  const [assignPlayTemplate] = useAssignPlayTemplateDripMutation();

  useEffect(() => {
    setDrawerSlotReady(false);
    dispatch(setOpenTemplateSelectionModal(false));
    dispatch(setSelectedNode(null));
    dispatch(setIsActionSelectionModalOpen(false));
  }, []);

  // Sync Redux selectedDripTemplate when currentTemplateId changes (e.g. after Edit sequence assigns a new template).
  // Do NOT clear selection when the user is in the middle of creating a new template (unsaved in-memory template with
  // no play assignment yet), or we would wipe it and re-open the setup flow (e.g. after "Create New Template Drip").
  const templateIdMismatch = currentTemplateId !== selectedDripTemplate?.id;
  const isUnsavedNewTemplate =
    selectedDripTemplate != null && !templates?.some((t) => t.id === selectedDripTemplate.id);
  useEffect(() => {
    if (!selectedDripTemplate || templateIdMismatch) {
      const template = templates?.find((t) => t.id === currentTemplateId);
      if (template) {
        dispatch(
          setSelectedDripTemplate({
            ...template,
            nodes: template.nodes ?? [],
            edges: template.edges ?? [],
          })
        );
        dispatch(setTemplateMode("edit"));
        templateJustLoadedFromApiRef.current = true;
      } else if (!currentTemplateId) {
        // Only clear when we're not in the middle of creating a new template (unsaved); otherwise we'd close the create flow
        if (!isUnsavedNewTemplate) {
          dispatch(setSelectedDripTemplate(null));
          dispatch(setTemplateMode("create"));
        }
      }
    }
  }, [currentTemplateId, dispatch, templates, selectedDripTemplate?.id, templateIdMismatch, isUnsavedNewTemplate]);

  const getTemplateSnapshot = useCallback(
    (t: { name: string; description?: string | null; nodes: unknown[]; edges: unknown[] } | null) => {
      if (!t) return null;
      return JSON.stringify({
        name: t.name,
        description: t.description ?? "",
        nodes: t.nodes,
        edges: t.edges,
      });
    },
    []
  );

  // Template exists in API = loaded from server, treat as saved initially
  const templateExistsInApi = Boolean(
    selectedDripTemplate?.id && templates?.some((t) => t.id === selectedDripTemplate?.id)
  );

  useEffect(() => {
    if (!selectedDripTemplate || !onDirtyChange) return;
    const snapshot = getTemplateSnapshot(selectedDripTemplate);
    if (templateJustLoadedFromApiRef.current) {
      templateJustLoadedFromApiRef.current = false;
      lastSavedSnapshotRef.current = snapshot;
      onDirtyChange(false);
      return;
    }
    if (lastSavedSnapshotRef.current === null) {
      // Template from API but we missed templateJustLoadedFromApiRef (e.g. race) – treat as not dirty
      if (templateExistsInApi) {
        lastSavedSnapshotRef.current = snapshot;
        onDirtyChange(false);
        return;
      }
      // New/unsaved template (create mode) – dirty by definition
      onDirtyChange(true);
      return;
    }
    onDirtyChange(snapshot !== lastSavedSnapshotRef.current);
  }, [selectedDripTemplate, onDirtyChange, getTemplateSnapshot, templateExistsInApi]);

  useEffect(() => {
    const handleAddButtonClick = (event: CustomEvent<{ nodeId: string }>) => {
      const { nodeId } = event.detail;
      // Find the source node (the node that the add button is connected to)
      const edgeToAddButton = selectedDripTemplate?.edges.find((e) => e.target === nodeId);
      if (edgeToAddButton) {
        // Store the source node ID so we can insert the new node after it
        dispatch(setClickedAddButtonSourceId(edgeToAddButton.source));
        // Open action selection modal
        if (selectedDripTemplate) {
          dispatch(setIsActionSelectionModalOpen(true));
        } else {
          // If no template name, open create template modal first
          setIsCreateTemplateDripModalOpen(true);
        }
      }
    };

    window.addEventListener("addButtonClick", handleAddButtonClick as EventListener);
    return () => {
      window.removeEventListener("addButtonClick", handleAddButtonClick as EventListener);
    };
  }, [selectedDripTemplate]);

  // Open CreateTemplateDripModal once when parent requests it (e.g. "From scratch" from setup sheet)
  useEffect(() => {
    if (openCreateTemplateModalOnce) {
      setIsCreateTemplateDripModalOpen(true);
      onCreateTemplateModalOpened?.();
    }
  }, [openCreateTemplateModalOnce, onCreateTemplateModalOpened]);

  // Listen for action node add button clicks in create mode
  useEffect(() => {
    const handleActionNodeAddClick = (event: CustomEvent<{ nodeId: string }>) => {
      const { nodeId } = event.detail;
      // Store the source node ID so we can insert the new node after it
      dispatch(setClickedAddButtonSourceId(nodeId));
      // Open action selection modal
      if (selectedDripTemplate) {
        dispatch(setIsActionSelectionModalOpen(true));
      } else {
        // If no template name, open create template modal first
        setIsCreateTemplateDripModalOpen(true);
      }
    };

    window.addEventListener("actionNodeAddClick", handleActionNodeAddClick as EventListener);
    return () => {
      window.removeEventListener("actionNodeAddClick", handleActionNodeAddClick as EventListener);
    };
  }, [selectedDripTemplate]);

  const handleCreateNewTemplate = () => {
    dispatch(setTemplateMode("create"));
    dispatch(setSelectedDripTemplate(null));
    setIsCreateTemplateDripModalOpen(true);
  };

  const handleTemplateDripNameNext = (name: string, description: string) => {
    dispatch(
      setSelectedDripTemplate({
        id: `drip_${Date.now()}`,
        name: name,
        description: description,
        channels: [],
        nodes: [],
        edges: [],
        entry_node_id: "",
        tag: undefined,
      })
    );
    dispatch(setOpenTemplateSelectionModal(false));
    setIsCreateTemplateDripModalOpen(false);
    dispatch(setIsActionSelectionModalOpen(true));
  };

  const mapActionToStepType = (action: string, channel: string): OutreachStepType => {
    const actionLower = action.toLowerCase();

    if (actionLower === "end") {
      return "End";
    }

    if (channel === "Email") {
      if (actionLower.includes("auto email")) return "Email";
      if (actionLower.includes("email task")) return "Email";
    } else if (channel === "Call") {
      return "Call Task";
    } else if (channel === "LinkedIn") {
      if (actionLower.includes("view profile")) return "LinkedIn View Profile";
      if (actionLower.includes("connection request")) return "LinkedIn Connection Request";
      if (actionLower.includes("inmail")) return "LinkedIn InMail";
      if (actionLower.includes("message")) return "LinkedIn Message";
    }
    throw new Error(
      `Invalid action: ${action} for channel: ${channel}. Valid actions are: Auto email, Email task, Call task, View profile, Connection request, Inmail, Message.`
    );
  };

  const mapConditionToType = (condition: string, channel: string): OutreachConditionType => {
    const conditionLower = condition.toLowerCase();

    if (channel === "Email") {
      if (conditionLower.includes("email opened") || conditionLower.includes("opened")) return "email_opened";
      if (conditionLower.includes("email clicked") || conditionLower.includes("clicked")) return "email_clicked";
      if (conditionLower.includes("email replied") || conditionLower.includes("replied")) return "email_replied";
      if (conditionLower.includes("email bounced") || conditionLower.includes("bounced")) return "email_bounced";
    } else if (channel === "LinkedIn") {
      if (conditionLower.includes("connected on linkedin") || conditionLower.includes("connected_on_linkedin"))
        return "connected_on_linkedin";
      if (conditionLower.includes("connection accepted") || conditionLower.includes("accepted"))
        return "connection_accepted";
      if (conditionLower.includes("linkedin replied") || conditionLower.includes("replied")) return "linkedin_replied";
      if (conditionLower.includes("has linkedin") || conditionLower.includes("has_linkedin")) return "has_linkedin";
      if (conditionLower.includes("profile viewed") || conditionLower.includes("viewed")) return "profile_viewed";
    }
    throw new Error(
      `Invalid condition: ${condition} for channel: ${channel}. Valid conditions are: Email opened, Email clicked, Email replied, Email bounced, Connected on LinkedIn, Connection accepted, LinkedIn replied, Has LinkedIn, Profile viewed.`
    );
  };

  const mapChannelToBackend = (channel: string): OutreachChannel => {
    const channelMap: Record<string, OutreachChannel> = {
      Email: "EMAIL",
      Call: "CALL",
      LinkedIn: "LINKEDIN",
      NONE: "NONE",
    };
    return channelMap[channel] || "NONE";
  };

  const getAutomationModeFromStepType = (stepType: string, action: string): OutreachAutomationMode => {
    const stepTypeLower = stepType.toLowerCase();
    const actionLower = action.toLowerCase();

    // All LinkedIn actions are automated
    if (stepTypeLower.includes("linkedin")) {
      return "AUTOMATED";
    }

    // Manual tasks
    if (stepTypeLower.includes("call task") || stepTypeLower.includes("task")) {
      return "MANUAL";
    }

    // Automated actions
    if (stepTypeLower.includes("inmail") || stepTypeLower.includes("email")) {
      // Check if it's auto email or email task
      if (actionLower.includes("auto")) return "AUTOMATED";
      if (actionLower.includes("task")) return "MANUAL";
      return "AUTOMATED"; // Default email to automated
    }

    if (stepTypeLower.includes("view profile")) {
      return "AUTOMATED";
    }

    // Default fallback
    if (actionLower.includes("auto")) return "AUTOMATED";
    if (actionLower.includes("task") || actionLower.includes("call")) return "MANUAL";
    return "SEMI_AUTOMATED";
  };

  function addNodeToDripTemplate(
    action: string,
    channel: string,
    nodeType: OutreachNodeType,
    templateId?: string,
    delayDays: number = 0,
    variableOverrides?: VariableOverride[],
    sourceNodeId?: string,
    edgeType?: OutreachEdgeType
  ): void {
    if (!selectedDripTemplate) return;

    const newNodeId = `workflow - ${Date.now()}`;
    const DEFAULT_X = 400;
    const DEFAULT_Y = 100;

    let edge: ApiEdge | null = null;

    if (sourceNodeId && edgeType) {
      const label =
        edgeType !== "default"
          ? edgeType === "success"
            ? "YES"
            : "NO"
          : delayDays > 0
            ? `Wait ${delayDays} days`
            : "Immediate";
      edge = {
        id: `edge-${newNodeId}-${sourceNodeId}`,
        source: sourceNodeId,
        target: newNodeId,
        source_handle: edgeType !== "default" ? edgeType : null,
        target_handle: null,
        edge_type: edgeType,
        delay: {
          days: delayDays,
          hours: 0,
          minutes: 0,
        },
        label,
        animated: false,
      };
    }

    if (selectedDripTemplate) {
      const backendChannel = mapChannelToBackend(channel);
      const isEndNode = action.toLowerCase() === "end";
      const isCondition = nodeType === "CONDITION";
      const resolvedNodeType = nodeType === "CONDITION" ? "CONDITION" : isEndNode ? "END" : "ACTION";
      const newNodeData: ApiNode = {
        id: newNodeId,
        node_type: resolvedNodeType,
        drip_node_id: null,
        channel: backendChannel,
        step_type: isCondition ? "Condition Check" : mapActionToStepType(action, channel),
        automation_mode: isCondition
          ? "AUTOMATED"
          : getAutomationModeFromStepType(mapActionToStepType(action, channel), action),
        template_config: isCondition
          ? { template_id: null }
          : templateId
            ? {
                template_id: templateId,
                variable_overrides: variableOverrides,
              }
            : { template_id: null },
        conditions: isCondition
          ? [
              {
                condition_type: mapConditionToType(action, channel),
                field: null,
                operator: "is_true",
                expected_value: null,
                event_type: null,
              },
            ]
          : [],
        position: { x: DEFAULT_X, y: DEFAULT_Y },
        label: isEndNode ? "Completed" : action,
        data: null,
      };

      dispatch(
        setSelectedDripTemplate({
          ...selectedDripTemplate,
          channels: [...new Set([...(selectedDripTemplate.channels ?? []), backendChannel])],
          nodes: [...selectedDripTemplate.nodes, newNodeData],
          edges: edge ? [...selectedDripTemplate.edges, edge] : selectedDripTemplate.edges,
          entry_node_id: selectedDripTemplate.nodes.length === 0 ? newNodeId : selectedDripTemplate.entry_node_id,
        })
      );
    }
  }

  const handleActionSelect = (action: string, channel: string) => {
    const dripConditions = [
      // Email conditions
      "Email opened",
      "Email clicked",
      "Email replied",
      "Email bounced",
      // LinkedIn conditions
      "Connected on LinkedIn",
      "Connection accepted",
      "LinkedIn replied",
      "Has LinkedIn",
      "Profile viewed",
    ];

    const isDripCondition = dripConditions.some((condition) => action.includes(condition));
    const requiresTemplate = requiresTemplateForAction(action);

    if (isDripCondition || !requiresTemplate) {
      if (selectedDripTemplate?.nodes.length === 0 || !clickedAddButtonSourceId) {
        addNodeToDripTemplate(action, channel, isDripCondition ? "CONDITION" : "ACTION", undefined, 0, undefined);
        dispatch(setIsActionSelectionModalOpen(false));
        dispatch(setClickedAddButtonSourceId(null));
        dispatch(setClickedAddButtonEdgeType(null));
        setIsActionTemplateSelectionModalOpen(false);
        setSelectedAction(null);
      } else {
        setPendingNodeData({
          action,
          channel,
          templateId: undefined,
          isCondition: isDripCondition,
          variableOverrides: undefined,
          description: undefined,
          sourceNodeId: clickedAddButtonSourceId,
          edgeType: clickedAddButtonEdgeType ?? "default",
        });
        dispatch(setIsActionSelectionModalOpen(false));
        setIsDelayInputModalOpen(true);
      }
      return;
    }
    dispatch(setIsActionSelectionModalOpen(false));
    setSelectedAction({ action, channel });
    setIsActionTemplateSelectionModalOpen(true);
  };

  const handleTemplateSelect = (
    template: DripTemplate,
    _variableValues?: Record<string, string>,
    variableOverrides?: VariableOverride[] | null
  ) => {
    // if (!template.id || !selectedDripTemplate || mode !== "create") return;
    setIsActionTemplateSelectionModalOpen(false);

    if (selectedAction) {
      if (selectedDripTemplate?.nodes.length === 0 || !clickedAddButtonSourceId) {
        addNodeToDripTemplate(
          selectedAction.action,
          selectedAction.channel,
          "ACTION",
          template.id,
          0,
          variableOverrides ?? undefined,
          undefined,
          undefined
        );
        setSelectedAction(null);
        dispatch(setClickedAddButtonSourceId(null));
        dispatch(setClickedAddButtonEdgeType(null));
      } else {
        setPendingNodeData({
          action: selectedAction.action,
          channel: selectedAction.channel,
          templateId: template.id,
          isCondition: false,
          variableOverrides: variableOverrides ?? undefined,
          description: template.description,
          sourceNodeId: clickedAddButtonSourceId,
          edgeType: clickedAddButtonEdgeType ?? "default",
        });
        setIsDelayInputModalOpen(true);
      }
    }

    if (selectedDripTemplate?.id.includes("drip")) {
      dispatch(setTemplateMode("create"));
    } else {
      dispatch(setTemplateMode("edit"));
    }
  };

  // Handle block selection - opens template selection for blocks that need templates
  const handleBlockSelect = (block: BlockDefinition) => {
    if (block.id === "linkedin-send-message") {
      // Store block data and open template selection modal
      setPendingBlockData({
        blockId: block.id,
        sourceNodeId: clickedAddButtonSourceId,
      });
      dispatch(setIsActionSelectionModalOpen(false));
      setIsBlockTemplateSelectionModalOpen(true);
    } else {
      dispatch(setIsActionSelectionModalOpen(false));
    }
  };

  // Handle template selection for blocks
  const handleBlockTemplateSelect = (
    template: DripTemplate,
    _variableValues?: Record<string, string>,
    variableOverrides?: VariableOverride[] | null
  ) => {
    setIsBlockTemplateSelectionModalOpen(false);

    if (pendingBlockData?.blockId === "linkedin-send-message") {
      createLinkedInSendMessageBlock(template?.id ?? null, variableOverrides ?? null);
    }

    setPendingBlockData(null);
    dispatch(setClickedAddButtonSourceId(null));
    dispatch(setClickedAddButtonEdgeType(null));
  };

  // Create the "Send Message on LinkedIn" block workflow
  const createLinkedInSendMessageBlock = (
    templateId?: string | null,
    variableOverrides?: VariableOverride[] | null
  ) => {
    const currentNodes: ApiNode[] = selectedDripTemplate?.nodes ?? [];
    const currentEdges: ApiEdge[] = selectedDripTemplate?.edges ?? [];
    const sourceNodeId = pendingBlockData?.sourceNodeId ?? clickedAddButtonSourceId ?? null;

    const VERTICAL_SPACING = 120;
    const HORIZONTAL_SPACING = 250;
    const timestamp = Date.now();
    let startX = 400;
    let startY = 100;

    // Resolve parent when source is an add-button (add-btn-no-* or add-btn-yes-*)
    const addBtnNoPrefix = "add-btn-no-";
    const addBtnYesPrefix = "add-btn-yes-";
    const isAddBtnNo = (sourceNodeId ?? "").startsWith(addBtnNoPrefix);
    const isAddBtnYes = (sourceNodeId ?? "").startsWith(addBtnYesPrefix);
    const parentNodeId =
      isAddBtnNo || isAddBtnYes
        ? (sourceNodeId ?? "").slice(isAddBtnNo ? addBtnNoPrefix.length : addBtnYesPrefix.length)
        : sourceNodeId;
    const sourceHandleForEdge: "failure" | "success" | "" = isAddBtnNo ? "failure" : isAddBtnYes ? "success" : "";

    if (parentNodeId) {
      const sourceNode = currentNodes.find((n) => n.id === parentNodeId);
      if (sourceNode) {
        startX = sourceNode.position.x;
        startY = sourceNode.position.y;
      }
    } else {
      const lastNode = currentNodes.reduce(
        (prev, curr) => {
          const prevY = prev?.position?.y ?? -Infinity;
          const currY = curr.position?.y ?? -Infinity;
          return currY > prevY ? curr : prev;
        },
        null as ApiNode | null
      );
      if (lastNode) {
        startX = lastNode.position.x;
        startY = lastNode.position.y + VERTICAL_SPACING;
      }
    }

    // Node IDs
    const hasLinkedInConditionId = `condition-haslinkedin-${timestamp}`;
    const connectedConditionId = `condition-connected-${timestamp}`;
    const sendMessageYesId = `action-sendmsg-yes-${timestamp}`;
    const sendConnectionRequestId = `action-sendconnreq-${timestamp}`;
    const connectionAcceptedConditionId = `condition-connaccepted-${timestamp}`;
    const sendMessageAfterAcceptId = `action-sendmsg-accept-${timestamp}`;

    const isCreatingNewTemplate = !selectedDripTemplate || currentNodes.length === 0;
    const nodesToUse = isCreatingNewTemplate ? [] : currentNodes;
    const edgesToUse = isCreatingNewTemplate ? [] : currentEdges;

    // Update dripTemplate with the new nodes and edges
    const blockDripNodes: TemplateDrip["nodes"] = [
      // 1. Has LinkedIn condition (entry)
      {
        id: hasLinkedInConditionId,
        node_type: "CONDITION",
        drip_node_id: "",
        channel: "LINKEDIN",
        step_type: "Condition Check",
        automation_mode: "AUTOMATED",
        template_config: { template_id: null },
        conditions: [
          {
            condition_type: "has_linkedin",
            field: "",
            operator: "is_true",
            expected_value: "",
            event_type: "",
          },
        ],
        position: { x: startX, y: startY },
        label: "Has LinkedIn",
        data: {},
      },
      // 2. Connected on LinkedIn condition (YES from Has LinkedIn)
      {
        id: connectedConditionId,
        node_type: "CONDITION",
        drip_node_id: "",
        channel: "LINKEDIN",
        step_type: "Condition Check",
        automation_mode: "AUTOMATED",
        template_config: { template_id: null },
        conditions: [
          {
            condition_type: "connected_on_linkedin",
            field: "",
            operator: "is_true",
            expected_value: "",
            event_type: "",
          },
        ],
        position: { x: startX, y: startY + VERTICAL_SPACING },
        label: "Connected on LinkedIn",
        data: {},
      },
      // 3. Send message (YES branch)
      {
        id: sendMessageYesId,
        node_type: "ACTION",
        drip_node_id: "",
        channel: "LINKEDIN",
        step_type: "LinkedIn Message",
        automation_mode: "AUTOMATED",
        template_config: templateId
          ? {
              template_id: templateId,
              variable_overrides: variableOverrides && variableOverrides.length > 0 ? variableOverrides : undefined,
            }
          : { template_id: null },
        conditions: [],
        position: { x: startX - HORIZONTAL_SPACING, y: startY + VERTICAL_SPACING * 2 },
        label: "Send message",
        data: {},
      },
      // 4. Send connection request (NO branch)
      {
        id: sendConnectionRequestId,
        node_type: "ACTION",
        drip_node_id: "",
        channel: "LINKEDIN",
        step_type: "LinkedIn Connection Request",
        automation_mode: "AUTOMATED",
        template_config: { template_id: null },
        conditions: [],
        position: { x: startX + HORIZONTAL_SPACING, y: startY + VERTICAL_SPACING * 2 },
        label: "Send connection request",
        data: {},
      },
      // 5. Connection accepted condition
      {
        id: connectionAcceptedConditionId,
        node_type: "CONDITION",
        drip_node_id: "",
        channel: "LINKEDIN",
        step_type: "Condition Check",
        automation_mode: "AUTOMATED",
        template_config: { template_id: null },
        conditions: [
          {
            condition_type: "connection_accepted",
            field: "",
            operator: "is_true",
            expected_value: "",
            event_type: "",
          },
        ],
        position: { x: startX + HORIZONTAL_SPACING, y: startY + VERTICAL_SPACING * 3 },
        label: "Connection accepted",
        data: {},
      },
      // 6. Send message after accept (YES branch)
      {
        id: sendMessageAfterAcceptId,
        node_type: "ACTION",
        drip_node_id: "",
        channel: "LINKEDIN",
        step_type: "LinkedIn Message",
        automation_mode: "AUTOMATED",
        template_config: templateId
          ? {
              template_id: templateId,
              variable_overrides: variableOverrides && variableOverrides.length > 0 ? variableOverrides : undefined,
            }
          : { template_id: null },
        conditions: [],
        position: { x: startX + HORIZONTAL_SPACING - HORIZONTAL_SPACING / 2, y: startY + VERTICAL_SPACING * 4 },
        label: "Send message",
        data: {},
      },
    ];

    const blockDripEdges: TemplateDrip["edges"] = [
      // Edge: Has LinkedIn → YES → Connected on LinkedIn
      {
        id: `edge-${hasLinkedInConditionId}-${connectedConditionId}`,
        source: hasLinkedInConditionId,
        target: connectedConditionId,
        source_handle: "success",
        target_handle: null,
        edge_type: "success",
        label: "YES",
        delay: { days: 0, hours: 0, minutes: 0 },
        animated: false,
      },
      // Edge: Connected condition → YES → Send message
      {
        id: `edge-${connectedConditionId}-${sendMessageYesId}`,
        source: connectedConditionId,
        target: sendMessageYesId,
        source_handle: "success",
        target_handle: null,
        edge_type: "success",
        label: "YES",
        delay: { days: 0, hours: 0, minutes: 0 },
        animated: false,
      },
      // Edge: Connected condition → NO → Send connection request
      {
        id: `edge-${connectedConditionId}-${sendConnectionRequestId}`,
        source: connectedConditionId,
        target: sendConnectionRequestId,
        source_handle: "failure",
        target_handle: null,
        edge_type: "failure",
        label: "NO",
        delay: { days: 0, hours: 0, minutes: 0 },
        animated: false,
      },
      // Edge: Send connection request → Connection accepted (wait 1 day)
      {
        id: `edge-${sendConnectionRequestId}-${connectionAcceptedConditionId}`,
        source: sendConnectionRequestId,
        target: connectionAcceptedConditionId,
        source_handle: null,
        target_handle: null,
        edge_type: "default",
        label: "Wait 1 day",
        delay: { days: 1, hours: 0, minutes: 0 },
        animated: false,
      },
      // Edge: Connection accepted → YES → Send message
      {
        id: `edge-${connectionAcceptedConditionId}-${sendMessageAfterAcceptId}`,
        source: connectionAcceptedConditionId,
        target: sendMessageAfterAcceptId,
        source_handle: "success",
        target_handle: null,
        edge_type: "success",
        label: "YES",
        delay: { days: 0, hours: 0, minutes: 0 },
        animated: false,
      },
    ];

    // Add edge from source/parent if exists (connects to Has LinkedIn, the entry of this block)
    const defaultDelay = { days: 0, hours: 0, minutes: 0 };
    if (parentNodeId) {
      const label = sourceHandleForEdge === "failure" ? "NO" : sourceHandleForEdge === "success" ? "YES" : "";
      blockDripEdges.unshift({
        id: `edge-${parentNodeId}-${hasLinkedInConditionId}`,
        source: parentNodeId,
        target: hasLinkedInConditionId,
        source_handle: sourceHandleForEdge || null,
        target_handle: null,
        edge_type:
          sourceHandleForEdge === "failure" ? "failure" : sourceHandleForEdge === "success" ? "success" : "default",
        label,
        delay: defaultDelay,
        animated: false,
      });
    } else {
      const lastNodeForDrip = currentNodes.reduce(
        (prev, curr) => {
          const prevY = prev?.position?.y ?? -Infinity;
          const currY = curr.position?.y ?? -Infinity;
          return currY > prevY ? curr : prev;
        },
        null as ApiNode | null
      );
      if (lastNodeForDrip) {
        blockDripEdges.unshift({
          id: `edge-${lastNodeForDrip.id}-${hasLinkedInConditionId}`,
          source: lastNodeForDrip.id,
          target: hasLinkedInConditionId,
          source_handle: null,
          target_handle: null,
          edge_type: "default",
          label: "",
          delay: defaultDelay,
          animated: false,
        });
      }
    }

    if (selectedDripTemplate) {
      const finalApiNodes: ApiNode[] = [...nodesToUse, ...blockDripNodes];
      const finalApiEdges: ApiEdge[] = [...edgesToUse, ...blockDripEdges];
      const layoutedNodes = calculateTreeLayout(finalApiNodes, finalApiEdges);
      const entryNodeId = selectedDripTemplate.entry_node_id || layoutedNodes[0]?.id || hasLinkedInConditionId;

      const updatedDripTemplate: TemplateDrip = {
        ...selectedDripTemplate,
        nodes: layoutedNodes,
        edges: finalApiEdges,
        entry_node_id: entryNodeId,
        channels: Array.from(new Set([...(selectedDripTemplate.channels || []), "LINKEDIN"])),
      };
      dispatch(setSelectedDripTemplate(updatedDripTemplate));
    }

    dispatch(setClickedAddButtonSourceId(null));
  };

  const handleSaveDrip = useCallback(async () => {
    if (!activeCompany?.id) {
      throw new Error("No active company selected");
    }

    const nodes: DripNode[] = (selectedDripTemplate?.nodes || []).map((apiNode) => {
      const dripNode: DripNode = {
        id: apiNode.id,
        position: apiNode.position,
        label: apiNode.label,
        node_type: apiNode.node_type,
        channel: apiNode.channel,
        step_type: apiNode.step_type,
        automation_mode: apiNode.automation_mode,
        template_config: apiNode.template_config || undefined,
        conditions: apiNode.conditions,
      };
      return dripNode;
    });
    const edges: DripEdge[] = (selectedDripTemplate?.edges || []).map((apiEdge) => {
      const dripEdge: DripEdge = {
        id: apiEdge.id,
        source: apiEdge.source,
        target: apiEdge.target,
        source_handle: apiEdge.source_handle || undefined,
        edge_type: apiEdge.edge_type,
        delay: apiEdge.delay,
        label: apiEdge.label,
      };
      return dripEdge;
    });

    if (nodes.length === 0) {
      throw new Error("No nodes to save. Please add at least one step to your sequence.");
    }

    try {
      if (mode === "create") {
        const finalName = selectedDripTemplate?.name || "";
        const finalDescription = selectedDripTemplate?.description || "";
        if (!finalName) {
          throw new Error("Template drip name is required. Please provide a name in the create dialog.");
        }
        if (!finalDescription) {
          throw new Error("Template drip description is required. Please provide a description in the create dialog.");
        }

        // Create new drip with the expected API format
        const newDrip: CreateDripRequest = {
          name: finalName,
          description: finalDescription,
          entry_node_id: selectedDripTemplate?.entry_node_id || "",
          channels: selectedDripTemplate?.channels || [],
          nodes,
          edges,
        };

        const createdDrip = await createDrip({
          companyId: activeCompany.id,
          drip: newDrip,
        }).unwrap();

        dispatch(setSelectedDripTemplate(createdDrip));

        await assignPlayTemplate({
          companyId: activeCompany.id,
          data: {
            play_id: playId,
            drip_id: createdDrip.id,
            drip_name: createdDrip.name || "",
          },
        }).unwrap();

        dispatch(setTemplateMode("edit"));
      } else if (mode === "edit" && selectedDripTemplate) {
        // Build the full drip with current nodes/edges (including variable_overrides)
        const dripToUpdate: TemplateDrip = {
          id: selectedDripTemplate.id,
          name: selectedDripTemplate.name,
          description: selectedDripTemplate.description,
          channels: selectedDripTemplate.channels ?? [],
          nodes: selectedDripTemplate.nodes.map((n: ApiNode) => ({
            id: n.id,
            node_type: n.node_type,
            drip_node_id: n.drip_node_id ?? n.id,
            channel: n.channel,
            step_type: n.step_type,
            automation_mode: n.automation_mode,
            template_config: n.template_config ?? { template_id: null },
            conditions: n.conditions ?? [],
            position: n.position,
            label: n.label,
            data: n.data ?? null,
          })),
          edges: selectedDripTemplate.edges.map((e: ApiEdge) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            source_handle: e.source_handle ?? null,
            target_handle: null,
            edge_type: e.edge_type,
            delay: {
              days: e.delay?.days ?? 0,
              hours: e.delay?.hours ?? 0,
              minutes: e.delay?.minutes ?? 0,
            },
            label: e.label,
            animated: e.animated ?? false,
          })),
          entry_node_id: selectedDripTemplate.entry_node_id ?? "",
        };

        await updateDrip({
          companyId: activeCompany.id,
          drip: dripToUpdate,
        }).unwrap();

        await assignPlayTemplate({
          companyId: activeCompany.id,
          data: {
            play_id: playId,
            drip_id: selectedDripTemplate.id,
            drip_name: selectedDripTemplate.name || "",
          },
        }).unwrap();

        dispatch(setTemplateMode("preview"));
      }
    } catch (error: unknown) {
      console.error("Failed to save drip:", error);
      let errorMessage = "Failed to save drip";
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "object" && error !== null) {
        const err = error as { data?: { message?: string }; message?: string };
        errorMessage = err.data?.message || err.message || errorMessage;
      }
      throw new Error(errorMessage);
    }
  }, [mode, activeCompany?.id, playId, selectedDripTemplate, createDrip, updateDrip, assignPlayTemplate, dispatch]);

  /** Saves drip to API for preview only (updateDrip), without calling drip mapping (assignPlayTemplate). Used when saving a variable in template drawer. */
  const handleSaveDripPreviewOnly = useCallback(async () => {
    if (!activeCompany?.id || mode !== "edit" || !selectedDripTemplate) return;

    const dripToUpdate: TemplateDrip = {
      id: selectedDripTemplate.id,
      name: selectedDripTemplate.name,
      description: selectedDripTemplate.description,
      channels: selectedDripTemplate.channels ?? [],
      nodes: selectedDripTemplate.nodes.map((n: ApiNode) => ({
        id: n.id,
        node_type: n.node_type,
        drip_node_id: n.drip_node_id ?? n.id,
        channel: n.channel,
        step_type: n.step_type,
        automation_mode: n.automation_mode,
        template_config: n.template_config ?? { template_id: null },
        conditions: n.conditions ?? [],
        position: n.position,
        label: n.label,
        data: n.data ?? null,
      })),
      edges: selectedDripTemplate.edges.map((e: ApiEdge) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        source_handle: e.source_handle ?? null,
        target_handle: null,
        edge_type: e.edge_type,
        delay: {
          days: e.delay?.days ?? 0,
          hours: e.delay?.hours ?? 0,
          minutes: e.delay?.minutes ?? 0,
        },
        label: e.label,
        animated: e.animated ?? false,
      })),
      entry_node_id: selectedDripTemplate.entry_node_id ?? "",
    };

    await updateDrip({
      companyId: activeCompany.id,
      drip: dripToUpdate,
    }).unwrap();
    // Do not switch to preview or redirect; stay on current page/view
  }, [mode, activeCompany?.id, selectedDripTemplate, updateDrip]);

  // Listen for saveDripOnNext event to save drip when clicking next step
  useEffect(() => {
    const handleSaveDripOnNext = async (event: Event) => {
      const customEvent = event as CustomEvent<{ resolve: () => void; reject: (error: unknown) => void }>;
      if (!customEvent.detail || !customEvent.detail.resolve || !customEvent.detail.reject) {
        console.error("Invalid saveDripOnNext event - missing resolve/reject");
        return;
      }

      const { resolve, reject } = customEvent.detail;

      try {
        await handleSaveDrip();
        lastSavedSnapshotRef.current = getTemplateSnapshot(selectedDripTemplate);
        onDirtyChange?.(false);
        resolve();
      } catch (error: unknown) {
        console.error("Error in saveDripOnNext handler:", error);
        // Extract meaningful error message
        let errorMessage = "Failed to save drip";
        if (error instanceof Error) {
          errorMessage = error.message;
        } else if (typeof error === "object" && error !== null) {
          const err = error as { data?: { message?: string }; message?: string };
          errorMessage = err.message || err.data?.message || errorMessage;
        }
        reject(new Error(errorMessage));
      }
    };

    window.addEventListener("saveDripOnNext", handleSaveDripOnNext);
    return () => {
      window.removeEventListener("saveDripOnNext", handleSaveDripOnNext);
    };
  }, [handleSaveDrip, getTemplateSnapshot, selectedDripTemplate, onDirtyChange]);

  const headerTitle = selectedDripTemplate?.name ?? "Outreach Sequence";
  const getStartedHint =
    "Select or create a template in the dropdown above to start building your outreach sequence. Once assigned, you can configure your sequence and review it before going live.";
  const headerDescription =
    selectedDripTemplate?.description ?? (mode === "create" && !selectedDripTemplate ? getStartedHint : null);
  const isHeaderDescriptionHint = headerDescription === getStartedHint;
  const headerDescriptionClassName = [
    Styles.headerTitleBarDescription,
    isHeaderDescriptionHint ? Styles.headerTitleBarDescriptionHint : null,
  ]
    .filter(Boolean)
    .join(" ");
  const headerTitleBarClassName = [
    Styles.headerTitleBar,
    isHeaderDescriptionHint ? Styles.headerTitleBarWithHint : null,
  ]
    .filter(Boolean)
    .join(" ");
  const headerBgImage = selectedDripTemplate?.name ? getTemplateCardBackground(selectedDripTemplate.name) : null;
  const headerClassName = [Styles.header, headerBgImage ? Styles.headerWithBg : null].filter(Boolean).join(" ");

  const isDrawerOpen = Boolean(openTemplateSelectionModal && selectedNodeForModal);
  const rootClassName = isDrawerOpen ? Styles.sequenceEditorWithDrawer : Styles.sequenceEditor;

  return (
    <div className={rootClassName}>
      {/* Left: header + visualizer (shrinks when drawer open) */}
      <div className={Styles.sequenceEditorMain}>
        {/* Header: title bar with AI orb + active sequence name (left), channel statuses + preview badge (right) */}
        <header
          className={headerClassName}
          style={headerBgImage ? ({ "--header-bg-image": headerBgImage } as React.CSSProperties) : undefined}
        >
          <div className={Styles.headerLeft}>
            <div className={headerTitleBarClassName}>
              <div className={Styles.headerTitleBarLottieWrapper}>
                <AnimatedOrb
                  templateName={selectedDripTemplate?.name || undefined}
                  className={Styles.headerTitleBarLottieFallback}
                  size="100%"
                />
              </div>
              <div className={Styles.headerTitleBarText}>
                <div className={Styles.headerTitleBarTitleRow}>
                  <span className={Styles.headerTitleBarLabel} title={headerTitle}>
                    {headerTitle}
                  </span>
                  {playDripMappingCreatedLabel && (
                    <span className={Styles.headerTitleBarCreated} title={`Created ${playDripMappingCreatedLabel}`}>
                      Launched {playDripMappingCreatedLabel}
                    </span>
                  )}
                </div>
                {headerDescription && (
                  <span className={headerDescriptionClassName} title={headerDescription}>
                    {headerDescription}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className={Styles.headerRight}>
            {showLaunchCampaign && (
              <button
                type="button"
                className={Styles.launchCampaignButton}
                onClick={onLaunchCampaign}
                title="Launch campaign"
                aria-label="Launch campaign"
              >
                <Rocket size={14} className={Styles.launchCampaignButtonIcon} />
                <span className={Styles.launchCampaignButtonLabel}>Launch Campaign</span>
              </button>
            )}
            {!isDrawerOpen && campaignStatusKnown && (
              <button
                type="button"
                className={Styles.pauseResumeButton}
                onClick={handlePauseResumeClick}
                disabled={isUpdatingCampaignStatus}
                title={displayIsActive ? "Pause campaign" : "Resume campaign"}
                aria-label={displayIsActive ? "Pause campaign" : "Resume campaign"}
              >
                {displayIsActive ? (
                  <Pause size={14} className={Styles.pauseResumeButtonIcon} />
                ) : (
                  <Play size={14} className={Styles.pauseResumeButtonIcon} />
                )}
                <span className={Styles.pauseResumeButtonLabel}>{displayIsActive ? "Pause" : "Resume"}</span>
              </button>
            )}
            {!isDrawerOpen && selectedDripTemplate && onOpenEditSequence && (
              <button
                type="button"
                className={Styles.editTemplateButton}
                onClick={onOpenEditSequence}
                title="Edit sequence"
                aria-label="Edit sequence"
              >
                <Pencil size={14} className={Styles.editTemplateButtonIcon} />
                <span className={Styles.editTemplateButtonLabel}>Edit sequence</span>
              </button>
            )}
            {/* {mode === "preview" && selectedDripTemplate && (
            <EditSummaryBadge nodes={nodes} edges={edges} dripTemplate={selectedDripTemplate} />
          )} */}
          </div>
        </header>

        {/* Main Content - Full Width Visualizer */}
        <div className={Styles.mainContent}>
          <div className={Styles.visualizerPanel} ref={visualizerPanelRef}>
            {isResolvingSequence ? (
              <div className={Styles.emptyVisualizer}>
                <ContentShimmer variant="generic" rows={5} ariaLabel="Loading sequence" />
              </div>
            ) : mode === "create" && !selectedDripTemplate ? (
              <div className={Styles.emptyVisualizer}>
                <div className={Styles.emptyStateOptions}>
                  <p className={Styles.emptyStateOptionsHeading}>Create a sequence</p>
                  <p className={Styles.emptyStateOptionsSubtext}>
                    Start with a template or build your own from scratch.
                  </p>
                  <div className={Styles.emptyStateOptionsGrid}>
                    <button
                      type="button"
                      className={Styles.emptyStateOptionCard}
                      onClick={() => {
                        if (onSelectTemplates) {
                          onSelectTemplates();
                        } else {
                          onOpenSetupSheet?.();
                        }
                      }}
                      aria-label="Use a sequence template"
                    >
                      <div className={Styles.emptyStateOptionIconWrapper}>
                        <img src={TemplateIcon} alt="" className={Styles.emptyStateOptionIcon} />
                      </div>
                      <div className={Styles.emptyStateOptionBody}>
                        <span className={Styles.emptyStateOptionTitle}>Use curated</span>
                        <span className={Styles.emptyStateOptionDescription}>
                          Start with one of our sequence templates.
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      className={Styles.emptyStateOptionCard}
                      onClick={handleCreateNewTemplate}
                      aria-label="Create new drip from scratch"
                    >
                      <div className={Styles.emptyStateOptionIconWrapper}>
                        <img src={FromScratchIcon} alt="" className={Styles.emptyStateOptionIcon} />
                      </div>
                      <div className={Styles.emptyStateOptionBody}>
                        <span className={Styles.emptyStateOptionTitle}>From scratch</span>
                        <span className={Styles.emptyStateOptionDescription}>Create a new sequence from scratch.</span>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : selectedDripTemplate && selectedDripTemplate.nodes.length > 0 ? (
              // Pass playId and companyId so action nodes can show cached preview snippet when user has generated in the drawer.
              <PlayPreviewProvider playId={playId} companyId={activeCompany?.id ?? ""}>
                <TemplateNode onSave={onSave} isSaving={isSaving} />
              </PlayPreviewProvider>
            ) : (
              <div className={Styles.emptyVisualizer}>
                <div className={Styles.emptyContent}>
                  <p className={Styles.setupCtaText}>Add your first step to this sequence.</p>
                  <button
                    className={Styles.primaryButton}
                    onClick={() => dispatch(setIsActionSelectionModalOpen(true))}
                    type="button"
                  >
                    Add first step
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Drawer slot — sibling of main content, beside header+visualizer when open */}
      {isDrawerOpen && (
        <div
          ref={(el) => {
            (drawerSlotRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
            setDrawerSlotReady(Boolean(el));
          }}
          className={Styles.drawerSlot}
        />
      )}

      {openTemplateSelectionModal && dripTemplates && (!selectedNodeForModal || drawerSlotReady) && (
        <TemplateSelectEditModal
          key={`node-edit-${selectedNodeForModal?.id ?? "open"}`}
          isOpen={openTemplateSelectionModal}
          templates={dripTemplates}
          currentTemplateId={currentTemplateId}
          onClose={() => dispatch(setOpenTemplateSelectionModal(false))}
          mode="change"
          playId={playId}
          containerRef={drawerSlotRef}
          inlineLayout
          onPersistDrip={handleSaveDripPreviewOnly}
        />
      )}

      <CreateTemplateDripModal
        isOpen={isCreateTemplateDripModalOpen}
        onClose={() => {
          setIsCreateTemplateDripModalOpen(false);
          dispatch(setTemplateMode("edit"));
          onCreateTemplateModalClosed?.();
        }}
        onNext={handleTemplateDripNameNext}
      />

      <ActionSelectionModal
        isOpen={isActionSelectionModalOpen}
        onClose={() => {
          dispatch(setIsActionSelectionModalOpen(false));
        }}
        templateName={selectedDripTemplate?.name || ""}
        onSelectAction={handleActionSelect}
        onSelectBlock={handleBlockSelect}
      />

      {selectedAction && (
        <TemplateSelectEditModal
          isOpen={isActionTemplateSelectionModalOpen}
          onClose={() => {
            setIsActionTemplateSelectionModalOpen(false);
            setSelectedAction(null);
          }}
          action={selectedAction.action}
          channel={selectedAction.channel}
          templateName={selectedDripTemplate?.name || ""}
          onSelectTemplate={handleTemplateSelect}
          mode="select"
          playId={playId}
        />
      )}

      {pendingBlockData && (
        <TemplateSelectEditModal
          isOpen={isBlockTemplateSelectionModalOpen}
          onClose={() => {
            setIsBlockTemplateSelectionModalOpen(false);
            setPendingBlockData(null);
          }}
          action="Send message"
          channel="LinkedIn"
          templateName={selectedDripTemplate?.name || ""}
          onSelectTemplate={handleBlockTemplateSelect}
          mode="select"
          playId={playId}
        />
      )}

      <Dialog open={isPauseResumeDialogOpen} onOpenChange={(open) => !open && handlePauseResumeDialogClose()}>
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle icon={<AlertTriangle size={24} />}>{pauseResumeDialogTitle}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <DialogDescription id="pause-resume-dialog-description">{pauseResumeDialogDescription}</DialogDescription>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={handlePauseResumeDialogClose} disabled={isUpdatingCampaignStatus}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmPauseResume} loading={isUpdatingCampaignStatus}>
              {isPauseAction ? "Pause campaign" : "Resume campaign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DelayInputModal
        isOpen={isDelayInputModalOpen}
        onClose={() => {
          setIsDelayInputModalOpen(false);
          setPendingNodeData(null);
        }}
        onConfirm={(days: number) => {
          setIsDelayInputModalOpen(false);
          if (pendingNodeData) {
            addNodeToDripTemplate(
              pendingNodeData.action,
              pendingNodeData.channel,
              pendingNodeData.isCondition ? "CONDITION" : "ACTION",
              pendingNodeData.templateId,
              days,
              pendingNodeData.variableOverrides,
              pendingNodeData.sourceNodeId,
              pendingNodeData.edgeType ?? "default"
            );
            setPendingNodeData(null);
            setSelectedAction(null);
            dispatch(setClickedAddButtonSourceId(null));
            dispatch(setClickedAddButtonEdgeType(null));
          }
        }}
      />
    </div>
  );
};

export default SequenceEditor;
