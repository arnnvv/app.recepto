import { memo } from "react";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { useId } from "react";
import Styles from "./index.module.scss";
import BirdIcon from "@assets/animations/sleepy-bird.gif";
import { Check } from "lucide-react";

type AutomationType = "qualification" | "email" | "linkedin" | "phone";

interface AutomationTooltipProps {
  children: React.ReactNode;
  type: AutomationType;
  placement?: "top" | "bottom" | "left" | "right";
}

const AutomationTooltip = memo(({ children, type, placement = "top" }: AutomationTooltipProps) => {
  const tooltipId = useId();

  const getContent = () => {
    switch (type) {
      case "qualification":
        return {
          title: "Scout AI Agent",
          subtitle: "No junk policy",
          description: "Qualifies best leads for you to use for outreach or your CRMS",
          benefits: ["50% OFF on Email & LinkedIn", "1 credit per Phone"],
        };
      case "email":
        return {
          title: "Email Enrichment",
          subtitle: "50% OFF",
          description: "Auto-qualifying leads via Email",
          //   benefits: ["Instant qualification", "24/7 processing"],
        };
      case "linkedin":
        return {
          title: "LinkedIn Enrichment",
          subtitle: "50% OFF",
          description: "Auto-qualifying leads via LinkedIn",
          //   benefits: ["Instant qualification", "24/7 processing"],
        };
      case "phone":
        return {
          title: "Phone Enrichment",
          subtitle: "1 credit",
          description: "Auto-enriching leads with phone numbers",
          //   benefits: ["Instant enrichment", "24/7 processing"],
        };
      default:
        return {
          title: "Automation Active",
          subtitle: "",
          description: "AI agent working on auto-pilot",
          benefits: [],
        };
    }
  };

  const content = getContent();

  return (
    <>
      <div data-tooltip-id={tooltipId} className={Styles.automationTooltipTrigger}>
        {children}
      </div>
      <ReactTooltip
        id={tooltipId}
        place={placement}
        positionStrategy="fixed"
        render={() => (
          <div className={Styles.automationTooltip}>
            <div className={Styles.automationTooltipHeader}>
              <div className={Styles.automationTooltipAvatar}>
                <img src={BirdIcon} alt="AI Agent" className={Styles.automationTooltipAvatarImage} />
              </div>
              <div className={Styles.automationTooltipHeaderContent}>
                <div className={Styles.automationTooltipTitle}>{content.title}</div>
                {content.subtitle && <div className={Styles.automationTooltipSubtitle}>{content.subtitle}</div>}
              </div>
            </div>
            <div className={Styles.automationTooltipDescription}>{content.description}</div>
            {content.benefits && content.benefits.length > 0 && (
              <div className={Styles.automationTooltipBenefits}>
                {content.benefits.map((benefit, index) => (
                  <div key={index} className={Styles.automationTooltipBenefit}>
                    <Check size={12} className={Styles.automationTooltipBenefitIcon} />
                    <span>{benefit}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        style={{
          backgroundColor: "white",
          padding: "0",
          borderRadius: "12px",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
          zIndex: 10000,
          maxWidth: "min(320px, calc(100vw - 32px))",
          wordWrap: "break-word",
          overflowWrap: "break-word",
          textAlign: "left",
        }}
        border="1px solid rgba(0, 0, 0, 0.06)"
        opacity={1}
        noArrow={false}
        clickable={true}
        delayShow={100}
        delayHide={0}
        offset={8}
      />
    </>
  );
});

AutomationTooltip.displayName = "AutomationTooltip";

export default AutomationTooltip;
