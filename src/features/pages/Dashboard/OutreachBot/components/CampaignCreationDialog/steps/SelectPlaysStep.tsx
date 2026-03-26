import React from "react";
import { Check, Users } from "lucide-react";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getPlayColorScheme } from "@utils/color-scheme";
import IconMail from "@app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@app/assets/images/template_module/linkedinlogo.svg";
import Styles from "../index.module.scss";

interface EligiblePlay {
  id: string;
  title: string;
  description: string;
  decisionMakers: number;
  emailsSent: number;
  linkedinsSent: number;
}

interface SelectPlaysStepProps {
  eligiblePlaysForMultiSelect: EligiblePlay[];
  selectedPlayIds: string[];
  setSelectedPlayIds: React.Dispatch<React.SetStateAction<string[]>>;
}

const rootClassName = Styles.aiOnboardingPanel;
const panelInnerCol = Styles.panelInnerCol;
const stepDescription = Styles.stepDescription;
const emptyBlock = Styles.emptyBlock;
const emptyBlockIcon = Styles.emptyBlockIcon;
const emptyBlockTitle = Styles.emptyBlockTitle;
const emptyBlockDescription = Styles.emptyBlockDescription;
const templateList = Styles.templateList;
const templateOption = Styles.templateOption;
const selected = Styles.selected;
const optionHeader = Styles.optionHeader;
const templateNameRow = Styles.templateNameRow;
const playCopyOptionIconBadge = Styles.playCopyOptionIconBadge;
const templateName = Styles.templateName;
const checkIcon = Styles.checkIcon;
const templateDescription = Styles.templateDescription;
const playCopyOptionStats = Styles.playCopyOptionStats;
const playCopyOptionStat = Styles.playCopyOptionStat;
const playCopyOptionStatIcon = Styles.playCopyOptionStatIcon;

export function SelectPlaysStep({
  eligiblePlaysForMultiSelect,
  selectedPlayIds,
  setSelectedPlayIds,
}: SelectPlaysStepProps) {
  return (
    <div className={rootClassName}>
      <div className={panelInnerCol}>
        <p className={stepDescription}>
          Select one or more plays you want to include in this campaign. The same sequence and configuration will be
          applied to all of them.
        </p>
        {eligiblePlaysForMultiSelect.length === 0 ? (
          <div className={emptyBlock}>
            <div className={emptyBlockIcon}>
              <Check size={32} strokeWidth={1.5} />
            </div>
            <p className={emptyBlockTitle}>All plays configured</p>
            <p className={emptyBlockDescription}>
              All active plays already have a sequence assigned. Remove an existing sequence to reconfigure it or create
              a new play.
            </p>
          </div>
        ) : (
          <div className={templateList}>
            {eligiblePlaysForMultiSelect.map((play) => {
              const isSelected = selectedPlayIds.includes(play.id);
              const playColor = getPlayColorScheme(play.id);
              const PlayIcon = getIconForPlay(play.title);
              const optionClassName = [templateOption, isSelected ? selected : ""].filter(Boolean).join(" ");

              const handleToggle = () => {
                setSelectedPlayIds((prev) =>
                  prev.includes(play.id) ? prev.filter((id) => id !== play.id) : [...prev, play.id]
                );
              };

              return (
                <button key={play.id} type="button" className={optionClassName} onClick={handleToggle}>
                  <div className={optionHeader}>
                    <div className={templateNameRow}>
                      <span className={playCopyOptionIconBadge} style={{ backgroundColor: playColor.primary }}>
                        <PlayIcon size={14} strokeWidth={2.5} color="white" />
                      </span>
                      <span className={templateName} title={play.title}>
                        {play.title}
                      </span>
                      {isSelected && <Check size={16} className={checkIcon} aria-hidden />}
                    </div>
                  </div>
                  {play.description ? <span className={templateDescription}>{play.description}</span> : null}
                  <div className={playCopyOptionStats}>
                    <span className={playCopyOptionStat} title={`${play.decisionMakers} decision makers`}>
                      <Users size={12} strokeWidth={2} aria-hidden />
                      <span>{play.decisionMakers}</span>
                    </span>
                    <span className={playCopyOptionStat} title={`${play.emailsSent} emails sent`}>
                      <img src={IconMail} alt="" className={playCopyOptionStatIcon} aria-hidden />
                      <span>{play.emailsSent}</span>
                    </span>
                    <span className={playCopyOptionStat} title={`${play.linkedinsSent} LinkedIn sent`}>
                      <img src={IconLinkedIn} alt="" className={playCopyOptionStatIcon} aria-hidden />
                      <span>{play.linkedinsSent}</span>
                    </span>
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
