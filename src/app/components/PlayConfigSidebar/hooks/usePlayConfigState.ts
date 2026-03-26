import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { PlayConfiguration } from "@app/types/model/plays";
import {
  useGetPlayConfigurationByIdQuery,
  useGetPlayTemplateQuery,
  useGetCompanyPlaysQuery,
  useCreatePlayInstanceMutation,
  useUpdatePlayConfigurationMutation,
  usePatchCompanyPlayMutation,
  useActivatePlayInstanceMutation,
} from "@services/api/backend/plays";
import { useFetchPersonasQuery } from "@services/api/backend/persona";
import { useFetchPersonaFiltersQuery } from "@services/api/backend/persona-filters";
import { Persona } from "@services/api";
import { useFetchUserQuery } from "@services/api";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useAppSelector } from "@store";
import { showToast } from "@components/CustomToast";
import { useCallbackPrompt } from "@hooks/callback-prompt";
import { useNavigate } from "react-router-dom";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay as getIconForPlayUtil } from "@utils/data-utils";
import PlayImage from "@assets/icons/play-library/play-image.webp";
import { showPlayLaunchToast } from "@app/components/PlayLaunchToast";
import type { PlayConfigSidebarProps, PendingPlaySelection } from "../types";

const SIDEBAR_COLLAPSE_DELAY_MS = 2500;
const CLOSE_ANIMATION_MS = 250;
const SAVED_FEEDBACK_MS = 1800;

export function usePlayConfigState(props: PlayConfigSidebarProps) {
  const {
    onClose,
    playData,
    mode,
    companyPlayId,
    playId,
    selectedInstanceId,
    isRecommended = false,
    onAutomationSaveSuccess,
    onSelectPlay,
    initialTab: initialTabProp,
  } = props;

  const activeCompany = useAppSelector(selectActiveCompany);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"playStrategy" | "configure">(initialTabProp ?? "playStrategy");
  const [configStep, setConfigStep] = useState<0 | 1 | 2>(0);
  const [automationEnabled, setAutomationEnabled] = useState<boolean>(false);
  const [autoEnrichPhone, setAutoEnrichPhone] = useState<boolean>(false);
  const [credit, setCredit] = useState<number>(0);
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [editedTitle, setEditedTitle] = useState<string>("");
  const [isSavingTitle, setIsSavingTitle] = useState<boolean>(false);
  const [currentTitle, setCurrentTitle] = useState<string | null>(null);
  const [optimisticUpdatedAt, setOptimisticUpdatedAt] = useState<string | null>(null);
  const [optimisticUpdatedByUsers, setOptimisticUpdatedByUsers] = useState<Array<{
    user_id: string;
    name: string;
    updated_at?: string;
  }> | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [hasSavedChanges, setHasSavedChanges] = useState(false);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  const [showTabSwitchPrompt, setShowTabSwitchPrompt] = useState(false);
  const [showPlaySwitchPrompt, setShowPlaySwitchPrompt] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [pendingPlaySelection, setPendingPlaySelection] = useState<PendingPlaySelection | null>(null);
  const [editedValues, setEditedValues] = useState<Record<string, unknown>>({});
  const [selectedPersonaIds, setSelectedPersonaIds] = useState<string[]>([]);
  const [expandedPersonaIds, setExpandedPersonaIds] = useState<string[]>([]);
  const [hasChanges, setHasChanges] = useState<boolean>(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [isPersonaModalOpen, setIsPersonaModalOpen] = useState<boolean>(false);
  const [editingPersona, setEditingPersona] = useState<Persona | null>(null);
  const [editingWatchlistPersona, setEditingWatchlistPersona] = useState<Persona | null>(null);
  const [showCreateProfileChooser, setShowCreateProfileChooser] = useState<boolean>(false);
  const [isTrackListPersonaModalOpen, setIsTrackListPersonaModalOpen] = useState<boolean>(false);
  const [pendingNavigateAfterClose, setPendingNavigateAfterClose] = useState<string | null>(null);

  const isTargetMarketStepActive = activeTab === "configure" && configStep === 1;
  const isPersonaFlowActive =
    showCreateProfileChooser ||
    isPersonaModalOpen ||
    editingPersona !== null ||
    isTrackListPersonaModalOpen ||
    editingWatchlistPersona !== null;
  const shouldLoadPersonaData = !!activeCompany?.id && (isTargetMarketStepActive || isPersonaFlowActive);

  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sidebarCollapseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedInstance = selectedInstanceId
    ? playData.instances?.find((i) => i.id === selectedInstanceId)
    : undefined;
  const originalAutomationEnabled = !!selectedInstance?.qualifications_enabled;
  const originalAutoEnrichPhone = !!(selectedInstance as { auto_enrich_phone?: boolean } | undefined)
    ?.auto_enrich_phone;
  const isInstanceIsActive = !!selectedInstance?.is_active;
  const isActivePlaysMode = mode === "edit" && isInstanceIsActive;

  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id || "", active: true },
    { skip: !isActivePlaysMode || !activeCompany?.id }
  );

  const activePlayInstances = useMemo(() => {
    if (!companyPlays) return [];
    const automated = companyPlays.flatMap(
      (play) => play.instances?.filter((i) => i.is_active && i.qualifications_enabled === true) ?? []
    );
    const manual = companyPlays.flatMap(
      (play) => play.instances?.filter((i) => i.is_active && i.qualifications_enabled === false) ?? []
    );
    return [...automated, ...manual].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [companyPlays]);

  const instanceToPlayMap = useMemo(() => {
    const map = new Map<string, Pick<PlayConfiguration, "id" | "title" | "instances">>();
    companyPlays?.forEach((play) => {
      play.instances?.forEach((inst) => {
        if (inst.is_active) map.set(inst.id, play);
      });
    });
    return map;
  }, [companyPlays]);

  useEffect(() => {
    if (mode === "edit") {
      setAutomationEnabled(originalAutomationEnabled);
      setAutoEnrichPhone(originalAutoEnrichPhone);
    }
  }, [mode, originalAutomationEnabled, originalAutoEnrichPhone]);

  const findPlaytitle = !selectedInstanceId
    ? playData.title
    : playData.instances?.find((instance) => instance.id === selectedInstanceId)?.title;
  const effectiveTitle = currentTitle || findPlaytitle || playData.title;

  useEffect(() => {
    setCurrentTitle(null);
  }, [playData.id, selectedInstanceId]);

  useEffect(() => {
    if (isEditingTitle) {
      setEditedTitle(effectiveTitle);
    }
  }, [isEditingTitle, effectiveTitle]);

  const colorScheme = getPlayColorScheme(companyPlayId ?? playData?.id ?? effectiveTitle);
  const IconComponent = getIconForPlayUtil(effectiveTitle);

  const playPhotoUrl = useMemo(() => {
    if ((playData as { photo_url?: string }).photo_url) return (playData as { photo_url: string }).photo_url;
    if (selectedInstanceId) {
      const instance = playData.instances?.find((inst) => inst.id === selectedInstanceId);
      if (instance?.photo_url) return instance.photo_url;
    }
    return PlayImage;
  }, [playData, selectedInstanceId]);

  const { data: editConfig, isLoading: isLoadingEditConfig } = useGetPlayConfigurationByIdQuery(
    { companyId: activeCompany?.id || "", companyPlayId: companyPlayId! },
    { skip: mode !== "edit" || !companyPlayId }
  );

  const { data: templateConfig, isLoading: isLoadingTemplateConfig } = useGetPlayTemplateQuery(playId!, {
    skip: mode !== "create" || !playId,
  });

  const { data: currentUser } = useFetchUserQuery();

  useEffect(() => {
    if (editConfig) {
      setCredit(editConfig.daily_unlock_count);
    }
  }, [editConfig]);

  const baseConfig = mode === "edit" ? editConfig : templateConfig;
  const detailedConfig = useMemo(() => {
    if (!baseConfig) return baseConfig;
    return {
      ...baseConfig,
      updated_at: optimisticUpdatedAt || baseConfig.updated_at,
      updated_by_users: optimisticUpdatedByUsers || baseConfig.updated_by_users,
    };
  }, [baseConfig, optimisticUpdatedAt, optimisticUpdatedByUsers]);
  const isLoadingConfig = mode === "edit" ? isLoadingEditConfig : isLoadingTemplateConfig;

  useEffect(() => {
    const baseConfigForReset = mode === "edit" ? editConfig : templateConfig;
    if (baseConfigForReset && (optimisticUpdatedAt || optimisticUpdatedByUsers)) {
      if (baseConfigForReset.updated_at && optimisticUpdatedAt) {
        const serverTime = new Date(baseConfigForReset.updated_at).getTime();
        const optimisticTime = new Date(optimisticUpdatedAt).getTime();
        if (serverTime > optimisticTime + 1000) {
          setOptimisticUpdatedAt(null);
          setOptimisticUpdatedByUsers(null);
        }
      } else if (baseConfigForReset.updated_at && !optimisticUpdatedAt) {
        setOptimisticUpdatedByUsers(null);
      }
    }
  }, [
    editConfig?.updated_at,
    templateConfig?.updated_at,
    mode,
    optimisticUpdatedAt,
    optimisticUpdatedByUsers,
    editConfig,
    templateConfig,
  ]);

  const {
    data: personas,
    isLoading: isLoadingPersonas,
    error: personasError,
  } = useFetchPersonasQuery({ companyId: activeCompany?.id || "" }, { skip: !shouldLoadPersonaData });

  const { data: filterDefinitions } = useFetchPersonaFiltersQuery(undefined, {
    skip: !shouldLoadPersonaData,
  });

  const filterLookup = useMemo(() => {
    if (!filterDefinitions) return {};
    return filterDefinitions.reduce(
      (acc, filter) => {
        acc[filter.id] = filter;
        return acc;
      },
      {} as Record<string, (typeof filterDefinitions)[0]>
    );
  }, [filterDefinitions]);

  const [createPlayInstance, { isLoading: isCreating, isSuccess: isCreateSuccess, error: createPlayInstanceError }] =
    useCreatePlayInstanceMutation();
  const [updatePlayConfig, { isLoading: isUpdating, isSuccess: isUpdateSuccess, error: updatePlayConfigError }] =
    useUpdatePlayConfigurationMutation();
  const [patchCompanyPlay, { isLoading: isPatching }] = usePatchCompanyPlayMutation();
  const [activatePlayInstance, { isLoading: isActivating }] = useActivatePlayInstanceMutation();

  const isSaving =
    activeTab === "configure" && configStep === 2
      ? mode === "edit"
        ? isPatching || isActivating
        : isCreating || isPatching
      : isCreating || isUpdating;

  const { showPrompt, cancelNavigation } = useCallbackPrompt({
    skipPrompt: !hasChanges,
    promptMessage: "You have unsaved changes. Are you sure you want to leave?",
  });

  useEffect(() => {
    setHasChanges(false);
    setEditedValues({});
    setSelectedPersonaIds([]);
    setExpandedPersonaIds([]);
  }, [playData.id, mode, companyPlayId, playId]);

  useEffect(() => {
    if (detailedConfig) {
      const initialValues: Record<string, unknown> = {};
      detailedConfig.steps.forEach((step) => {
        step.widgets.forEach((widget) => {
          if (widget.parameters.length === 1) {
            initialValues[widget.key] = widget.parameters[0].value;
          } else {
            initialValues[widget.key] = {};
            widget.parameters.forEach((param) => {
              (initialValues[widget.key] as Record<string, unknown>)[param.key] = param.value;
            });
          }
        });
      });
      setEditedValues(initialValues);
      if (detailedConfig.attached_persona_ids && detailedConfig.attached_persona_ids.length > 0) {
        setSelectedPersonaIds(detailedConfig.attached_persona_ids);
      }
    }
  }, [detailedConfig]);

  useEffect(() => {
    if (!detailedConfig) {
      setHasChanges(false);
      return;
    }
    const widgetValuesChanged = detailedConfig.steps.some((step) =>
      step.widgets.some((widget) => {
        const currentValue = editedValues[widget.key];
        if (widget.parameters.length === 1) {
          return currentValue !== widget.parameters[0].value;
        }
        return widget.parameters.some(
          (param) => currentValue?.[param.key as keyof typeof currentValue] !== param.value
        );
      })
    );
    const originalPersonaIds = detailedConfig.attached_persona_ids || [];
    const personaSelectionChanged =
      selectedPersonaIds.length !== originalPersonaIds.length ||
      selectedPersonaIds.some((id) => !originalPersonaIds.includes(id));
    const automationChanged = mode === "edit" && automationEnabled !== originalAutomationEnabled;
    const enrichPhoneChanged = mode === "edit" && autoEnrichPhone !== originalAutoEnrichPhone;
    const creditChanged = mode === "edit" && credit !== detailedConfig.daily_unlock_count;
    setHasChanges(
      widgetValuesChanged || personaSelectionChanged || automationChanged || enrichPhoneChanged || creditChanged
    );
  }, [
    editedValues,
    selectedPersonaIds,
    detailedConfig,
    mode,
    automationEnabled,
    originalAutomationEnabled,
    autoEnrichPhone,
    originalAutoEnrichPhone,
    credit,
  ]);

  const handleSidebarMouseLeave = useCallback(() => {
    if (sidebarCollapseTimeoutRef.current) clearTimeout(sidebarCollapseTimeoutRef.current);
    sidebarCollapseTimeoutRef.current = setTimeout(() => {
      setIsSidebarCollapsed(true);
      sidebarCollapseTimeoutRef.current = null;
    }, SIDEBAR_COLLAPSE_DELAY_MS);
  }, []);

  const handleSidebarMouseEnter = useCallback(() => {
    if (sidebarCollapseTimeoutRef.current) {
      clearTimeout(sidebarCollapseTimeoutRef.current);
      sidebarCollapseTimeoutRef.current = null;
    }
  }, []);

  const handleCreditChange = useCallback((value: number) => {
    setCredit(value);
  }, []);

  const handleSaveTitle = useCallback(async () => {
    const playInstanceId = selectedInstanceId || companyPlayId;
    if (!playInstanceId || mode !== "edit") return;

    const trimmedTitle = (editedTitle as string).trim();
    if (!trimmedTitle) {
      showToast.error("Title cannot be empty", "Error");
      return;
    }
    if (trimmedTitle === effectiveTitle) {
      setIsEditingTitle(false);
      return;
    }

    setIsSavingTitle(true);
    try {
      await patchCompanyPlay({
        companyId: activeCompany?.id || "",
        data: { company_play_id: playInstanceId, title: trimmedTitle },
      }).unwrap();
      setCurrentTitle(trimmedTitle);
      setHasSavedChanges(true);
      showToast.success("Play title updated successfully!", "Success");
      setIsEditingTitle(false);
    } catch (error) {
      console.error("Failed to update play title:", error);
      showToast.error("Failed to update play title", "Error");
    } finally {
      setIsSavingTitle(false);
    }
  }, [selectedInstanceId, companyPlayId, mode, editedTitle, effectiveTitle, activeCompany?.id, patchCompanyPlay]);

  const handleCancelEditTitle = useCallback(() => {
    setIsEditingTitle(false);
    setEditedTitle(effectiveTitle);
  }, [effectiveTitle]);

  const buildStepsFromEditedValues = useCallback(() => {
    if (!detailedConfig) return [];
    return detailedConfig.steps.map((step) => {
      const parameters: Record<string, Array<{ key: string; value: unknown }>> = {};
      step.widgets.forEach((widget) => {
        if (editedValues[widget.key] !== undefined) {
          const widgetValue = editedValues[widget.key];
          if (widget.parameters.length === 1) {
            const param = widget.parameters[0];
            let parsedValue = widgetValue;
            if (param.type === "int" && widgetValue !== null && widgetValue !== undefined) {
              parsedValue = parseInt(String(widgetValue), 10);
            } else if (param.type === "float" && widgetValue !== null && widgetValue !== undefined) {
              parsedValue = parseFloat(String(widgetValue));
            }
            parameters[widget.key] = [{ key: param.key, value: parsedValue }];
          } else {
            parameters[widget.key] = widget.parameters.map((param) => {
              let parsedValue = (widgetValue as Record<string, unknown>)?.[param.key];
              if (param.type === "int" && parsedValue !== null && parsedValue !== undefined) {
                parsedValue = parseInt(String(parsedValue), 10);
              } else if (param.type === "float" && parsedValue !== null && parsedValue !== undefined) {
                parsedValue = parseFloat(String(parsedValue));
              }
              return { key: param.key, value: parsedValue };
            });
          }
        }
      });
      return { intent_id: step.intent_id, parameters };
    });
  }, [detailedConfig, editedValues]);

  const autoSaveOnStepChange = useCallback(async () => {
    if (!detailedConfig || !hasChanges) return true;

    setAutoSaveStatus("saving");
    try {
      const steps = buildStepsFromEditedValues();
      if (mode === "edit") {
        await updatePlayConfig({
          data: {
            company_play_id: companyPlayId!,
            steps,
            play_persona_ids: selectedPersonaIds,
            title: effectiveTitle,
            description: playData.description,
            qualifications_enabled: automationEnabled ?? false,
            auto_enrich_phone: autoEnrichPhone ?? false,
            daily_unlock_count: credit,
          },
          companyId: activeCompany?.id || "",
        }).unwrap();
      } else if (mode === "create") {
        setAutoSaveStatus("idle");
        return true;
      }

      setAutoSaveStatus("saved");
      setHasChanges(false);
      setHasSavedChanges(true);
      const now = new Date().toISOString();
      setOptimisticUpdatedAt(now);

      if (currentUser?.id && currentUser?.name) {
        const currentUserInfo = { user_id: currentUser.id, name: currentUser.name, updated_at: now };
        const baseConfigForUpdate = mode === "edit" ? editConfig : templateConfig;
        const existingUsers = baseConfigForUpdate?.updated_by_users || [];
        setOptimisticUpdatedByUsers(
          [currentUserInfo, ...existingUsers.filter((u) => u.user_id !== currentUser.id)].slice(0, 3)
        );
      }

      setTimeout(() => setAutoSaveStatus("idle"), 3000);
      return true;
    } catch (error) {
      console.error("Auto-save failed:", error);
      setAutoSaveStatus("idle");
      showToast.error("Failed to auto-save changes", "Error");
      return false;
    }
  }, [
    detailedConfig,
    hasChanges,
    buildStepsFromEditedValues,
    mode,
    companyPlayId,
    selectedPersonaIds,
    effectiveTitle,
    playData.description,
    automationEnabled,
    autoEnrichPhone,
    credit,
    activeCompany?.id,
    updatePlayConfig,
    currentUser,
    editConfig,
    templateConfig,
  ]);

  const performClose = useCallback(() => {
    if (!hasChanges) {
      onClose();
    } else {
      setPendingNavigateAfterClose(null);
      navigate(-1);
    }
  }, [hasChanges, onClose, navigate]);

  const closeWithAnimation = useCallback(
    (callback: () => void) => {
      if (isClosing) return;
      setIsClosing(true);
      closeTimeoutRef.current = setTimeout(() => {
        if (hasSavedChanges) {
          setShowSavedFeedback(true);
          closeTimeoutRef.current = setTimeout(() => {
            callback();
            closeTimeoutRef.current = null;
          }, SAVED_FEEDBACK_MS);
        } else {
          callback();
          closeTimeoutRef.current = null;
        }
      }, CLOSE_ANIMATION_MS);
    },
    [isClosing, hasSavedChanges]
  );

  const handleClose = useCallback(() => {
    if (!hasChanges) {
      closeWithAnimation(performClose);
    } else {
      performClose();
    }
  }, [hasChanges, closeWithAnimation, performClose]);

  const handleNext = useCallback(async () => {
    if (activeTab === "playStrategy") {
      setActiveTab("configure");
      setConfigStep(0);
    } else if (configStep < 2) {
      if (hasChanges && mode === "edit") {
        const saveSuccess = await autoSaveOnStepChange();
        if (!saveSuccess) return;
      }
      setConfigStep((configStep + 1) as 0 | 1 | 2);
    }
  }, [activeTab, configStep, hasChanges, mode, autoSaveOnStepChange]);

  const handleBack = useCallback(() => {
    if (configStep === 0) {
      if (hasChanges) {
        setShowTabSwitchPrompt(true);
      } else {
        setActiveTab("playStrategy");
      }
    } else {
      setConfigStep((configStep - 1) as 0 | 1 | 2);
    }
  }, [configStep, hasChanges]);

  const handleSelectPlay = useCallback(
    (play: Pick<PlayConfiguration, "id" | "title" | "instances">, instanceId?: string) => {
      const isSamePlay = play.id === playData.id;
      const isSameInstance = !instanceId || instanceId === selectedInstanceId;
      if (isSamePlay && isSameInstance) return;

      if (hasChanges && onSelectPlay) {
        setPendingPlaySelection({ play, instanceId });
        setShowPlaySwitchPrompt(true);
      } else if (onSelectPlay) {
        onSelectPlay(play, instanceId);
      }
    },
    [playData.id, selectedInstanceId, hasChanges, onSelectPlay]
  );

  const confirmPlaySwitch = useCallback(
    async (saveFirst: boolean) => {
      if (!pendingPlaySelection || !onSelectPlay) return;
      if (saveFirst) {
        const success = await autoSaveOnStepChange();
        if (!success) return;
      } else {
        setHasChanges(false);
      }
      setShowPlaySwitchPrompt(false);
      onSelectPlay(pendingPlaySelection.play, pendingPlaySelection.instanceId);
      setPendingPlaySelection(null);
    },
    [pendingPlaySelection, onSelectPlay, autoSaveOnStepChange]
  );

  const handleManageProfiles = useCallback(() => {
    if (!hasChanges) {
      onClose();
      navigate("/dashboard/configure");
    } else {
      setPendingNavigateAfterClose("/dashboard/configure");
      navigate("/dashboard/configure");
    }
  }, [hasChanges, onClose, navigate]);

  const togglePersonaExpansion = useCallback((personaId: string) => {
    setExpandedPersonaIds((prev) => (prev.includes(personaId) ? [] : [personaId]));
  }, []);

  const isWatchlistPersona = useCallback(
    (persona: Persona): boolean => {
      if (!persona.filters || !filterLookup) return false;
      return persona.filters.some((filter) => {
        const filterDef = filterLookup[filter.id];
        return filterDef?.key === "person.contacts.url" || filterDef?.key === "organization.contacts.url";
      });
    },
    [filterLookup]
  );

  const handleEditPersona = useCallback(
    (persona: Persona) => {
      if (isWatchlistPersona(persona)) {
        setEditingWatchlistPersona(persona);
      } else {
        setEditingPersona(persona);
      }
    },
    [isWatchlistPersona]
  );

  const handleClosePersonaModal = useCallback(() => {
    setEditingPersona(null);
    setIsPersonaModalOpen(false);
  }, []);

  const handleCloseWatchlistPersonaModal = useCallback(() => {
    setEditingWatchlistPersona(null);
    setIsTrackListPersonaModalOpen(false);
  }, []);

  const handleSave = useCallback(async () => {
    if (!detailedConfig) return { error: "No configuration available" };

    try {
      const steps = buildStepsFromEditedValues();

      if (mode === "edit") {
        await updatePlayConfig({
          data: {
            company_play_id: companyPlayId!,
            steps,
            play_persona_ids: selectedPersonaIds,
            title: effectiveTitle,
            description: playData.description,
            qualifications_enabled: automationEnabled ?? false,
            auto_enrich_phone: autoEnrichPhone ?? false,
            daily_unlock_count: credit,
          },
          companyId: activeCompany?.id || "",
        }).unwrap();

        if (isRecommended) {
          await activatePlayInstance({
            companyId: activeCompany?.id || "",
            playInstanceId: companyPlayId!,
          }).unwrap();
        }
      }

      let newInstanceId: string | null = null;

      if (mode === "create") {
        const createResult = await createPlayInstance({
          data: {
            play_id: playId!,
            steps,
            play_persona_ids: selectedPersonaIds,
          },
          companyId: activeCompany?.id || "",
        }).unwrap();
        newInstanceId = createResult?.data?.id || null;

        if (newInstanceId) {
          await patchCompanyPlay({
            companyId: activeCompany?.id || "",
            data: {
              company_play_id: newInstanceId,
              qualifications_enabled: automationEnabled ?? false,
              daily_unlock_count: credit,
              auto_enrich_phone: autoEnrichPhone ?? false,
            },
          }).unwrap();
        }
      }

      const isLastStep = configStep === 2;

      if (isLastStep) {
        const isLaunch = mode === "create" || (isRecommended && !isInstanceIsActive);
        showPlayLaunchToast(
          effectiveTitle,
          !isLaunch,
          React.createElement(IconComponent, { size: 24, strokeWidth: 2.5 }),
          colorScheme.primary
        );
        if ((mode === "create" || isRecommended) && automationEnabled && onAutomationSaveSuccess) {
          onAutomationSaveSuccess({
            companyPlayId: isRecommended ? companyPlayId! : newInstanceId!,
            playName: effectiveTitle,
            playDescription: playData.description,
            playColor: colorScheme,
          });
        }
      } else {
        showPlayLaunchToast(
          effectiveTitle,
          true,
          React.createElement(IconComponent, { size: 24, strokeWidth: 2.5 }),
          colorScheme.primary
        );
        setHasChanges(false);
      }

      setHasSavedChanges(true);
      return { error: null };
    } catch (error) {
      console.error(`Failed to ${mode === "create" ? "create" : "update"} configuration:`, error);
      showToast.error(`Failed to ${mode === "create" ? "create" : "update"} play instance`, "Error");
      return { error };
    }
  }, [
    detailedConfig,
    buildStepsFromEditedValues,
    mode,
    companyPlayId,
    playId,
    selectedPersonaIds,
    effectiveTitle,
    playData.description,
    automationEnabled,
    autoEnrichPhone,
    credit,
    activeCompany?.id,
    isRecommended,
    configStep,
    isInstanceIsActive,
    onAutomationSaveSuccess,
    updatePlayConfig,
    activatePlayInstance,
    createPlayInstance,
    patchCompanyPlay,
  ]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      if (sidebarCollapseTimeoutRef.current) clearTimeout(sidebarCollapseTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (activeTab === "playStrategy") {
          handleClose();
        } else if (configStep === 0) {
          setActiveTab("playStrategy");
        } else {
          setConfigStep((configStep - 1) as 0 | 1 | 2);
        }
      }
    };
    window.addEventListener("keydown", handleEscKey);
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [handleClose, activeTab, configStep]);

  useEffect(() => {
    if (createPlayInstanceError) showToast.error("Failed to create play instance", "Error");
    if (updatePlayConfigError) showToast.error("Failed to update play instance", "Error");
  }, [isCreateSuccess, isUpdateSuccess, createPlayInstanceError, updatePlayConfigError]);

  const setEditedValuesByKey = useCallback((key: string, value: unknown) => {
    setEditedValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const isChildModalOpen =
    showCreateProfileChooser ||
    isPersonaModalOpen ||
    editingPersona !== null ||
    isTrackListPersonaModalOpen ||
    editingWatchlistPersona !== null;

  return {
    // Tab & step state
    activeTab,
    setActiveTab,
    configStep,
    setConfigStep,
    // UI state
    isClosing,
    hasSavedChanges,
    showSavedFeedback,
    showTabSwitchPrompt,
    setShowTabSwitchPrompt,
    showPlaySwitchPrompt,
    setShowPlaySwitchPrompt,
    setHasChanges,
    setPendingNavigateAfterClose,
    setPendingPlaySelection,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    // Data
    playData,
    playPhotoUrl,
    effectiveTitle,
    colorScheme,
    IconComponent,
    detailedConfig,
    isLoadingConfig,
    // Config step state
    editedValues,
    setEditedValues: setEditedValuesByKey,
    personas,
    personasError,
    isLoadingPersonas,
    selectedPersonaIds,
    setSelectedPersonaIds,
    expandedPersonaIds,
    filterLookup,
    automationEnabled,
    setAutomationEnabled,
    autoEnrichPhone,
    setAutoEnrichPhone,
    credit,
    // Title editing
    isEditingTitle,
    setIsEditingTitle,
    editedTitle,
    setEditedTitle,
    isSavingTitle,
    // Modals
    showCreateProfileChooser,
    setShowCreateProfileChooser,
    setIsPersonaModalOpen,
    setIsTrackListPersonaModalOpen,
    editingPersona,
    editingWatchlistPersona,
    isPersonaModalOpen,
    isTrackListPersonaModalOpen,
    pendingNavigateAfterClose,
    // Handlers
    handleSidebarMouseLeave,
    handleSidebarMouseEnter,
    handleClose,
    handleBack,
    handleNext,
    handleSelectPlay,
    handleSaveTitle,
    handleCancelEditTitle,
    handleSave,
    handleCreditChange,
    closeWithAnimation,
    handleClosePersonaModal,
    handleCloseWatchlistPersonaModal,
    handleEditPersona,
    togglePersonaExpansion,
    handleManageProfiles,
    confirmPlaySwitch,
    // Active plays
    isActivePlaysMode,
    activePlayInstances,
    instanceToPlayMap,
    selectedInstanceId,
    // Footer / prompts
    hasChanges,
    isRecommended,
    isInstanceIsActive,
    isSaving,
    autoSaveStatus,
    showPrompt,
    cancelNavigation,
    onClose,
    onSelectPlay,
    navigate,
  };
}
