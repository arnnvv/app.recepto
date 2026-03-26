import React from "react";
import { Check, FileStack, Info, Layers, Users } from "lucide-react";
import { Icon } from "@iconify/react";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getPlayColorScheme } from "@utils/color-scheme";
import AnimatedOrb from "@app/components/AnimatedOrb";
import Tooltip from "@app/components/Tooltip";
import IconMail from "@app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@app/assets/images/template_module/phonelogo.svg";
import { CATEGORY_ICONS, CATEGORY_OTHER } from "../constants";
import type { TemplateDrip } from "@services/api/backend";
import type { PlayTemplateDripMapping } from "@services/api/backend";
import Styles from "../index.module.scss";

function getCategoryIcon(category: string): string {
  return CATEGORY_ICONS[category] ?? CATEGORY_ICONS[CATEGORY_OTHER];
}

interface NewVersionCard {
  drip: TemplateDrip;
  id: string;
  title: string;
  description: string;
  category: string;
  aiRecommended: boolean;
  recommendationReasoning: string | null;
  inUse: boolean;
  channels: string[];
}

interface SelectSequenceStepCopyFromPlayProps {
  eligibleCopyMappings: (PlayTemplateDripMapping & { drip_id: string })[];
  selectedMapping: PlayTemplateDripMapping | null;
  setSelectedMapping: (m: PlayTemplateDripMapping | null) => void;
  dripTemplates: TemplateDrip[];
}

export function SelectSequenceStepCopyFromPlay({
  eligibleCopyMappings,
  selectedMapping,
  setSelectedMapping,
  dripTemplates,
}: SelectSequenceStepCopyFromPlayProps) {
  return (
    <div className={Styles.aiOnboardingPanel}>
      <div className={Styles.panelInnerCol}>
        <p className={Styles.stepDescription}>
          Choose a play that already has a sequence. We&apos;ll copy that sequence to this play so you can personalize
          and launch it.
        </p>
        {eligibleCopyMappings.length === 0 ? (
          <div className={Styles.emptyBlock} aria-live="polite">
            <div className={Styles.emptyBlockIcon}>
              <FileStack size={32} strokeWidth={1.5} />
            </div>
            <p className={Styles.emptyBlockTitle}>No sequences on other plays</p>
            <p className={Styles.emptyBlockDescription}>
              Create a sequence from a template or from scratch on another play first, then copy it here.
            </p>
          </div>
        ) : (
          <div className={Styles.templateList}>
            {eligibleCopyMappings.map((mapping) => {
              const isSelected = selectedMapping?.play?.id === mapping.play?.id;
              const playTitle = mapping.play?.title ?? "Untitled play";
              const dripName =
                mapping.drip_name ??
                (mapping.drip_id ? (dripTemplates.find((t) => t.id === mapping.drip_id)?.name ?? null) : null) ??
                "—";
              const playColor = getPlayColorScheme(mapping.play?.id ?? playTitle);
              const PlayIcon = getIconForPlay(playTitle);
              const optionClassName = [
                Styles.templateOption,
                Styles.templateOptionCopyFromPlay,
                isSelected ? Styles.selected : "",
              ]
                .filter(Boolean)
                .join(" ");
              const { decision_makers, emails_sent, linkedins_sent } = mapping;
              return (
                <button
                  key={mapping.play?.id ?? mapping.drip_id}
                  type="button"
                  className={optionClassName}
                  onClick={() => setSelectedMapping(mapping)}
                >
                  <div
                    className={Styles.playCopyOptionIconBadge}
                    style={{ backgroundColor: playColor.primary }}
                    aria-hidden
                  >
                    <PlayIcon size={14} strokeWidth={2.5} color="white" />
                  </div>
                  <div className={Styles.playCopyOptionBody}>
                    <div className={Styles.templateNameRow}>
                      <span className={Styles.templateName} title={playTitle}>
                        {playTitle}
                      </span>
                      {isSelected && <Check size={16} className={Styles.checkIcon} aria-hidden />}
                    </div>
                    <span className={Styles.playCopyOptionSequenceName} title={dripName}>
                      {dripName}
                    </span>
                    <div className={Styles.playCopyOptionStats}>
                      <span className={Styles.playCopyOptionStat} title={`${decision_makers} decision makers`}>
                        <Users size={12} strokeWidth={2} aria-hidden />
                        <span>{decision_makers}</span>
                      </span>
                      <span className={Styles.playCopyOptionStat} title={`${emails_sent} emails sent`}>
                        <img src={IconMail} alt="" className={Styles.playCopyOptionStatIcon} aria-hidden />
                        <span>{emails_sent}</span>
                      </span>
                      <span className={Styles.playCopyOptionStat} title={`${linkedins_sent} LinkedIn sent`}>
                        <img src={IconLinkedIn} alt="" className={Styles.playCopyOptionStatIcon} aria-hidden />
                        <span>{linkedins_sent}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface SelectSequenceStepTemplateLibraryProps {
  mode: "create" | "edit";
  playIdForDrips: string | null;
  isLoadingTemplates: boolean;
  newVersionCards: NewVersionCard[];
  newVersionCategories: string[];
  newVersionFilter: string;
  setNewVersionFilter: (v: string) => void;
  selectedDrip: TemplateDrip | null;
  setSelectedDrip: (d: TemplateDrip | null) => void;
}

export function SelectSequenceStepTemplateLibrary({
  mode,
  playIdForDrips,
  isLoadingTemplates,
  newVersionCards,
  newVersionCategories,
  newVersionFilter,
  setNewVersionFilter,
  selectedDrip,
  setSelectedDrip,
}: SelectSequenceStepTemplateLibraryProps) {
  return (
    <div className={Styles.aiOnboardingPanel}>
      <div className={Styles.panelInnerCol}>
        {mode !== "edit" && (
          <p className={Styles.stepDescription}>
            Choose a sequence. This will define the steps and channels (email, LinkedIn, phone) for your campaign.
          </p>
        )}
        {!playIdForDrips ? (
          <div className={Styles.emptyBlock}>
            <div className={Styles.emptyBlockIcon}>
              <Users size={32} strokeWidth={1.5} />
            </div>
            <p className={Styles.emptyBlockTitle}>Select a play first</p>
            <p className={Styles.emptyBlockDescription}>Choose a play to see its available sequences.</p>
          </div>
        ) : isLoadingTemplates ? (
          <div className={Styles.loadingSkeletonSequenceGrid} aria-label="Loading sequences" role="status">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={Styles.loadingSkeletonSequenceCard}>
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonSequenceCardIcon}`} />
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonSequenceCardTitle}`} />
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonSequenceCardDesc}`} />
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonSequenceCardFooter}`} />
              </div>
            ))}
          </div>
        ) : newVersionCards.length === 0 ? (
          <div className={Styles.emptyBlock}>
            <div className={Styles.emptyBlockIcon}>
              <Layers size={32} strokeWidth={1.5} />
            </div>
            <p className={Styles.emptyBlockTitle}>No sequences yet</p>
            <p className={Styles.emptyBlockDescription}>
              Create a sequence from a template or build one from scratch to get started.
            </p>
          </div>
        ) : (
          <>
            <div className={Styles.newVersionFilterSection}>
              <div className={Styles.newVersionFilterRow}>
                {[
                  { key: "all", label: "All", count: newVersionCards.length },
                  {
                    key: "recommended",
                    label: "Recommended",
                    count: newVersionCards.filter((c) => c.aiRecommended).length,
                  },
                  ...newVersionCategories.map((cat) => ({
                    key: cat,
                    label: cat,
                    count: newVersionCards.filter((c) => c.category === cat).length,
                  })),
                ].map(({ key, label, count }) => {
                  const isActive = newVersionFilter === key;
                  const btnClassName = [Styles.newVersionFilterBtn, isActive && Styles.newVersionFilterBtnActive]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <button key={key} type="button" className={btnClassName} onClick={() => setNewVersionFilter(key)}>
                      {label}
                      <span className={Styles.newVersionFilterCount}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className={Styles.newVersionCardsContainer}>
              {(() => {
                const filtered =
                  newVersionFilter === "all"
                    ? newVersionCards
                    : newVersionFilter === "recommended"
                      ? newVersionCards.filter((c) => c.aiRecommended)
                      : newVersionCards.filter((c) => c.category === newVersionFilter);
                return newVersionCategories.map((category) => {
                  const cardsInGroup = filtered.filter((c) => c.category === category);
                  if (cardsInGroup.length === 0) return null;
                  const decoIcon = getCategoryIcon(category);
                  return (
                    <div key={category} className={Styles.newVersionCardGroup}>
                      <div className={Styles.newVersionGroupLabel}>
                        <Icon
                          icon={decoIcon}
                          width={16}
                          height={16}
                          className={Styles.newVersionGroupLabelIcon}
                          aria-hidden
                        />
                        {category}
                      </div>
                      <div className={Styles.newVersionCardsGrid}>
                        {cardsInGroup.map((card) => {
                          const isSelected = selectedDrip?.id === card.id;
                          const cardClassName = [
                            Styles.newVersionCard,
                            isSelected && Styles.newVersionCardSelected,
                            card.aiRecommended && Styles.newVersionCardAiRecommended,
                          ]
                            .filter(Boolean)
                            .join(" ");
                          const backgroundName =
                            category === "Competitive Replacement"
                              ? "Competitive sales"
                              : category === "Growth Signals"
                                ? "Growth scale"
                                : category === "Targeting or Prospecting"
                                  ? "Education creative"
                                  : card.title;

                          return (
                            <button
                              key={card.id}
                              type="button"
                              className={cardClassName}
                              onClick={() => {
                                const nextDrip = isSelected ? null : card.drip;
                                setSelectedDrip(nextDrip);
                              }}
                            >
                              <div className={Styles.newVersionCardOrbWrapper}>
                                <AnimatedOrb
                                  templateName={backgroundName}
                                  className={Styles.newVersionCardOrb}
                                  size={160}
                                />
                              </div>
                              {card.aiRecommended && (
                                <span className={Styles.newVersionAiBadgeWrapper}>
                                  <Tooltip
                                    content={
                                      card.recommendationReasoning ? (
                                        <div className={Styles.newVersionAiBadgeTooltip}>
                                          {card.recommendationReasoning}
                                        </div>
                                      ) : undefined
                                    }
                                    placement="top"
                                    disabled={!card.recommendationReasoning}
                                  >
                                    <span className={Styles.newVersionAiBadge}>
                                      AI Recommends
                                      {card.recommendationReasoning && <Info size={12} strokeWidth={2.5} aria-hidden />}
                                    </span>
                                  </Tooltip>
                                </span>
                              )}
                              <div className={Styles.newVersionCardContent}>
                                <div className={Styles.newVersionCardHeader}>
                                  <span className={Styles.newVersionCheckCircle}>
                                    {isSelected ? <Check size={12} strokeWidth={3} color="white" /> : null}
                                  </span>
                                  <div className={Styles.newVersionCardTitleArea}>
                                    <span className={Styles.newVersionCardTitle}>{card.title}</span>
                                    <span className={Styles.newVersionCardDescription}>{card.description}</span>
                                  </div>
                                </div>
                                <div className={Styles.newVersionCardFooter}>
                                  <div className={Styles.newVersionChannelIcons}>
                                    {card.channels.map((ch) =>
                                      ch === "EMAIL" ? (
                                        <img key={ch} src={IconMail} alt="" aria-hidden />
                                      ) : ch === "LINKEDIN" ? (
                                        <img key={ch} src={IconLinkedIn} alt="" aria-hidden />
                                      ) : ch === "CALL" ? (
                                        <img key={ch} src={IconPhone} alt="" aria-hidden />
                                      ) : null
                                    )}
                                  </div>
                                  <div className={Styles.newVersionFooterRight}>
                                    {card.inUse && (
                                      <span className={Styles.newVersionInUseBadge}>
                                        <span className={Styles.newVersionInUseDot} aria-hidden />
                                        Currently assigned
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
