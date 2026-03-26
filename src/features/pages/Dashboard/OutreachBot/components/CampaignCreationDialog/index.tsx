import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { X, ArrowRight, Check, Trash2 } from "lucide-react";

import ModalWrapper from "@app/components/Modal";
import ReceptoLogo from "@assets/icons/new/recepto-letter.svg";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import {
  useFetchTemplateDripQuery,
  useFetchDripTemplateQuery,
  useFetchOutreachConfigsQuery,
  useUpdatePlayOutreachConfigAssignmentsMutation,
  useAssignPlayTemplateDripMutation,
  useDeletePlayTemplateDripMutation,
  useCreateDripMutation,
  useGetPlayTemplateDripMappingsQuery,
  TemplateDrip,
  type PlayTemplateDripMapping,
  type DripPreviewGeneratedTemplate,
  type VariableOverride,
  useFetchOutreachConfigAssignToPlayQuery,
  useStartDripPreviewStreamMutation,
} from "@services/api/backend";
import { useFetchOutboxProspectsQuery } from "@services/api/backend/unibox";
import { useSSE } from "@app/services/sse/tools";
import AnimatedOrb from "@app/components/AnimatedOrb";
import Tooltip from "@app/components/Tooltip";
import { getTemplateCardBackground } from "@utils/template-card-backgrounds";
import IconMail from "@app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@app/assets/images/template_module/phonelogo.svg";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getPlayColorScheme } from "@utils/color-scheme";
import Styles from "./index.module.scss";
import { useGetCompanyPlaysQuery } from "@services/api";
import { useEscapeKey } from "@app/hooks/use-escape-key";
import { useEmailDraftConfigs } from "@app/hooks/use-email-draft-configs";
import { useLinkedInDraftConfigs } from "@app/hooks/use-linkedin-draft-configs";

import {
  STEP_KEYS,
  SIDEBAR_STEPS,
  SIDEBAR_STEPS_EDIT,
  SIDEBAR_STEPS_COPY_FROM_PLAY,
  COPILOT_TIP_BY_STEP,
  COPILOT_TIP_BY_STEP_EDIT,
  DEFAULT_COPILOT_TIP,
  DEFAULT_COPILOT_TIP_EDIT,
  LEAD_TABLE_PAGE_SIZE,
  CATEGORY_OTHER,
} from "./constants";
import type { CampaignCreationDialogProps, StepKey } from "./types";
import { buildCreateDripRequestFromTemplate, buildCloneDripRequest } from "./utils";
import { SelectPlaysStep } from "./steps/SelectPlaysStep";
import { SelectSequenceStepCopyFromPlay, SelectSequenceStepTemplateLibrary } from "./steps/SelectSequenceStep";
import { MessageGenerationStep } from "./steps/MessageGenerationStep";
import { RequiredInputsStep } from "./steps/RequiredInputsStep";
import { LeadTimelineStep } from "./steps/LeadTimelineStep";
import { SelectOutreachProfileStep } from "./steps/SelectOutreachProfileStep";
import { SequenceReviewStep } from "./steps/SequenceReviewStep";

const STEP_KEYS_SINGLE_PLAY: StepKey[] = [
  "select_sequence",
  "message_generation",
  "required_inputs",
  "lead_timeline",
  "select_outreach_profile",
  "sequence_review",
];

const STEP_KEYS_MULTI_PLAY: StepKey[] = [...STEP_KEYS];

const CampaignCreationDialog: React.FC<CampaignCreationDialogProps> = ({
  isOpen,
  onClose,
  playId,
  mode = "create",
  initialDripId,
  initialDrip,
  initialStep = "select_sequence",
  sourceType = "template_library",
  selectedCompanyId,
  enablePlaySelection = false,
}) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = selectedCompanyId ?? activeCompany?.id ?? "";
  const isMultiPlayMode = enablePlaySelection && !playId;

  const [currentStep, setCurrentStep] = useState<StepKey>(isMultiPlayMode ? "select_plays" : "select_sequence");
  const [selectedDrip, setSelectedDrip] = useState<TemplateDrip | null>(null);
  const [selectedMapping, setSelectedMapping] = useState<PlayTemplateDripMapping | null>(null);
  const [messagingReviewCardIndex, setMessagingReviewCardIndex] = useState(0);
  const [editedVariablesByTemplateId, setEditedVariablesByTemplateId] = useState<
    Record<string, Record<string, string>>
  >({});
  const [leadTimelineMode, setLeadTimelineMode] = useState<"last_14_days" | "no_leads">("no_leads");
  const [includeLeadsAddedFromHereOn] = useState(true);
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>([]);
  const [leadTablePage, setLeadTablePage] = useState(1);
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [showRemoveConfirmation, setShowRemoveConfirmation] = useState(false);
  const [selectedPlayIds, setSelectedPlayIds] = useState<string[]>([]);
  const [newVersionFilter, setNewVersionFilter] = useState<string>("all");

  useEscapeKey(isOpen && showRemoveConfirmation, () => setShowRemoveConfirmation(false));
  useEscapeKey(isOpen && !showRemoveConfirmation, onClose);

  const stepKeys: StepKey[] = useMemo(() => {
    if (isMultiPlayMode) {
      return STEP_KEYS_MULTI_PLAY;
    }
    return STEP_KEYS_SINGLE_PLAY;
  }, [isMultiPlayMode]);

  const getChannelIcon = useCallback((channel: string) => {
    const c = channel?.toLowerCase() ?? "";
    if (c.includes("linkedin")) return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.channelIcon} />;
    if (c.includes("email") || c.includes("mail"))
      return <img src={IconMail} alt="Email" className={Styles.channelIcon} />;
    if (c.includes("phone") || c.includes("call"))
      return <img src={IconPhone} alt="Phone" className={Styles.channelIcon} />;
    return null;
  }, []);

  const effectiveInitialStep: StepKey = initialStep ?? "select_sequence";

  useEffect(() => {
    if (!isOpen) return;
    if (isMultiPlayMode) {
      setCurrentStep("select_plays");
      setSelectedPlayIds([]);
    } else {
      setCurrentStep(effectiveInitialStep);
    }
    if (sourceType === "copy_from_play") {
      setSelectedMapping(null);
    }
  }, [isOpen, effectiveInitialStep, sourceType, isMultiPlayMode]);

  const { data: outboxData } = useFetchOutboxProspectsQuery(
    {
      companyId: companyId || undefined,
      play_id: playId,
      page: leadTablePage,
      limit: LEAD_TABLE_PAGE_SIZE,
    },
    { skip: !companyId || !playId }
  );

  const leadContacts = outboxData?.data ?? [];
  const totalLeadPages = outboxData?.metadata?.total_page ?? 1;
  const totalLeadCount = outboxData?.metadata?.total ?? 0;

  const currentPageLeadIdsKey = useMemo(() => leadContacts.map((c) => c.id).join(","), [leadContacts]);
  useEffect(() => {
    if (leadContacts.length > 0) {
      const ids = leadContacts.map((c) => c.id);
      setSelectedLeadIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [currentPageLeadIdsKey]);

  const { data: playsData } = useGetCompanyPlaysQuery(
    { companyId },
    { skip: !companyId || (!playId && !isMultiPlayMode) }
  );

  const isAllOnPageSelected = leadContacts.length > 0 && leadContacts.every((c) => selectedLeadIds.has(c.id));
  const toggleSelectAllOnPage = useCallback(() => {
    if (isAllOnPageSelected) {
      setSelectedLeadIds((prev) => {
        const next = new Set(prev);
        leadContacts.forEach((c) => next.delete(c.id));
        return next;
      });
    } else {
      setSelectedLeadIds((prev) => {
        const next = new Set(prev);
        leadContacts.forEach((c) => next.add(c.id));
        return next;
      });
    }
  }, [isAllOnPageSelected, leadContacts]);
  const toggleLeadSelection = useCallback((id: string) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const formatLeadAddedDate = useCallback((dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
    } catch {
      return "—";
    }
  }, []);

  const isLeadTimelinePeriodValid = true;

  const playIdForDrips = playId ?? selectedPlayIds[0];
  const shouldFetchDrips = companyId && (sourceType === "copy_from_play" || playIdForDrips != null);
  const { data: dripTemplates = [], isLoading: isLoadingTemplates } = useFetchTemplateDripQuery(
    { companyId },
    { skip: !shouldFetchDrips }
  );

  /** New version cards from API; category null → Other */
  const newVersionCards = useMemo(() => {
    return dripTemplates.map((drip) => ({
      drip,
      id: drip.id,
      title: drip.name,
      description:
        drip.is_recommended && drip.recommendation_reasoning ? drip.recommendation_reasoning : (drip.description ?? ""),
      category: drip.category ?? CATEGORY_OTHER,
      aiRecommended: drip.is_recommended === true,
      recommendationReasoning: drip.is_recommended ? (drip.recommendation_reasoning ?? null) : null,
      inUse: mode === "edit" && initialDripId != null && drip.id === initialDripId,
      channels: drip.channels ?? [],
    }));
  }, [dripTemplates, mode, initialDripId]);

  /** Unique categories from API data, sorted (Other last) */
  const newVersionCategories = useMemo(() => {
    const set = new Set(newVersionCards.map((c) => c.category));
    const list = Array.from(set).sort((a, b) =>
      a === CATEGORY_OTHER ? 1 : b === CATEGORY_OTHER ? -1 : a.localeCompare(b)
    );
    return list;
  }, [newVersionCards]);

  const { data: playDripMappings = [] } = useGetPlayTemplateDripMappingsQuery(
    { companyId },
    { skip: !companyId || (sourceType !== "copy_from_play" && !isMultiPlayMode) }
  );

  const eligibleCopyMappings = useMemo(() => {
    if (sourceType !== "copy_from_play" || !playId) return [];
    return playDripMappings.filter(
      (m): m is PlayTemplateDripMapping & { drip_id: string } => m.drip_id != null && m.play?.id !== playId
    );
  }, [sourceType, playId, playDripMappings]);

  const eligiblePlaysForMultiSelect = useMemo(() => {
    if (!isMultiPlayMode || !playsData) return [];
    const playIdsWithDrip = new Set(
      playDripMappings.filter((m) => m.drip_id != null && m.play?.id).map((m) => m.play?.id as string)
    );
    const cards: {
      id: string;
      title: string;
      description: string;
      decisionMakers: number;
      emailsSent: number;
      linkedinsSent: number;
    }[] = [];

    playsData.forEach((play) => {
      play.instances
        .filter((instance) => instance.is_active)
        .forEach((instance) => {
          if (playIdsWithDrip.has(instance.id)) return;
          const mapping = playDripMappings.find((m) => m.play?.id === instance.id);
          cards.push({
            id: instance.id,
            title: instance.title || play.title || "Untitled play",
            description: instance.description || play.description || "",
            decisionMakers: mapping?.decision_makers ?? 0,
            emailsSent: mapping?.emails_sent ?? 0,
            linkedinsSent: mapping?.linkedins_sent ?? 0,
          });
        });
    });

    cards.sort((a, b) => a.title.localeCompare(b.title));
    return cards;
  }, [isMultiPlayMode, playsData, playDripMappings]);

  const selectedPlaysList = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      Icon: ReturnType<typeof getIconForPlay>;
      playColor: ReturnType<typeof getPlayColorScheme>;
    }> = [];
    if (!playsData) return list;

    if (playId) {
      for (const play of playsData) {
        const instance = play.instances?.find((inst) => inst.id === playId);
        if (instance) {
          const title = instance.title || play.title || "Untitled play";
          list.push({
            id: instance.id,
            title,
            Icon: getIconForPlay(title),
            playColor: getPlayColorScheme(instance.id),
          });
          return list;
        }
      }
    } else if (isMultiPlayMode && selectedPlayIds.length > 0) {
      for (const id of selectedPlayIds) {
        let found = false;
        for (const play of playsData) {
          const instance = play.instances?.find((inst) => inst.id === id);
          if (instance) {
            const title = instance.title || play.title || "Untitled play";
            list.push({
              id: instance.id,
              title,
              Icon: getIconForPlay(title),
              playColor: getPlayColorScheme(instance.id),
            });
            found = true;
            break;
          }
        }
        if (!found) {
          list.push({
            id,
            title: "Untitled play",
            Icon: getIconForPlay("Untitled play"),
            playColor: getPlayColorScheme(id),
          });
        }
      }
    }
    return list;
  }, [playId, isMultiPlayMode, selectedPlayIds, playsData]);

  const headerPlayInfo = useMemo((): {
    label: string;
    plays: Array<{
      Icon: ReturnType<typeof getIconForPlay>;
      playColor: ReturnType<typeof getPlayColorScheme>;
    }>;
  } | null => {
    if (selectedPlaysList.length === 0) return null;
    const maxIcons = 3;
    const plays = selectedPlaysList.slice(0, maxIcons).map((p) => ({ Icon: p.Icon, playColor: p.playColor }));
    const firstTitle = selectedPlaysList[0].title;
    const label = selectedPlaysList.length === 1 ? firstTitle : `${firstTitle} +${selectedPlaysList.length - 1}`;
    return { label, plays };
  }, [selectedPlaysList]);

  const [createDrip, { isLoading: isCloning }] = useCreateDripMutation();

  // Pre-select template when opening in edit mode with initialDripId or initialDrip
  useEffect(() => {
    if (!isOpen || mode !== "edit") return;
    if (initialDrip) {
      setSelectedDrip(initialDrip);
      return;
    }
    if (!initialDripId || dripTemplates.length === 0) return;
    const initial = dripTemplates.find((d) => d.id === initialDripId);
    if (initial) setSelectedDrip(initial);
  }, [isOpen, mode, initialDripId, initialDrip, dripTemplates]);

  const { data: messageTemplates = [] } = useFetchDripTemplateQuery(
    { companyId: companyId || undefined },
    { skip: !companyId }
  );
  const { data: profiles, isLoading: isLoadingProfiles } = useFetchOutreachConfigsQuery(
    { companyId },
    { skip: !companyId }
  );

  const profileConfigIds = useMemo(() => profiles?.map((p) => p.id) ?? [], [profiles]);
  const { platformConnectedByConfigId: emailPlatformConnected, emailsByConfigId } =
    useEmailDraftConfigs(profileConfigIds);
  const { platformConnectedByConfigId: linkedInPlatformConnected, premiumStatusByConfigId } = useLinkedInDraftConfigs(
    profileConfigIds,
    "",
    null
  );

  const { data: profilesAssignToPlay } = useFetchOutreachConfigAssignToPlayQuery(
    { companyId, playId: playId ?? "" },
    { skip: !playId }
  );

  const [updatePlayOutreachConfigAssignments, { isLoading: isAssigningProfiles }] =
    useUpdatePlayOutreachConfigAssignmentsMutation();

  const [assignPlayTemplateDrip, { isLoading: isLaunching }] = useAssignPlayTemplateDripMutation();
  const [deletePlayTemplateDrip, { isLoading: isRemovingSequence }] = useDeletePlayTemplateDripMutation();

  const handleLaunch = useCallback(async () => {
    if (!selectedDrip) return;
    const targetPlayIds =
      isMultiPlayMode && selectedPlayIds.length > 0 && !playId ? selectedPlayIds : playId ? [playId] : [];
    if (targetPlayIds.length === 0) return;

    let dripToAssign = selectedDrip;
    const isUnsavedTemplate = !dripTemplates.some((d) => d.id === selectedDrip.id);

    if (isUnsavedTemplate && selectedDrip.nodes?.length) {
      try {
        const createRequest = buildCreateDripRequestFromTemplate(selectedDrip);
        dripToAssign = await createDrip({
          companyId,
          drip: createRequest,
        }).unwrap();
      } catch (err) {
        let errorMessage = "Failed to save sequence before launch. Please try again.";
        if (err && typeof err === "object") {
          const e = err as { data?: unknown; message?: string };
          if (typeof e.data === "string") errorMessage = e.data;
          else if (e.data && typeof e.data === "object" && e.data !== null && "message" in e.data)
            errorMessage = String((e.data as { message?: string }).message || errorMessage);
          else if (typeof e.message === "string") errorMessage = e.message;
        }
        showToast.error(errorMessage, "Save failed", { duration: 5000 });
        return;
      }
    }

    try {
      await Promise.all(
        targetPlayIds.map((id) =>
          assignPlayTemplateDrip({
            companyId,
            data: {
              play_id: id,
              drip_id: dripToAssign.id,
              drip_name: dripToAssign.name,
            },
          }).unwrap()
        )
      );
      const launchedCount = targetPlayIds.length;
      showToast.success(
        launchedCount > 1
          ? `"${selectedDrip.name}" has been launched for ${launchedCount} plays.`
          : `"${selectedDrip.name}" has been launched successfully.`,
        "Campaign launched",
        {
          duration: 4000,
        }
      );
      onClose();
    } catch (err) {
      let errorMessage = "Failed to launch campaign. Please try again.";
      if (err && typeof err === "object") {
        const e = err as { data?: unknown; message?: string };
        if (typeof e.data === "string") errorMessage = e.data;
        else if (e.data && typeof e.data === "object" && e.data !== null && "message" in e.data)
          errorMessage = String((e.data as { message?: string }).message || errorMessage);
        else if (typeof e.message === "string") errorMessage = e.message;
      }
      showToast.error(errorMessage, "Launch failed", { duration: 5000 });
    }
  }, [
    assignPlayTemplateDrip,
    companyId,
    createDrip,
    dripTemplates,
    isMultiPlayMode,
    onClose,
    playId,
    selectedDrip,
    selectedPlayIds,
  ]);

  const handleRemoveSequence = useCallback(async () => {
    if (!playId) return;
    try {
      await deletePlayTemplateDrip({ play_id: playId }).unwrap();
      setShowRemoveConfirmation(false);
      onClose();
      showToast.success("Sequence has been removed from this campaign.", "Sequence removed", { duration: 4000 });
    } catch (err) {
      setShowRemoveConfirmation(false);
      let errorMessage = "Failed to remove sequence. Please try again.";
      if (err && typeof err === "object") {
        const e = err as { data?: unknown; message?: string };
        if (typeof e.data === "string") errorMessage = e.data;
        else if (e.data && typeof e.data === "object" && e.data !== null && "message" in e.data)
          errorMessage = String((e.data as { message?: string }).message || errorMessage);
        else if (typeof e.message === "string") errorMessage = e.message;
      }
      showToast.error(errorMessage, "Remove failed", { duration: 5000 });
    }
  }, [playId, deletePlayTemplateDrip, onClose]);

  const [startDripPreviewStream] = useStartDripPreviewStreamMutation();
  const [generatedTemplatesByPlayId, setGeneratedTemplatesByPlayId] = useState<
    Record<string, DripPreviewGeneratedTemplate[]>
  >({});
  const [dripPreviewLeadPayloadByPlayId, setDripPreviewLeadPayloadByPlayId] = useState<
    Record<string, DripPreviewStreamResponse["payload"]>
  >({});
  const [isGeneratingByPlayId, setIsGeneratingByPlayId] = useState<Record<string, boolean>>({});
  const jobIdToPlayIdRef = useRef<Record<string, string>>({});

  const [messagingReviewActivePlayIndex, setMessagingReviewActivePlayIndex] = useState(0);
  const [hasUserSelectedPlay, setHasUserSelectedPlay] = useState(false);

  const dripPreviewEvent = useSSE<{ job_id: string; type: string; payload?: DripPreviewGeneratedTemplate } | null>(
    "drip_preview",
    null,
    {
      parser: (data) => JSON.parse(data),
    }
  );

  const expectedActionNodes = useMemo(() => {
    if (!selectedDrip?.nodes) return [];
    return selectedDrip.nodes
      .filter((n) => n.node_type === "ACTION" && n.template_config?.template_id)
      .map((n) => ({
        id: n.id,
        label: n.label,
        channel: n.channel,
        step_type: n.step_type,
        template_id: n.template_config?.template_id ?? "",
      }));
  }, [selectedDrip]);

  const expectedActionNodesCount = expectedActionNodes.length;

  const uniqueTemplateEntries = useMemo(() => {
    const byTemplate = new Map<string, { nodeIds: string[]; firstNode: (typeof expectedActionNodes)[number] }>();
    for (const node of expectedActionNodes) {
      const existing = byTemplate.get(node.template_id);
      if (existing) {
        existing.nodeIds.push(node.id);
      } else {
        byTemplate.set(node.template_id, { nodeIds: [node.id], firstNode: node });
      }
    }
    const seen = new Set<string>();
    const result: Array<{
      templateId: string;
      templateName: string;
      channel: string;
      stepType: string;
      nodeIds: string[];
      count: number;
    }> = [];
    for (const node of expectedActionNodes) {
      if (seen.has(node.template_id)) continue;
      seen.add(node.template_id);
      const entry = byTemplate.get(node.template_id);
      if (!entry) continue;
      const templateName = messageTemplates.find((t) => t.id === node.template_id)?.title ?? node.label ?? "Message";
      result.push({
        templateId: node.template_id,
        templateName,
        channel: entry.firstNode.channel,
        stepType: entry.firstNode.step_type,
        nodeIds: entry.nodeIds,
        count: entry.nodeIds.length,
      });
    }
    return result;
  }, [expectedActionNodes, messageTemplates]);

  const activePlayId = useMemo(() => {
    if (playId) return playId;
    const list = selectedPlaysList;
    const idx = Math.min(messagingReviewActivePlayIndex, Math.max(0, list.length - 1));
    return list[idx]?.id ?? selectedPlayIds[0] ?? null;
  }, [playId, selectedPlaysList, messagingReviewActivePlayIndex, selectedPlayIds]);

  const generatedNodeIds = useMemo(() => {
    const templates = generatedTemplatesByPlayId[activePlayId ?? ""] ?? [];
    return new Set(templates.map((t) => t.node_id));
  }, [generatedTemplatesByPlayId, activePlayId]);

  useEffect(() => {
    setMessagingReviewActivePlayIndex((prev) => Math.min(prev, Math.max(0, selectedPlaysList.length - 1)));
  }, [selectedPlaysList.length]);

  useEffect(() => {
    if (
      (currentStep === "message_generation" || currentStep === "required_inputs") &&
      selectedPlaysList.length === 1 &&
      expectedActionNodesCount > 0
    ) {
      setHasUserSelectedPlay(true);
    }
  }, [currentStep, selectedPlaysList.length, expectedActionNodesCount]);

  useEffect(() => {
    setGeneratedTemplatesByPlayId({});
    setDripPreviewLeadPayloadByPlayId({});
    setIsGeneratingByPlayId({});
    setHasUserSelectedPlay(false);
    jobIdToPlayIdRef.current = {};
  }, [selectedDrip?.id]);

  useEffect(() => {
    if (!dripPreviewEvent) return;
    const playIdForJob = jobIdToPlayIdRef.current[dripPreviewEvent.job_id];
    if (!playIdForJob) return;

    if (dripPreviewEvent.type === "node_done" && dripPreviewEvent.payload) {
      setGeneratedTemplatesByPlayId((prev) => {
        const list = prev[playIdForJob] ?? [];
        if (list.some((p) => p.node_id === dripPreviewEvent.payload!.node_id)) return prev;
        const next = [...list, dripPreviewEvent.payload!];
        if (next.length >= expectedActionNodesCount) {
          setIsGeneratingByPlayId((g) => ({ ...g, [playIdForJob]: false }));
        }
        return { ...prev, [playIdForJob]: next };
      });
    } else if (dripPreviewEvent.type === "completed" || dripPreviewEvent.type === "error") {
      setIsGeneratingByPlayId((g) => ({ ...g, [playIdForJob]: false }));
    }
  }, [dripPreviewEvent, expectedActionNodesCount]);

  useEffect(() => {
    const stepTriggersGeneration = currentStep === "message_generation" || currentStep === "required_inputs";
    if (!stepTriggersGeneration || !selectedDrip || !activePlayId || expectedActionNodesCount === 0) {
      return;
    }
    const alreadyHasData = (generatedTemplatesByPlayId[activePlayId]?.length ?? 0) > 0;
    const isGenerating = isGeneratingByPlayId[activePlayId];
    if (alreadyHasData || isGenerating) return;

    setIsGeneratingByPlayId((g) => ({ ...g, [activePlayId]: true }));
    startDripPreviewStream({ drip_id: selectedDrip.id, play_id: activePlayId, companyId })
      .unwrap()
      .then((res) => {
        jobIdToPlayIdRef.current = { ...jobIdToPlayIdRef.current, [res.job_id]: activePlayId };
        setDripPreviewLeadPayloadByPlayId((p) => ({ ...p, [activePlayId]: res.payload }));
      })
      .catch((err) => {
        console.error("Failed to start preview stream", err);
        setIsGeneratingByPlayId((g) => ({ ...g, [activePlayId]: false }));
      });
  }, [
    currentStep,
    selectedDrip,
    activePlayId,
    expectedActionNodesCount,
    hasUserSelectedPlay,
    generatedTemplatesByPlayId,
    isGeneratingByPlayId,
    startDripPreviewStream,
    companyId,
  ]);

  const activePlayGeneratedTemplates = generatedTemplatesByPlayId[activePlayId] ?? [];
  const activePlayIsGenerating = isGeneratingByPlayId[activePlayId] ?? false;
  const activePlayLeadPayload = dripPreviewLeadPayloadByPlayId[activePlayId] ?? null;

  const handleMessagingReviewActivePlayChange = useCallback((idx: number) => {
    setHasUserSelectedPlay(true);
    setMessagingReviewActivePlayIndex(idx);
    setMessagingReviewCardIndex(0);
    setEditedVariablesByTemplateId({});
  }, []);

  const hasDataByPlayId = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const [pid, templates] of Object.entries(generatedTemplatesByPlayId)) {
      map[pid] = (templates?.length ?? 0) > 0;
    }
    return map;
  }, [generatedTemplatesByPlayId]);

  useEffect(() => {
    if (!selectedDrip) return;
    setMessagingReviewCardIndex(0);
    setEditedVariablesByTemplateId({});
  }, [selectedDrip?.id]);

  const assignedProfilesSyncedRef = useRef(false);
  useEffect(() => {
    if (!isOpen) {
      assignedProfilesSyncedRef.current = false;
      return;
    }
    if (!profiles?.length) return;

    if (playId) {
      if (profilesAssignToPlay && profilesAssignToPlay.length > 0 && !assignedProfilesSyncedRef.current) {
        setSelectedProfileIds(profilesAssignToPlay.map((p) => p.id));
        assignedProfilesSyncedRef.current = true;
      }
      return;
    }
    if (selectedProfileIds.length === 0) {
      setSelectedProfileIds(profiles.map((p) => p.id));
    }
  }, [isOpen, playId, profiles, profilesAssignToPlay, selectedProfileIds.length]);

  const currentStepIndex = stepKeys.indexOf(currentStep);
  const copilotTipByStep = mode === "edit" ? COPILOT_TIP_BY_STEP_EDIT : COPILOT_TIP_BY_STEP;
  const defaultCopilotTip = mode === "edit" ? DEFAULT_COPILOT_TIP_EDIT : DEFAULT_COPILOT_TIP;
  const copilotTipByStepWithCopy =
    sourceType === "copy_from_play"
      ? {
          ...COPILOT_TIP_BY_STEP,
          select_sequence:
            "Choose a play that already has a sequence. We'll copy that sequence here so you can personalize and launch it.",
        }
      : copilotTipByStep;
  const copilotTip =
    (sourceType === "copy_from_play" ? copilotTipByStepWithCopy : copilotTipByStep)[currentStep] ?? defaultCopilotTip;
  const baseSidebarSteps =
    sourceType === "copy_from_play"
      ? SIDEBAR_STEPS_COPY_FROM_PLAY
      : mode === "edit"
        ? SIDEBAR_STEPS_EDIT
        : SIDEBAR_STEPS;

  const sidebarSteps = useMemo(() => {
    const withPlaySelection =
      isMultiPlayMode && enablePlaySelection
        ? [{ key: "select_plays", label: "Select plays" } as (typeof baseSidebarSteps)[number]].concat(baseSidebarSteps)
        : baseSidebarSteps;

    return withPlaySelection;
  }, [baseSidebarSteps, enablePlaySelection, isMultiPlayMode]);

  const handleStepClick = useCallback(
    (stepKey: StepKey) => {
      const stepIndex = stepKeys.indexOf(stepKey);
      if (stepIndex === -1) return;
      if (stepKey === "select_sequence" && isMultiPlayMode && selectedPlayIds.length === 0) return;
      if (stepIndex > stepKeys.indexOf("select_sequence") && !selectedDrip) return;
      setCurrentStep(stepKey);
    },
    [isMultiPlayMode, selectedPlayIds, selectedDrip, stepKeys]
  );

  const toggleProfile = useCallback((id: string) => {
    setSelectedProfileIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }, []);

  const canContinue = useCallback(() => {
    switch (currentStep) {
      case "select_plays":
        return !isMultiPlayMode || selectedPlayIds.length > 0;
      case "select_sequence":
        if (sourceType === "copy_from_play") return selectedMapping != null;
        return selectedDrip != null;
      case "required_inputs":
        return true;
      case "lead_timeline":
        return isLeadTimelinePeriodValid;
      case "select_outreach_profile":
        return selectedProfileIds.length > 0;
      default:
        return true;
    }
  }, [
    currentStep,
    isMultiPlayMode,
    selectedPlayIds,
    sourceType,
    selectedDrip,
    selectedMapping,
    isLeadTimelinePeriodValid,
    selectedProfileIds,
  ]);

  const getContinueDisabledReason = useCallback((): string | null => {
    if (isAssigningProfiles) return "Saving outreach profiles…";
    if (isCloning) return "Copying sequence…";
    if (canContinue()) return null;
    switch (currentStep) {
      case "select_plays":
        return "Select at least one play to continue.";
      case "select_sequence":
        if (sourceType === "copy_from_play") return "Select a sequence to copy.";
        return "Select or create a sequence.";
      case "lead_timeline":
        return "Select a valid lead period.";
      case "select_outreach_profile":
        return "Select at least one outreach profile.";
      default:
        return null;
    }
  }, [
    currentStep,
    sourceType,
    canContinue,
    isAssigningProfiles,
    isCloning,
    selectedPlayIds.length,
    selectedDrip,
    selectedMapping,
    isLeadTimelinePeriodValid,
    selectedProfileIds.length,
  ]);

  const getLaunchDisabledReason = useCallback((): string | null => {
    if (isLaunching) return "Launching campaign…";
    if (!playId) return "Play is required.";
    if (!selectedDrip) return "Select a sequence first.";
    return null;
  }, [isLaunching, playId, selectedDrip]);

  const handleBack = useCallback(() => {
    const idx = stepKeys.indexOf(currentStep);
    if (idx > 0) setCurrentStep(stepKeys[idx - 1]);
  }, [currentStep, stepKeys]);

  const handleApproveAll = useCallback(() => {
    if (!selectedDrip) return;
    const idx = stepKeys.indexOf(currentStep);
    if (idx >= stepKeys.length - 1) return;

    if (activePlayGeneratedTemplates.length === 0) {
      setCurrentStep(stepKeys[idx + 1]);
      return;
    }

    const templateMap = new Map(messageTemplates.map((t) => [t.id, t]));
    const firstGenByTemplateId = new Map<string, DripPreviewGeneratedTemplate>();
    for (const gen of activePlayGeneratedTemplates) {
      if (!firstGenByTemplateId.has(gen.template_id)) {
        firstGenByTemplateId.set(gen.template_id, gen);
      }
    }

    let updatedNodes = [...(selectedDrip.nodes ?? [])];

    for (const entry of uniqueTemplateEntries) {
      const gen = firstGenByTemplateId.get(entry.templateId);
      if (!gen) continue;

      const templateId = entry.templateId;
      const template = templateMap.get(templateId);
      const variablesUsed = template?.variables_used ?? [];
      const variable_overrides: VariableOverride[] = variablesUsed.map((v) => {
        const mappingVal = gen.template_response_mapping?.find(
          (m) => m.variable_name.toLowerCase().trim() === v.variable_name.toLowerCase().trim()
        )?.value;
        const fallback = mappingVal ?? "";
        const editedValue = editedVariablesByTemplateId[templateId]?.[v.variable_name] ?? fallback;
        return {
          variable_name: v.variable_name,
          display_name: v.display_name,
          variable_definition: v.variable_definition ?? "",
          source: v.source,
          generation_prompt: v.generation_prompt ?? "",
          examples: [editedValue],
          feedbacks: [],
        };
      });

      updatedNodes = updatedNodes.map((node) => {
        if (node.template_config?.template_id !== templateId) return node;
        return {
          ...node,
          template_config: {
            ...node.template_config,
            template_id: templateId,
            variable_overrides: variable_overrides.length > 0 ? variable_overrides : undefined,
          },
        };
      });
    }

    setSelectedDrip({ ...selectedDrip, nodes: updatedNodes });
    setCurrentStep(stepKeys[idx + 1]);
  }, [
    currentStep,
    stepKeys,
    selectedDrip,
    activePlayGeneratedTemplates,
    uniqueTemplateEntries,
    editedVariablesByTemplateId,
    messageTemplates,
  ]);

  const handleContinue = useCallback(async () => {
    const idx = stepKeys.indexOf(currentStep);
    if (idx >= stepKeys.length - 1) return;

    if (currentStep === "select_plays" && isMultiPlayMode) {
      setCurrentStep(stepKeys[idx + 1]);
      return;
    }

    if (currentStep === "select_sequence" && sourceType === "copy_from_play" && selectedMapping?.drip_id) {
      const sourceTemplate = dripTemplates.find((t) => t.id === selectedMapping.drip_id);
      if (!sourceTemplate) {
        showToast.error("Sequence not found. Try another play or refresh.", "Copy failed", { duration: 5000 });
        return;
      }
      try {
        const cloneRequest = buildCloneDripRequest(sourceTemplate);
        const createdDrip = await createDrip({
          companyId,
          drip: cloneRequest,
        }).unwrap();
        setSelectedDrip(createdDrip);
        setCurrentStep("required_inputs");
      } catch (err: unknown) {
        let errorMessage = "Failed to copy sequence. Please try again.";
        if (err && typeof err === "object") {
          const e = err as Record<string, unknown>;
          if (typeof e.data === "string") errorMessage = e.data;
          else if (e.data && typeof e.data === "object" && e.data !== null && "message" in e.data) {
            const msg = (e.data as Record<string, unknown>).message;
            if (typeof msg === "string") errorMessage = msg;
          } else if (typeof e.message === "string") errorMessage = e.message;
        }
        showToast.error(errorMessage, "Copy failed", { duration: 5000 });
      }
      return;
    }

    if (currentStep === "select_outreach_profile" && selectedProfileIds.length > 0) {
      const targetPlayIdsForProfiles =
        isMultiPlayMode && selectedPlayIds.length > 0 && !playId ? selectedPlayIds : playId ? [playId] : [];
      if (targetPlayIdsForProfiles.length > 0) {
        try {
          await Promise.all(
            targetPlayIdsForProfiles.map((id) =>
              updatePlayOutreachConfigAssignments({
                play_id: id,
                outreach_config_ids: selectedProfileIds,
              }).unwrap()
            )
          );
          setCurrentStep(stepKeys[idx + 1]);
        } catch (err: unknown) {
          let errorMessage = "Failed to assign Sender Accounts to this play.";
          if (err && typeof err === "object") {
            const e = err as Record<string, unknown>;
            if (typeof e.data === "string") errorMessage = e.data;
            else if (e.data && typeof e.data === "object" && e.data !== null && "message" in e.data) {
              const msg = (e.data as Record<string, unknown>).message;
              if (typeof msg === "string") errorMessage = msg;
            } else if (typeof e.message === "string") errorMessage = e.message;
          }
          showToast.error(errorMessage, "Assignment failed", { duration: 5000 });
        }
        return;
      }
    }

    setCurrentStep(stepKeys[idx + 1]);
  }, [
    currentStep,
    isMultiPlayMode,
    playId,
    selectedPlayIds,
    selectedProfileIds,
    updatePlayOutreachConfigAssignments,
    sourceType,
    selectedMapping,
    dripTemplates,
    companyId,
    createDrip,
    stepKeys,
  ]);

  const stepTitles: Record<StepKey, string> =
    sourceType === "copy_from_play"
      ? {
          select_plays: "Select plays",
          select_sequence: "Select play to copy from",
          message_generation: "Drip overview",
          required_inputs: "Review Messaging",
          lead_timeline: "Review Leads",
          select_outreach_profile: "Select outreach profile",
          sequence_review: "Sequence review",
        }
      : mode === "edit"
        ? {
            select_plays: "Select plays",
            select_sequence: "Current sequence",
            message_generation: "Drip overview",
            required_inputs: "Review Messaging",
            lead_timeline: "Review Leads",
            select_outreach_profile: "Select outreach profile",
            sequence_review: "Sequence review",
          }
        : {
            select_plays: "Select plays",
            select_sequence: "Select a sequence",
            message_generation: "Drip overview",
            required_inputs: "Review Messaging",
            lead_timeline: "Review Leads",
            select_outreach_profile: "Select outreach profile",
            sequence_review: "Sequence review",
          };

  const leadTimelineReviewLabel = leadTimelineMode === "last_14_days" ? "Last 14 days" : "New leads";
  const messagingReviewedCount = uniqueTemplateEntries.filter((e) =>
    activePlayGeneratedTemplates.some((g) => g.template_id === e.templateId)
  ).length;
  const isSequenceReviewComplete = !!selectedDrip?.name;
  const isMessagingReviewComplete = messagingReviewedCount > 0;
  const isLeadsReviewComplete = true;
  const isSenderAccountsReviewComplete = selectedProfileIds.length > 0;
  const messagingReviewValue =
    messagingReviewedCount === 0
      ? "—"
      : `${messagingReviewedCount} unique message${messagingReviewedCount !== 1 ? "s" : ""} reviewed`;
  const senderAccountsReviewValue =
    selectedProfileIds.length > 0
      ? selectedProfileIds.map((id) => profiles?.find((p) => p.id === id)?.name ?? id).join(", ")
      : "—";
  if (!isOpen) return null;

  return (
    <div
      className={Styles.campaignCreationDialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby="campaign-dialog-title"
    >
      <div className={Styles.background} aria-hidden onClick={onClose} />
      <div
        className={Styles.campaignCreationContainer}
        data-testid="campaign-creation-modal"
        data-current-step={currentStep}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={Styles.campaignCreationContent}>
          <div className={Styles.contentCol}>
            <div className={Styles.logoRow}>
              <div className={Styles.appLogo}>
                <img src={ReceptoLogo} alt="Recepto" className={Styles.appLogoSvg} />
              </div>
            </div>
            <div className={Styles.stepsCol}>
              <div className={Styles.getStarted}>{mode === "edit" ? "Start Editing" : "GET STARTED"}</div>
              <h2 className={Styles.sidebarTitle}>{mode === "edit" ? "Edit sequence" : "Sequence setup"}</h2>
              <div className={Styles.sidebarSteps}>
                {sidebarSteps.map((step, index) => {
                  const isActive = currentStep === step.key;
                  const isCompleted = currentStepIndex > index;
                  const isStepDisabled =
                    index > 0 &&
                    (step.key === "select_sequence"
                      ? (isMultiPlayMode && selectedPlayIds.length === 0) || !selectedDrip
                      : !selectedDrip);
                  const stepClassName = [
                    Styles.sidebarStep,
                    isCompleted ? Styles.completed : "",
                    isActive ? Styles.active : "",
                    isStepDisabled ? Styles.sidebarStepDisabled : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <button
                      key={step.key}
                      type="button"
                      className={stepClassName}
                      data-step={step.key}
                      disabled={isStepDisabled}
                      onClick={() => handleStepClick(step.key)}
                    >
                      <span className={Styles.stepIndicator}>
                        {isCompleted ? (
                          <span className={Styles.stepIndicatorCompleted}>
                            <Check className={Styles.stepChecked} size={12} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className={Styles.stepCircle} />
                        )}
                      </span>
                      <span className={Styles.stepLabel}>{step.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className={Styles.copilotTips}>
              <div className={Styles.chatBubble}>{copilotTip}</div>
            </div>
          </div>
        </div>

        <div className={Styles.campaignCreationPanelWrapper}>
          <div className={Styles.campaignCreationPanel}>
            <div className={Styles.campaignCreationPanelHeader}>
              <div className={Styles.headerTitleWrap}>
                <span id="campaign-dialog-title" className={Styles.semiBold}>
                  {stepTitles[currentStep]}
                </span>
                {headerPlayInfo ? (
                  <>
                    <span className={Styles.headerPlayBadge}>
                      {headerPlayInfo.plays.map((p, i) => (
                        <AnimatedOrb
                          key={i}
                          seed={`${p.playColor.primary}-${i}`}
                          colors={{
                            c1: p.playColor.primary,
                            c2: "#ad5fff",
                            c3: "#471eec",
                          }}
                          className={Styles.headerPlayOrb}
                          size={22}
                        />
                      ))}
                      <span>{headerPlayInfo.label}</span>
                    </span>

                    <span className={Styles.headerTitleSeparator} aria-hidden>
                      ·
                    </span>
                  </>
                ) : null}
              </div>
              <div className={Styles.headerActions}>
                <button type="button" className={Styles.btnTertiary} onClick={onClose} aria-label="Close">
                  <X size={14} />
                </button>
              </div>
            </div>

            {selectedDrip && currentStep !== "select_sequence" && (
              <div
                className={Styles.selectedDripStatusBar}
                style={
                  selectedDrip.name
                    ? ({
                        "--selected-drip-bg": getTemplateCardBackground(selectedDrip.name),
                      } as React.CSSProperties)
                    : undefined
                }
              >
                <AnimatedOrb
                  templateName={selectedDrip.name || undefined}
                  className={Styles.selectedDripStatusBarOrb}
                />
                <div className={Styles.selectedDripStatusBarText}>
                  <span className={Styles.selectedDripStatusBarName} title={selectedDrip.name}>
                    {selectedDrip.name}
                  </span>
                  {selectedDrip.description ? (
                    <span className={Styles.selectedDripStatusBarDescription} title={selectedDrip.description}>
                      {selectedDrip.description}
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            <div className={Styles.campaignCreationPanelContent}>
              {currentStep === "select_plays" && isMultiPlayMode && (
                <SelectPlaysStep
                  eligiblePlaysForMultiSelect={eligiblePlaysForMultiSelect}
                  selectedPlayIds={selectedPlayIds}
                  setSelectedPlayIds={setSelectedPlayIds}
                />
              )}
              {currentStep === "select_sequence" && sourceType === "copy_from_play" && (
                <SelectSequenceStepCopyFromPlay
                  eligibleCopyMappings={eligibleCopyMappings}
                  selectedMapping={selectedMapping}
                  setSelectedMapping={setSelectedMapping}
                  dripTemplates={dripTemplates}
                />
              )}
              {currentStep === "select_sequence" && sourceType !== "copy_from_play" && (
                <SelectSequenceStepTemplateLibrary
                  mode={mode}
                  playIdForDrips={playIdForDrips}
                  isLoadingTemplates={isLoadingTemplates}
                  newVersionCards={newVersionCards}
                  newVersionCategories={newVersionCategories}
                  newVersionFilter={newVersionFilter}
                  setNewVersionFilter={setNewVersionFilter}
                  selectedDrip={selectedDrip}
                  setSelectedDrip={setSelectedDrip}
                />
              )}

              {currentStep === "message_generation" && (
                <MessageGenerationStep
                  expectedActionNodesCount={expectedActionNodesCount}
                  generatedNodeIds={generatedNodeIds}
                  dripNodes={selectedDrip?.nodes ?? []}
                  dripEdges={selectedDrip?.edges ?? []}
                  isGenerating={activePlayIsGenerating}
                  getChannelIcon={getChannelIcon}
                  Styles={Styles}
                />
              )}

              {currentStep === "required_inputs" && (
                <RequiredInputsStep
                  activePlayGeneratedTemplates={activePlayGeneratedTemplates}
                  messagingReviewCardIndex={messagingReviewCardIndex}
                  setMessagingReviewCardIndex={setMessagingReviewCardIndex}
                  editedVariablesByTemplateId={editedVariablesByTemplateId}
                  setEditedVariablesByTemplateId={setEditedVariablesByTemplateId}
                  messageTemplates={messageTemplates}
                  getChannelIcon={getChannelIcon}
                  Styles={Styles}
                  isGenerating={activePlayIsGenerating}
                  dripPreviewLeadPayload={activePlayLeadPayload}
                  selectedDripName={selectedDrip?.name || "Sequence"}
                  selectedPlaysList={selectedPlaysList}
                  activePlayIndex={messagingReviewActivePlayIndex}
                  setActivePlayIndex={handleMessagingReviewActivePlayChange}
                  isGeneratingByPlayId={isGeneratingByPlayId}
                  hasDataByPlayId={hasDataByPlayId}
                  expectedActionNodesCount={expectedActionNodesCount}
                  generatedNodeIds={generatedNodeIds}
                  uniqueTemplateEntries={uniqueTemplateEntries}
                  dripNodes={selectedDrip?.nodes ?? []}
                  dripEdges={selectedDrip?.edges ?? []}
                  hideOverview
                />
              )}

              {currentStep === "lead_timeline" && (
                <LeadTimelineStep
                  leadTimelineMode={leadTimelineMode}
                  setLeadTimelineMode={setLeadTimelineMode}
                  includeLeadsAddedFromHereOn={includeLeadsAddedFromHereOn}
                  playId={playId}
                  leadContacts={leadContacts}
                  totalLeadCount={totalLeadCount}
                  totalLeadPages={totalLeadPages}
                  leadTablePage={leadTablePage}
                  setLeadTablePage={setLeadTablePage}
                  selectedLeadIds={selectedLeadIds}
                  toggleLeadSelection={toggleLeadSelection}
                  isAllOnPageSelected={isAllOnPageSelected}
                  toggleSelectAllOnPage={toggleSelectAllOnPage}
                  formatLeadAddedDate={formatLeadAddedDate}
                />
              )}

              {currentStep === "select_outreach_profile" && (
                <SelectOutreachProfileStep
                  isLoadingProfiles={isLoadingProfiles}
                  profiles={profiles}
                  selectedProfileIds={selectedProfileIds}
                  toggleProfile={toggleProfile}
                  emailPlatformConnected={emailPlatformConnected}
                  linkedInPlatformConnected={linkedInPlatformConnected}
                  emailsByConfigId={emailsByConfigId ?? {}}
                  premiumStatusByConfigId={premiumStatusByConfigId ?? {}}
                />
              )}

              {currentStep === "sequence_review" && (
                <SequenceReviewStep
                  onStepClick={setCurrentStep}
                  selectedDripName={selectedDrip?.name}
                  isSequenceReviewComplete={isSequenceReviewComplete}
                  messagingReviewValue={messagingReviewValue}
                  isMessagingReviewComplete={isMessagingReviewComplete}
                  leadTimelineReviewLabel={leadTimelineReviewLabel}
                  includeLeadsAddedFromHereOn={includeLeadsAddedFromHereOn}
                  isLeadsReviewComplete={isLeadsReviewComplete}
                  senderAccountsReviewValue={senderAccountsReviewValue}
                  isSenderAccountsReviewComplete={isSenderAccountsReviewComplete}
                />
              )}
            </div>

            <div className={Styles.campaignCreationPanelFooter}>
              <div className={Styles.footerLeft}>
                {mode === "edit" && initialDripId && playId && (
                  <button
                    type="button"
                    className={Styles.btnRemoveSequence}
                    onClick={() => setShowRemoveConfirmation(true)}
                  >
                    <Trash2 size={14} />
                    Remove sequence
                  </button>
                )}
              </div>
              <div className={Styles.footerRight}>
                {currentStepIndex > 0 ? (
                  <button type="button" className={Styles.btnSecondary} onClick={handleBack}>
                    Back
                  </button>
                ) : null}
                {currentStep === "sequence_review" ? (
                  (() => {
                    const isLaunchDisabled = isLaunching || !playId || !selectedDrip;
                    const launchReason = getLaunchDisabledReason();
                    const launchButton = (
                      <button
                        type="button"
                        className={Styles.btnPrimary}
                        disabled={isLaunchDisabled}
                        onClick={handleLaunch}
                      >
                        {isLaunching ? "Launching…" : "Launch"}
                        <ArrowRight size={14} strokeWidth={2.5} />
                      </button>
                    );
                    return isLaunchDisabled && launchReason ? (
                      <Tooltip content={launchReason}>
                        <span className={Styles.disabledButtonWrapper}>{launchButton}</span>
                      </Tooltip>
                    ) : (
                      launchButton
                    );
                  })()
                ) : currentStep === "required_inputs" ? (
                  <button
                    type="button"
                    className={Styles.btnPrimary}
                    onClick={handleApproveAll}
                    data-testid="save-all-button"
                  >
                    Save all
                    <ArrowRight size={14} strokeWidth={2.5} />
                  </button>
                ) : (
                  (() => {
                    const isContinueDisabled = !canContinue() || isAssigningProfiles || isCloning;
                    const continueReason = getContinueDisabledReason();
                    const continueButton = (
                      <button
                        type="button"
                        className={Styles.btnPrimary}
                        disabled={isContinueDisabled}
                        onClick={() => void handleContinue()}
                        data-testid="continue-button"
                      >
                        {isCloning ? "Copying…" : isAssigningProfiles ? "Saving…" : "Continue"}
                        <ArrowRight size={14} strokeWidth={2.5} />
                      </button>
                    );
                    return isContinueDisabled && continueReason ? (
                      <Tooltip content={continueReason}>
                        <span className={Styles.disabledButtonWrapper}>{continueButton}</span>
                      </Tooltip>
                    ) : (
                      continueButton
                    );
                  })()
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showRemoveConfirmation &&
        createPortal(
          <div
            className={Styles.removeConfirmOverlay}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowRemoveConfirmation(false);
            }}
          >
            <ModalWrapper
              title="Remove sequence"
              onClose={() => setShowRemoveConfirmation(false)}
              className={Styles.removeConfirmModal}
              footer={
                <div className={Styles.removeConfirmFooter}>
                  <button
                    type="button"
                    className={Styles.removeConfirmCancel}
                    onClick={() => setShowRemoveConfirmation(false)}
                    disabled={isRemovingSequence}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={Styles.removeConfirmAction}
                    onClick={() => void handleRemoveSequence()}
                    disabled={isRemovingSequence}
                  >
                    {isRemovingSequence ? "Removing…" : "Remove"}
                  </button>
                </div>
              }
            >
              <div className={Styles.removeConfirmBody}>
                <p className={Styles.removeConfirmMessage}>
                  Are you sure you want to remove the assigned sequence? This will unlink the sequence from this
                  campaign and cannot be undone.
                </p>
              </div>
            </ModalWrapper>
          </div>,
          document.body
        )}
    </div>
  );
};

export default CampaignCreationDialog;
