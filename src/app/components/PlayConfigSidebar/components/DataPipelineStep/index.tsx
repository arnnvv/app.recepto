import { Check, type LucideIcon } from "lucide-react";
import { Icon } from "@iconify/react";
import CustomSlider from "@components/CustomSlider";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconCredit from "@assets/icons/new/credit-icon.svg";
import Styles from "./index.module.scss";

export type DataPipelineStepProps = {
  automationEnabled: boolean;
  autoEnrichPhone: boolean;
  credit: number;
  onAutomationChange: (enabled: boolean) => void;
  onAutoEnrichPhoneChange: (enabled: boolean) => void;
  onCreditChange: (value: number) => void;
  IconComponent: LucideIcon;
};

const DataPipelineStep: React.FC<DataPipelineStepProps> = ({
  automationEnabled,
  autoEnrichPhone,
  credit,
  onAutomationChange,
  onAutoEnrichPhoneChange,
  onCreditChange,
  IconComponent,
}) => {
  const sectionClassName = Styles.dataPipelineStep;
  const leadQualificationSectionClassName = Styles.dataPipelineStepSection;
  const dataEnrichmentSectionClassName = Styles.dataPipelineStepSection;
  const manualOptionClassName = [
    Styles.dataPipelineStepModeOption,
    !automationEnabled ? Styles.dataPipelineStepModeOptionSelected : "",
  ]
    .filter(Boolean)
    .join(" ");
  const scoutOptionClassName = [
    Styles.dataPipelineStepModeOption,
    automationEnabled ? Styles.dataPipelineStepModeOptionSelected : "",
  ]
    .filter(Boolean)
    .join(" ");
  const emailRowClassName = [
    Styles.dataPipelineStepEnrichmentRow,
    Styles.dataPipelineStepEnrichmentRowLocked,
    Styles.dataPipelineStepEnrichmentRowSelected,
  ]
    .filter(Boolean)
    .join(" ");
  const phoneRowClassName = [
    Styles.dataPipelineStepEnrichmentRow,
    autoEnrichPhone ? Styles.dataPipelineStepEnrichmentRowSelected : "",
  ]
    .filter(Boolean)
    .join(" ");
  const phoneCheckboxClassName = [
    Styles.dataPipelineStepCheckbox,
    autoEnrichPhone ? Styles.dataPipelineStepCheckboxChecked : "",
  ]
    .filter(Boolean)
    .join(" ");
  const phoneCheckboxId = "data-pipeline-step-phone-enrichment";

  return (
    <div className={sectionClassName}>
      <section className={leadQualificationSectionClassName}>
        <div className={Styles.dataPipelineStepSectionHeader}>
          <h3 className={Styles.dataPipelineStepSectionTitle}>Lead Qualification</h3>
          <p className={Styles.dataPipelineStepSectionDescription}>
            Choose whether leads are reviewed manually or auto-qualified by Scout.
          </p>
        </div>

        <div className={Styles.dataPipelineStepModeGrid}>
          <button
            type="button"
            className={manualOptionClassName}
            onClick={() => onAutomationChange(false)}
            aria-pressed={!automationEnabled}
          >
            <div className={Styles.dataPipelineStepModeOptionTopRow}>
              <div className={Styles.dataPipelineStepModeOptionIdentity}>
                <div className={Styles.dataPipelineStepModeOptionIcon}>
                  <IconComponent size={22} />
                </div>
                <div className={Styles.dataPipelineStepModeOptionText}>
                  <div className={Styles.dataPipelineStepModeOptionTitleRow}>
                    <span className={Styles.dataPipelineStepModeOptionTitle}>Manual Review</span>
                    {!automationEnabled && (
                      <span className={Styles.dataPipelineStepModeOptionStateBadge}>Selected</span>
                    )}
                  </div>
                  <p className={Styles.dataPipelineStepModeOptionSummary}>
                    You review leads yourself before they move into outreach.
                  </p>
                </div>
              </div>
              <div className={Styles.dataPipelineStepModeOptionIndicator} aria-hidden="true">
                {!automationEnabled && <Check size={14} strokeWidth={3} />}
              </div>
            </div>

            <ul className={Styles.dataPipelineStepModeOptionList}>
              <li className={Styles.dataPipelineStepModeOptionListItem}>
                <Check size={14} className={Styles.dataPipelineStepModeOptionListIcon} />
                <span>Maximum control over who gets approved</span>
              </li>
              <li className={Styles.dataPipelineStepModeOptionListItem}>
                <Check size={14} className={Styles.dataPipelineStepModeOptionListIcon} />
                <span>Best for lower volume or highly nuanced plays</span>
              </li>
            </ul>

            <div className={Styles.dataPipelineStepModeOptionFooter}>
              <span className={Styles.dataPipelineStepModeOptionPrice}>Standard price</span>
              <span className={Styles.dataPipelineStepModeOptionMeta}>Slower, full control</span>
            </div>
          </button>

          <button
            type="button"
            className={scoutOptionClassName}
            onClick={() => onAutomationChange(true)}
            aria-pressed={automationEnabled}
          >
            <div className={Styles.dataPipelineStepModeOptionTopRow}>
              <div className={Styles.dataPipelineStepModeOptionIdentity}>
                <div className={Styles.dataPipelineStepModeOptionIcon}>
                  <Icon icon="mdi:robot-outline" width={22} height={22} />
                </div>
                <div className={Styles.dataPipelineStepModeOptionText}>
                  <div className={Styles.dataPipelineStepModeOptionTitleRow}>
                    <span className={Styles.dataPipelineStepModeOptionTitle}>Scout AI Agent</span>
                    <span className={Styles.dataPipelineStepModeOptionBadge}>Pro</span>
                    {automationEnabled && <span className={Styles.dataPipelineStepModeOptionStateBadge}>Selected</span>}
                  </div>
                  <p className={Styles.dataPipelineStepModeOptionSummary}>
                    Scout qualifies leads instantly and keeps processing throughout the day.
                  </p>
                </div>
              </div>
              <div className={Styles.dataPipelineStepModeOptionIndicator} aria-hidden="true">
                {automationEnabled && <Check size={14} strokeWidth={3} />}
              </div>
            </div>

            <ul className={Styles.dataPipelineStepModeOptionList}>
              <li className={Styles.dataPipelineStepModeOptionListItem}>
                <Check size={14} className={Styles.dataPipelineStepModeOptionListIcon} />
                <span>Instant qualification without manual review queues</span>
              </li>
              <li className={Styles.dataPipelineStepModeOptionListItem}>
                <Check size={14} className={Styles.dataPipelineStepModeOptionListIcon} />
                <span>Continuous 24/7 processing with a controllable daily budget</span>
              </li>
            </ul>

            <div className={Styles.dataPipelineStepModeOptionFooter}>
              <span className={Styles.dataPipelineStepModeOptionPrice}>
                <strong>50% off</strong> enrichment / lead
              </span>
              <span className={Styles.dataPipelineStepModeOptionMeta}>Fastest path to outreach-ready leads</span>
            </div>
          </button>
        </div>

        {automationEnabled && (
          <div className={Styles.dataPipelineStepBudgetPanel}>
            <div className={Styles.dataPipelineStepBudgetPanelHeader}>
              <div className={Styles.dataPipelineStepBudgetPanelCopy}>
                <h4 className={Styles.dataPipelineStepBudgetPanelTitle}>Scout Daily Budget</h4>
                <p className={Styles.dataPipelineStepBudgetPanelDescription}>
                  Set how many credits Scout can use each day to qualify leads automatically.
                </p>
              </div>

              <div className={Styles.dataPipelineStepBudgetValue}>
                <div className={Styles.dataPipelineStepBudgetValueAmount}>
                  <img className={Styles.dataPipelineStepBudgetValueIcon} src={IconCredit} alt="Credits" />
                  <span className={Styles.dataPipelineStepBudgetValueNumber}>{credit}</span>
                </div>
                <span className={Styles.dataPipelineStepBudgetValueUnit}>credits/day</span>
              </div>
            </div>

            <div className={Styles.dataPipelineStepBudgetSlider}>
              <CustomSlider value={credit} onChange={onCreditChange} variant="secondary" step={5} min={0} max={200} />
            </div>

            <div className={Styles.dataPipelineStepBudgetScale}>
              <span>Lower volume</span>
              <span>Higher throughput</span>
            </div>
          </div>
        )}
      </section>

      <section className={dataEnrichmentSectionClassName}>
        <div className={Styles.dataPipelineStepSectionHeader}>
          <h3 className={Styles.dataPipelineStepSectionTitle}>Contact Data To Collect</h3>
          <p className={Styles.dataPipelineStepSectionDescription}>
            Choose what data Recepto should gather for each qualified lead.
          </p>
        </div>

        <div className={Styles.dataPipelineStepEnrichmentList}>
          <div className={emailRowClassName}>
            <div className={Styles.dataPipelineStepEnrichmentRowMain}>
              <div className={Styles.dataPipelineStepEnrichmentRowIconStack}>
                <img src={IconMail} alt="Email" className={Styles.dataPipelineStepDataEnrichmentIcon} />
                <img src={IconLinkedIn} alt="LinkedIn" className={Styles.dataPipelineStepDataEnrichmentIcon} />
              </div>

              <div className={Styles.dataPipelineStepEnrichmentRowContent}>
                <div className={Styles.dataPipelineStepEnrichmentRowTitleRow}>
                  <span className={Styles.dataPipelineStepEnrichmentRowTitle}>Email & LinkedIn</span>
                  <span className={Styles.dataPipelineStepEnrichmentRowStatus}>Included</span>
                </div>
                <p className={Styles.dataPipelineStepEnrichmentRowDescription}>
                  Always collected for qualified leads by default.
                </p>
              </div>
            </div>

            <div className={Styles.dataPipelineStepEnrichmentRowTrailing}>
              <div className={Styles.dataPipelineStepCheckboxLocked}>
                <Check size={14} strokeWidth={3} />
              </div>
            </div>
          </div>

          <label htmlFor={phoneCheckboxId} className={phoneRowClassName}>
            <input
              id={phoneCheckboxId}
              type="checkbox"
              checked={autoEnrichPhone}
              onChange={() => onAutoEnrichPhoneChange(!autoEnrichPhone)}
              className={Styles.dataPipelineStepEnrichmentRowInput}
            />

            <div className={Styles.dataPipelineStepEnrichmentRowMain}>
              <div className={Styles.dataPipelineStepEnrichmentRowIconBox}>
                <img src={IconPhone} alt="Phone" className={Styles.dataPipelineStepDataEnrichmentIcon} />
              </div>

              <div className={Styles.dataPipelineStepEnrichmentRowContent}>
                <div className={Styles.dataPipelineStepEnrichmentRowTitleRow}>
                  <span className={Styles.dataPipelineStepEnrichmentRowTitle}>Phone Numbers</span>
                  <span className={Styles.dataPipelineStepEnrichmentRowPrice}>
                    +1
                    <img src={IconCredit} alt="credit" /> / successful lead
                  </span>
                </div>
                <p className={Styles.dataPipelineStepEnrichmentRowDescription}>
                  Attempt phone enrichment after a lead has been qualified.
                </p>
              </div>
            </div>

            <div className={Styles.dataPipelineStepEnrichmentRowTrailing}>
              <div className={phoneCheckboxClassName}>{autoEnrichPhone && <Check size={14} strokeWidth={3} />}</div>
            </div>
          </label>
        </div>

        <p className={Styles.dataPipelineStepEnrichmentNote}>
          Phone enrichment only adds credits when a valid phone number is successfully found.
        </p>
      </section>
    </div>
  );
};

export default DataPipelineStep;
