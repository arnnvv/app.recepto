import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Loader2, MessageSquare, WandSparkles } from "lucide-react";
import Button from "@components/Button";
import AnimatedOrb from "@app/components/AnimatedOrb";
import Tooltip from "@app/components/Tooltip";
import { getVariableColorStyle } from "@utils/data-utils/playIcon";
import type { DripPreviewGeneratedTemplate } from "@services/api/backend";
import { MESSAGING_REVIEW_VARIABLE_COLOR_CLASSES } from "../constants";
import type { MessagingReviewStepProps } from "../types";

function getStepTypeBadgeVariant(stepType?: string): string {
  if (!stepType) return "default";
  const t = stepType.toLowerCase();
  if (t === "email") return "email";
  if (t === "call task") return "callTask";
  if (t === "linkedin message" || t === "linkedin inmail") return "linkedinMessage";
  if (t === "linkedin connection request") return "linkedinConnectionRequest";
  if (t === "linkedin view profile") return "linkedinViewProfile";
  if (t === "end") return "end";
  if (t.includes("linkedin")) return "linkedinMessage";
  if (t.includes("email")) return "email";
  if (t.includes("call")) return "callTask";
  return "default";
}

function buildMessageSegments(
  first: DripPreviewGeneratedTemplate
): Array<{ type: "static"; content: string } | { type: "variable"; variableName: string; value: string }> {
  const mapping = first.template_response_mapping ?? [];
  const variableValueMap = new Map(mapping.map((m) => [m.variable_name.toLowerCase().trim(), m.value]));
  const bodyItem =
    first.template_structure?.find((i) => i.key === "message") ??
    first.template_structure?.find((i) => i.key === "full_email") ??
    first.template_structure?.find((i) => i.key === "body") ??
    first.template_structure?.[0];
  const rawBody = bodyItem?.template ?? "";
  if (!rawBody) return [];
  const segments: Array<
    { type: "static"; content: string } | { type: "variable"; variableName: string; value: string }
  > = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(rawBody)) !== null) {
    if (m.index > last) segments.push({ type: "static", content: rawBody.slice(last, m.index) });
    const vn = m[1].trim().toLowerCase();
    segments.push({ type: "variable", variableName: vn, value: variableValueMap.get(vn) ?? "" });
    last = regex.lastIndex;
  }
  if (last < rawBody.length) segments.push({ type: "static", content: rawBody.slice(last) });
  return segments;
}

const InlineVariableEditor = ({
  variableName,
  value,
  onChange,
  colorClass,
  Styles,
}: {
  variableName: string;
  value: string;
  onChange: (val: string) => void;
  colorClass: string;
  Styles: Record<string, string>;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isEditing && spanRef.current) {
      spanRef.current.focus();
    }
  }, [isEditing]);

  const handleBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    setIsEditing(false);
    const newVal = e.currentTarget.innerText || "";
    if (newVal !== value) {
      onChange(newVal);
    }
  };

  const displayLabel = variableName.replace(/_/g, " ");

  return (
    <span className={Styles.messagingReviewVariableWrapper}>
      <span className={Styles.messagingReviewVariableLabel} aria-hidden>
        {displayLabel}
      </span>
      <span
        ref={spanRef}
        contentEditable={isEditing}
        suppressContentEditableWarning
        className={[
          Styles.messagingReviewVariableBlock,
          Styles.messagingReviewVariableInteractive,
          colorClass,
          isEditing ? Styles.messagingReviewVariableEditing : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={() => {
          if (!isEditing) setIsEditing(true);
        }}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            spanRef.current?.blur();
          }
        }}
        data-variable-name={variableName}
      >
        {value}
      </span>
    </span>
  );
};

const PlaySelectorDropdown = ({
  selectedPlaysList,
  activePlayIndex,
  setActivePlayIndex,
  Styles,
  isActivePlayGenerating = false,
  isGeneratingByPlayId = {},
  hasDataByPlayId = {},
}: {
  selectedPlaysList: MessagingReviewStepProps["selectedPlaysList"];
  activePlayIndex: number;
  setActivePlayIndex: (idx: number) => void;
  Styles: Record<string, string>;
  isActivePlayGenerating?: boolean;
  isGeneratingByPlayId?: Record<string, boolean>;
  hasDataByPlayId?: Record<string, boolean>;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activePlay = selectedPlaysList[activePlayIndex] || selectedPlaysList[0];

  return (
    <div className={Styles.leadPreviewPlaySelectorWrap} ref={dropdownRef}>
      <button
        type="button"
        className={Styles.leadPreviewPlaySelectButton}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <AnimatedOrb
          seed={activePlay.id}
          colors={{
            c1: activePlay.playColor.primary,
            c2: "#ad5fff",
            c3: "#471eec",
          }}
          className={Styles.playSelectButtonOrb}
          size={22}
        />
        <span className={Styles.playSelectButtonText}>{activePlay.title}</span>
        {isActivePlayGenerating && (
          <span className={Styles.playSelectButtonSpinner} aria-label="Generating">
            <WandSparkles size={14} className={Styles.playSelectButtonSpinnerIcon} />
          </span>
        )}
        <span className={Styles.playSelectButtonCaret}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <div className={Styles.playSelectDropdownMenu} role="listbox">
          {selectedPlaysList.map((play, idx) => {
            const isSelected = idx === activePlayIndex;
            return (
              <button
                key={play.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={[Styles.playSelectMenuItem, isSelected ? Styles.playSelectMenuItemActive : ""]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => {
                  setActivePlayIndex(idx);
                  setIsOpen(false);
                }}
              >
                <AnimatedOrb
                  seed={play.id}
                  colors={{
                    c1: play.playColor.primary,
                    c2: "#ad5fff",
                    c3: "#471eec",
                  }}
                  className={Styles.playSelectMenuOrb}
                  size={22}
                />
                <span className={Styles.playSelectMenuText}>{play.title}</span>
                {isGeneratingByPlayId[play.id] && (
                  <WandSparkles size={12} className={Styles.playSelectMenuSpinner} aria-label="Generating" />
                )}
                {hasDataByPlayId[play.id] && !isGeneratingByPlayId[play.id] && (
                  <Check size={14} className={Styles.playSelectMenuCheck} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export function RequiredInputsStep(props: MessagingReviewStepProps) {
  const {
    activePlayGeneratedTemplates,
    messagingReviewCardIndex,
    setMessagingReviewCardIndex,
    editedVariablesByTemplateId,
    setEditedVariablesByTemplateId,
    messageTemplates,
    getChannelIcon,
    Styles,
    selectedDripName,
    selectedPlaysList,
    isGenerating,
    dripPreviewLeadPayload,
    activePlayIndex,
    setActivePlayIndex,
    isGeneratingByPlayId = {},
    hasDataByPlayId = {},
    expectedActionNodesCount = 0,
    uniqueTemplateEntries = [],
  } = props;

  const templateMap = useMemo(() => new Map(messageTemplates.map((t) => [t.id, t])), [messageTemplates]);
  const variableColorStyles = useMemo(
    () => MESSAGING_REVIEW_VARIABLE_COLOR_CLASSES.map((c) => Styles[c] ?? "").filter(Boolean),
    [Styles]
  );

  const generatedTemplateByTemplateId = useMemo(() => {
    const map = new Map<string, DripPreviewGeneratedTemplate>();
    for (const t of activePlayGeneratedTemplates) {
      if (!map.has(t.template_id)) map.set(t.template_id, t);
    }
    return map;
  }, [activePlayGeneratedTemplates]);

  const totalCardCount = uniqueTemplateEntries.length;
  const totalSteps = totalCardCount + 1;
  const isOverview = messagingReviewCardIndex === 0;
  const currentTemplateIndex = messagingReviewCardIndex - 1;
  const currentTemplateEntry = currentTemplateIndex >= 0 ? (uniqueTemplateEntries[currentTemplateIndex] ?? null) : null;
  const currentGeneratedTemplate = currentTemplateEntry
    ? (generatedTemplateByTemplateId.get(currentTemplateEntry.templateId) ?? null)
    : null;

  const segments = useMemo(() => {
    return currentGeneratedTemplate ? buildMessageSegments(currentGeneratedTemplate) : [];
  }, [currentGeneratedTemplate]);

  const isFirstStep = messagingReviewCardIndex === 0;
  const isLastStep = messagingReviewCardIndex === totalCardCount;
  const cardNumber = messagingReviewCardIndex;

  const setVariableForCurrentTemplate = useCallback(
    (varName: string, value: string) => {
      if (!currentGeneratedTemplate) return;
      const templateId = currentGeneratedTemplate.template_id;
      setEditedVariablesByTemplateId((prev) => {
        const templateVars = prev[templateId] || {};
        return {
          ...prev,
          [templateId]: { ...templateVars, [varName]: value },
        };
      });
    },
    [currentGeneratedTemplate, setEditedVariablesByTemplateId]
  );

  const goPrev = useCallback(() => {
    setMessagingReviewCardIndex((i) => Math.max(0, i - 1));
  }, [setMessagingReviewCardIndex]);
  const goNext = useCallback(() => {
    setMessagingReviewCardIndex((i) => Math.min(totalCardCount, i + 1));
  }, [totalCardCount, setMessagingReviewCardIndex]);
  const approveAndNext = useCallback(() => {
    if (!isLastStep) setMessagingReviewCardIndex((i) => i + 1);
  }, [isLastStep, setMessagingReviewCardIndex]);

  const activePlay = selectedPlaysList[activePlayIndex] ?? selectedPlaysList[0];
  const dummyLead = useMemo(() => {
    if (dripPreviewLeadPayload) {
      return {
        firstName: dripPreviewLeadPayload.persona?.first_name || "Georgia",
        lastName: dripPreviewLeadPayload.persona?.last_name || "Kingston",
        role:
          dripPreviewLeadPayload.persona?.current_employment?.designation || "Sales, Marketing & Partnerships Director",
        company: dripPreviewLeadPayload.persona?.current_employment?.organization?.name || "MLabs",
        intent: dripPreviewLeadPayload.intent || "intent text here",
      };
    }
    const playName = activePlay?.title || "Sales Play";
    return {
      firstName: "Georgia",
      lastName: "Kingston",
      role: "Sales, Marketing & Partnerships Director",
      company: "MLabs",
      intent: `MLabs has announced a job vacancy for the position of Head of Sales. This matches your "${playName}" criteria. This position was posted on March 2, 2026, and is available in the United States. For more information, you can visit their LinkedIn page at https://www.linkedin.com/company/mlabsconsulting/ or their website at ripplelabs.ai.`,
    };
  }, [activePlay, dripPreviewLeadPayload]);

  if (expectedActionNodesCount === 0) {
    return (
      <div className={`${Styles.aiOnboardingPanel} ${Styles.fullHeightPanel}`}>
        <div className={Styles.panelInnerCol}>
          <div className={Styles.emptyBlock} aria-live="polite">
            <div className={Styles.emptyBlockIcon}>
              <MessageSquare size={32} strokeWidth={1.5} />
            </div>
            <p className={Styles.emptyBlockTitle}>No messages to review</p>
            <p className={Styles.emptyBlockDescription}>This sequence has no message steps to review.</p>
          </div>
        </div>
      </div>
    );
  }

  const rootClassName = Styles.messagingReviewPanel ?? "messagingReviewPanel";
  const cardClassName = Styles.messagingReviewCard ?? "messagingReviewCard";
  const headerClassName = Styles.messagingReviewCardHeader ?? "messagingReviewCardHeader";
  const bodyClassName = Styles.messagingReviewCardBody ?? "messagingReviewCardBody";
  const navClassName = Styles.messagingReviewNav ?? "messagingReviewNav";

  const showSelectPlayPrompt = !isGenerating && activePlayGeneratedTemplates.length === 0;
  const showOverview = isOverview && !showSelectPlayPrompt;
  const showCardContent = !isOverview && currentGeneratedTemplate;
  const showCardShimmer = !isOverview && currentTemplateEntry && !currentGeneratedTemplate;

  const shouldSkipOverviewCard = showOverview && totalCardCount > 0;

  useEffect(() => {
    if (!shouldSkipOverviewCard) return;
    setMessagingReviewCardIndex(1);
  }, [setMessagingReviewCardIndex, shouldSkipOverviewCard]);

  const template = currentGeneratedTemplate ? templateMap.get(currentGeneratedTemplate.template_id) : null;
  const templateTitle = template?.title ?? "Message";

  return (
    <div className={`${Styles.aiOnboardingPanel} ${Styles.fullHeightPanel}`}>
      <div className={Styles.panelInnerCol}>
        <div className={rootClassName}>
          <div className={Styles.messagingReviewLeadPreview}>
            <div className={Styles.leadPreviewHeaderRow}>
              <h4 className={Styles.leadPreviewTitle}>Sample Lead</h4>
              {selectedPlaysList.length > 1 && (
                <PlaySelectorDropdown
                  selectedPlaysList={selectedPlaysList}
                  activePlayIndex={activePlayIndex}
                  setActivePlayIndex={setActivePlayIndex}
                  Styles={Styles}
                  isActivePlayGenerating={isGenerating}
                  isGeneratingByPlayId={isGeneratingByPlayId}
                  hasDataByPlayId={hasDataByPlayId}
                />
              )}
            </div>
            <div className={Styles.leadPreviewCard}>
              <div className={Styles.leadPreviewHeader}>
                <div className={Styles.leadPreviewAvatar}>
                  {dummyLead.firstName[0]}
                  {dummyLead.lastName[0]}
                </div>
                <div className={Styles.leadPreviewInfo}>
                  <span className={Styles.leadPreviewName}>
                    {dummyLead.firstName} {dummyLead.lastName}
                  </span>
                  <span className={Styles.leadPreviewRole}>
                    {dummyLead.role} at {dummyLead.company}
                  </span>
                </div>
              </div>
              <div className={Styles.leadPreviewDivider} />
              <div className={Styles.leadPreviewSection}>
                <span className={Styles.leadPreviewSectionLabel}>Buying Intent</span>
                <span className={Styles.leadPreviewSectionText}>{dummyLead.intent}</span>
              </div>
            </div>
          </div>

          {!shouldSkipOverviewCard && (
            <div className={Styles.messagingReviewCardContainer}>
              <>
                {totalSteps > 1 && (
                  <>
                    <div className={Styles.messagingReviewCardStackedBg2} aria-hidden />
                    <div className={Styles.messagingReviewCardStackedBg1} aria-hidden />
                  </>
                )}
                <div className={cardClassName}>
                  {showSelectPlayPrompt ? (
                    <div className={Styles.messagingReviewCardPrompt}>
                      <WandSparkles size={24} className={Styles.messagingReviewCardPromptIcon} />
                      <p className={Styles.messagingReviewCardPromptText}>
                        Select a play from the dropdown above to generate messages for{" "}
                        <strong>{selectedDripName}</strong>
                      </p>
                    </div>
                  ) : showOverview ? (
                    <>
                      <div className={headerClassName}>
                        <span className={Styles.messagingReviewTemplateTitle}>
                          {isGenerating
                            ? `Generating ${expectedActionNodesCount} message${expectedActionNodesCount !== 1 ? "s" : ""}...`
                            : `${expectedActionNodesCount} message${expectedActionNodesCount !== 1 ? "s" : ""}`}
                        </span>
                        {totalSteps > 1 && (
                          <div className={Styles.messagingReviewHeaderNav}>
                            <button
                              type="button"
                              onClick={goNext}
                              disabled={isLastStep}
                              aria-label="Review Messaging"
                              className={Styles.messagingReviewCtaButton}
                            >
                              Review Messaging
                              <ArrowRight size={16} strokeWidth={2.5} />
                            </button>
                          </div>
                        )}
                      </div>
                      <div className={bodyClassName}>
                        <p className={Styles.messagingReviewCardPromptText}>
                          {isGenerating ? "Generating messages…" : "Messages are ready to review."}
                        </p>
                      </div>
                    </>
                  ) : showCardShimmer ? (
                    <>
                      <div className={headerClassName}>
                        <span className={Styles.messagingReviewTemplateTitle}>
                          Generating message {cardNumber} of {totalCardCount}...
                        </span>
                        {totalSteps > 1 && (
                          <div className={Styles.messagingReviewHeaderNav}>
                            <Button
                              type="button"
                              variant="whiteOutline"
                              onClick={goPrev}
                              disabled={isFirstStep}
                              aria-label="Previous card"
                              style={{ borderRadius: "12px" }}
                            >
                              <ChevronLeft size={18} />
                            </Button>
                            <span className={Styles.messagingReviewCardCounter}>
                              Card {cardNumber} of {totalCardCount}
                            </span>
                            <Button
                              type="button"
                              variant="whiteOutline"
                              onClick={goNext}
                              disabled={isLastStep}
                              aria-label="Next card"
                              style={{ borderRadius: "12px" }}
                            >
                              <ChevronRight size={18} />
                            </Button>
                          </div>
                        )}
                      </div>
                      <div className={bodyClassName}>
                        {currentTemplateEntry && (
                          <>
                            <ul className={Styles.messagingReviewCardShimmerNodeList}>
                              <li className={Styles.messagingReviewCardShimmerNodeItem}>
                                <span className={Styles.messagingReviewCardShimmerNodeIcon}>
                                  {getChannelIcon(currentTemplateEntry.channel)}
                                </span>
                                <span className={Styles.messagingReviewCardShimmerNodeLabel}>
                                  {currentTemplateEntry.templateName}
                                </span>
                                <span
                                  className={Styles.messagingReviewNodeProgressPartial}
                                  aria-label={`Generating ${currentTemplateEntry.count} instances`}
                                >
                                  {currentTemplateEntry.count} instance{currentTemplateEntry.count > 1 ? "s" : ""}
                                </span>
                                <span className={Styles.messagingReviewCardShimmerNodeStepType}>
                                  {currentTemplateEntry.stepType}
                                </span>
                                <span className={Styles.messagingReviewCardShimmerNodeStatus}>
                                  <Loader2 size={14} aria-label="Generating" />
                                </span>
                              </li>
                            </ul>
                            <div className={Styles.messagingReviewMessageShimmer}>
                              <div className={Styles.messagingReviewMessageShimmerBody}>
                                {(() => {
                                  const template = templateMap.get(currentTemplateEntry.templateId);
                                  const variables = template?.variables_used ?? [];
                                  const colorClasses = [
                                    Styles.messagingReviewMessageShimmerVariableOpening,
                                    Styles.messagingReviewMessageShimmerVariableBody,
                                    Styles.messagingReviewMessageShimmerVariableAction,
                                    Styles.messagingReviewMessageShimmerVariableHighlight,
                                    Styles.messagingReviewMessageShimmerVariableEnding,
                                  ];
                                  const formatVarLabel = (v: { display_name?: string; variable_name: string }) =>
                                    v.display_name ?? v.variable_name.replace(/_/g, " ");
                                  if (variables.length === 0) {
                                    return (
                                      <>
                                        <p>
                                          <span>Hi </span>
                                          <span
                                            className={[
                                              Styles.messagingReviewMessageShimmerVariableInline,
                                              Styles.messagingReviewMessageShimmerVariableOpening,
                                            ].join(" ")}
                                          />
                                          <span>,</span>
                                        </p>
                                        <p>
                                          <span className={Styles.messagingReviewMessageShimmerVariableBody} />
                                        </p>
                                        <p>
                                          <span className={Styles.messagingReviewMessageShimmerVariableAction} />
                                        </p>
                                      </>
                                    );
                                  }
                                  const firstVar = variables[0];
                                  const restVars = variables.slice(1);
                                  const getVarBlockClass = (i: number) => colorClasses[i % colorClasses.length];
                                  return (
                                    <>
                                      <p>
                                        <span>Hi </span>
                                        <span
                                          className={Styles.messagingReviewMessageShimmerVariableOpeningInline}
                                          aria-label={firstVar.display_name || firstVar.variable_name}
                                        >
                                          {formatVarLabel(firstVar)}
                                        </span>
                                        <span>,</span>
                                      </p>
                                      {restVars.map((v, i) => (
                                        <p key={v.variable_name}>
                                          <span
                                            className={getVarBlockClass(i + 1)}
                                            aria-label={v.display_name || v.variable_name}
                                          >
                                            {formatVarLabel(v)}
                                          </span>
                                        </p>
                                      ))}
                                    </>
                                  );
                                })()}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </>
                  ) : showCardContent && currentGeneratedTemplate && currentTemplateEntry ? (
                    <>
                      <div
                        className={headerClassName}
                        data-badge={getStepTypeBadgeVariant(currentGeneratedTemplate.step_type)}
                      >
                        <Tooltip content={currentGeneratedTemplate.step_type}>
                          {getChannelIcon(currentGeneratedTemplate.channel)}
                        </Tooltip>
                        <span className={Styles.messagingReviewTemplateTitle}>{templateTitle}</span>

                        {totalSteps > 1 && (
                          <div className={Styles.messagingReviewHeaderNav}>
                            <Button
                              type="button"
                              variant="whiteOutline"
                              onClick={goPrev}
                              disabled={isFirstStep}
                              aria-label="Previous card"
                              style={{ borderRadius: "12px" }}
                            >
                              <ChevronLeft size={18} />
                            </Button>
                            <span className={Styles.messagingReviewCardCounter}>
                              Card {cardNumber} of {totalCardCount}
                            </span>
                            <Button
                              type="button"
                              variant="whiteOutline"
                              onClick={goNext}
                              disabled={isLastStep}
                              aria-label="Next card"
                              style={{ borderRadius: "12px" }}
                            >
                              <ChevronRight size={18} />
                            </Button>
                          </div>
                        )}
                      </div>
                      <div className={bodyClassName}>
                        <div className={Styles.messagingReviewPreview}>
                          {segments.map((seg, i) =>
                            seg.type === "static" ? (
                              <span key={i}>{seg.content}</span>
                            ) : (
                              <InlineVariableEditor
                                key={i}
                                variableName={seg.variableName}
                                value={
                                  editedVariablesByTemplateId[currentGeneratedTemplate.template_id]?.[
                                    seg.variableName
                                  ] ?? seg.value
                                }
                                onChange={(val) => setVariableForCurrentTemplate(seg.variableName, val)}
                                colorClass={
                                  variableColorStyles.length > 0
                                    ? getVariableColorStyle(seg.variableName, variableColorStyles)
                                    : ""
                                }
                                Styles={Styles}
                              />
                            )
                          )}
                        </div>
                      </div>
                      <div className={navClassName}>
                        <button
                          type="button"
                          className={Styles.messagingReviewApproveButton}
                          onClick={approveAndNext}
                          disabled={isLastStep}
                        >
                          <Check size={14} />
                          Save Example
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              </>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
