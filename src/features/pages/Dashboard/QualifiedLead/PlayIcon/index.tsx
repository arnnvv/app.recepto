import { useMemo } from "react";
import Styles from "./index.module.scss";
import AllPlaysIcon from "@assets/icons/qualifiedLead/all-play.svg";
import ProfileGraphic from "@assets/icons/play-filter/profile-graphic.svg";
import { getPlayColorScheme } from "@utils/color-scheme";
import { leadFilterMap, LeadFilterOptionsEnum, QualifiedLeadViewEnum } from "@utils/constants";
import HighIntentIcon from "@assets/icons/lead/intent-type/high-intent.svg";
import CompetitiveIntelligenceIcon from "@assets/icons/lead/intent-type/competitive-intent.svg";
import CompanyGrowthIcon from "@assets/icons/lead/intent-type/company-intent.svg";
import RelationshipNetworkIcon from "@assets/icons/lead/intent-type/networking-intent.svg";
import MarketSignalsIcon from "@assets/icons/lead/intent-type/marketing-intent.svg";
import CustomTriggerIcon from "@assets/icons/lead/intent-type/custom-trigger.svg";
import IdealCustomerActivityIcon from "@assets/icons/lead/intent-type/ideal-customer-activity.svg";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { useAppSelector } from "@store";
import { selectQualifiedLeadViewFilter } from "@store/slices/filter";

export interface PlayIconHeaderProps {
  selectedPlayId: string | null;
  selectedIntentFilter?: string;
  playTitle?: string;
}

export const PlayIconHeader = ({ selectedPlayId, selectedIntentFilter, playTitle }: PlayIconHeaderProps) => {
  const qualifiedLeadViewFilter = useAppSelector(selectQualifiedLeadViewFilter);

  const getIntentFilterIcon = (filter: LeadFilterOptionsEnum | null | undefined) => {
    if (!filter) {
      return null;
    }

    switch (filter) {
      case LeadFilterOptionsEnum.HIGH_INTENT:
        return HighIntentIcon;
      case LeadFilterOptionsEnum.WORKFORCE_SIGNALS:
        return MarketSignalsIcon;
      case LeadFilterOptionsEnum.COMPANY_GROWTH:
        return CompanyGrowthIcon;
      case LeadFilterOptionsEnum.RELATIONSHIP_NETWORK:
        return RelationshipNetworkIcon;
      case LeadFilterOptionsEnum.COMPETITIVE_INTELLIGENCE:
        return CompetitiveIntelligenceIcon;
      case LeadFilterOptionsEnum.CUSTOM_TRIGGER:
        return CustomTriggerIcon;
      case LeadFilterOptionsEnum.IDEAL_CUSTOMER_ACTIVITY:
        return IdealCustomerActivityIcon;
    }
  };

  const { intentFilterIcon, intentFilterLabel } = useMemo(() => {
    if (!selectedIntentFilter) {
      return { intentFilterIcon: null, intentFilterLabel: "" };
    }

    const intentEnum = selectedIntentFilter as LeadFilterOptionsEnum;
    return {
      intentFilterIcon: getIntentFilterIcon(intentEnum),
      intentFilterLabel: leadFilterMap(intentEnum),
    };
  }, [selectedIntentFilter, qualifiedLeadViewFilter]);

  // If no play is selected, show the default icon

  if (!selectedPlayId && qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL) {
    return (
      <img
        src={intentFilterIcon ? intentFilterIcon : AllPlaysIcon}
        alt={`${intentFilterLabel || "Selected intent"} icon`}
        className={Styles.allPlaysIcon}
      />
    );
  }

  if (!selectedPlayId && qualifiedLeadViewFilter !== QualifiedLeadViewEnum.MANUAL) {
    return <img src={AllPlaysIcon} alt="All Plays Icon" className={Styles.allPlaysIcon} />;
  }

  // Generate color scheme for the selected play
  const colorScheme = getPlayColorScheme(selectedPlayId ?? playTitle ?? "");
  const PlayIcon = getIconForPlay(playTitle || "");

  return (
    <div className={Styles.playIconContainer}>
      <div
        className={Styles.playCircle}
        style={
          {
            "--primary-color": colorScheme.primary,
            "--background-color": colorScheme.background,
          } as React.CSSProperties
        }
      >
        <img src={ProfileGraphic} alt="Profile" className={Styles.profileIcon} />
      </div>
      {playTitle && (
        <div className={Styles.playIconBadge} style={{ backgroundColor: colorScheme.primary }}>
          <PlayIcon className={Styles.playIconSmall} size={12} strokeWidth={2.5} color="white" />
        </div>
      )}
    </div>
  );
};
