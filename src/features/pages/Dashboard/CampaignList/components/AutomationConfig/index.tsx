import { memo, useMemo } from "react";
import AutomationTooltip from "./AutomationTooltip";
import Styles from "./index.module.scss";
import EmailIcon from "@app/assets/images/template_module/maillogo.svg";
import LinkedInIcon from "@app/assets/images/template_module/linkedinlogo.svg";
import PhoneIcon from "@app/assets/images/template_module/phonelogo.svg";

interface AutomationConfigProps {
  autoQualificationEnabled: boolean;
  autoPhoneEnrichEnabled: boolean;
}

const AutomationConfig = memo(({ autoQualificationEnabled, autoPhoneEnrichEnabled }: AutomationConfigProps) => {
  const iconsToShow = useMemo(() => {
    const icons: Array<{ src: string; alt: string; tooltip: string }> = [];

    if (autoQualificationEnabled) {
      icons.push({
        src: EmailIcon,
        alt: "Email",
        tooltip: "Qualifying leads with Email on auto-pilot",
      });
      icons.push({
        src: LinkedInIcon,
        alt: "LinkedIn",
        tooltip: "Qualifying leads with LinkedIn on auto-pilot",
      });
    }

    if (autoPhoneEnrichEnabled) {
      icons.push({
        src: PhoneIcon,
        alt: "Phone",
        tooltip: "Enriching leads with phone numbers on auto-pilot",
      });
    }

    return icons;
  }, [autoQualificationEnabled, autoPhoneEnrichEnabled]);

  const isQualificationEnabled = autoQualificationEnabled || autoPhoneEnrichEnabled;

  if (iconsToShow.length === 0) {
    return <span>-</span>;
  }

  const getAutomationType = (alt: string): "email" | "linkedin" | "phone" => {
    if (alt === "Email") return "email";
    if (alt === "LinkedIn") return "linkedin";
    return "phone";
  };

  return (
    <div className={Styles.automationConfig}>
      <div className={Styles.automationConfigIcons}>
        {isQualificationEnabled && (
          <AutomationTooltip type="qualification" placement="top">
            <div className={Styles.automationConfigQualificationBadge}></div>
          </AutomationTooltip>
        )}
        {iconsToShow.map((icon) => (
          <AutomationTooltip key={icon.alt} type={getAutomationType(icon.alt)} placement="top">
            <img src={icon.src} alt={icon.alt} className={Styles.automationConfigIcon} />
          </AutomationTooltip>
        ))}
      </div>
    </div>
  );
});

export default AutomationConfig;
