import React from "react";
import Styles from "./index.module.scss";
import OutreachStatusIcon from "@components/OutreachStatusIcon";

import ClockFilledIcon from "@assets/icons/new/clock-filled-blue.svg";
// import ClockIcon from "@assets/icons/new/clock.svg";
import EmployeesIcon from "@assets/icons/new/bi-people-dark-gray.svg";
import FundingIcon from "@assets/icons/new/money-bag-dark-gray.svg";
import IndustryIcon from "@assets/icons/new/industry.svg";
import { formatFoundDaysAgo } from "@utils/date";
import { formatNumber } from "@utils/number";
import { getPlayColorScheme } from "@utils/color-scheme";
import { countryCodeMap } from "@utils/constants";
import ReactCountryFlag from "react-country-flag";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import type { OutreachStatusIconKey, OutreachStatusTone } from "@utils/outreach-status";

export type TagType =
  | "time"
  | "employeeCount"
  | "fundingRound"
  | "location"
  | "deal"
  | "other"
  | "industry"
  | "outreachStatus";

interface QualifiedLeadTagProps {
  type: TagType;
  content: string | number | Date;
  /** Play instance ID - use for color when type is "other" and tag is play-related */
  playId?: string;
  outreachTone?: OutreachStatusTone;
  outreachIcon?: OutreachStatusIconKey;
}

const OUTREACH_TONE_STYLES: Record<OutreachStatusTone, React.CSSProperties> = {
  brand: {
    "--lead-tag-status-bg": "#f0f5ff",
    "--lead-tag-status-border": "#c2d7ff",
    "--lead-tag-status-text": "#1e47c7",
  } as React.CSSProperties,
  warning: {
    "--lead-tag-status-bg": "#fffaeb",
    "--lead-tag-status-border": "#fedf89",
    "--lead-tag-status-text": "#b54708",
  } as React.CSSProperties,
  success: {
    "--lead-tag-status-bg": "#ecfdf3",
    "--lead-tag-status-border": "#abefc6",
    "--lead-tag-status-text": "#067647",
  } as React.CSSProperties,
  neutral: {
    "--lead-tag-status-bg": "#f2f4f7",
    "--lead-tag-status-border": "#d0d5dd",
    "--lead-tag-status-text": "#475467",
  } as React.CSSProperties,
  error: {
    "--lead-tag-status-bg": "#fef3f2",
    "--lead-tag-status-border": "#fecdca",
    "--lead-tag-status-text": "#b42318",
  } as React.CSSProperties,
};

const QualifiedLeadTag: React.FC<QualifiedLeadTagProps> = ({
  type,
  content,
  playId,
  outreachTone = "warning",
  outreachIcon = "skipped",
}) => {
  const renderIcon = () => {
    switch (type) {
      case "time":
        return ClockFilledIcon;
      case "employeeCount":
        return EmployeesIcon;
      case "fundingRound":
        return FundingIcon;
      case "industry":
        return IndustryIcon;
      default:
        return null;
    }
  };

  const formatContent = () => {
    switch (type) {
      case "time":
        return formatFoundDaysAgo(content as Date);
      case "employeeCount":
        return `${formatNumber(content as number)}+`;
      case "location":
        if (content.toString().toLowerCase() === "null") return "Undisclosed";
        return content.toString();
      case "deal":
        return content.toString();
      case "other":
        return content.toString();
      default:
        return content;
    }
  };

  const icon = renderIcon();

  const intentColorScheme = type === "other" ? getPlayColorScheme(playId ?? content.toString()) : null;
  const PlayIcon = type === "other" ? getIconForPlay(content.toString()) : null;
  const effectiveOutreachTone = type === "outreachStatus" && outreachIcon === "pending" ? "neutral" : outreachTone;
  const intentStyles: React.CSSProperties | undefined =
    type === "other" && intentColorScheme
      ? ({
          "--lead-tag-dot-color": intentColorScheme.primary,
          "--lead-tag-background-color": intentColorScheme.background,
          // "--lead-tag-text-color": intentColorScheme.text,
        } as React.CSSProperties)
      : type === "outreachStatus"
        ? OUTREACH_TONE_STYLES[effectiveOutreachTone]
        : undefined;

  const getLocationCountryCode = (location: string) => {
    if (!location) {
      return "";
    }

    if (!location || location.toLowerCase() === "null") {
      return "";
    }

    return countryCodeMap(location) ?? "";
  };
  const locationCountryCode = type === "location" && content ? getLocationCountryCode(content.toString()) : "";

  const formattedContent = formatContent();
  const tagTitle = type === "other" ? content.toString() : undefined;

  return (
    <div className={[Styles.leadTag, Styles[type]].filter(Boolean).join(" ")} style={intentStyles} title={tagTitle}>
      {type === "other" && PlayIcon && intentColorScheme && (
        <div className={Styles.leadTagPlayIconBadge} style={{ backgroundColor: intentColorScheme.primary }}>
          <PlayIcon className={Styles.leadTagPlayIcon} size={12} strokeWidth={2.5} color="white" />
        </div>
      )}
      {type === "outreachStatus" && (
        <OutreachStatusIcon icon={outreachIcon} size={14} className={Styles.leadTagStatusIcon} />
      )}
      {icon && type != "location" && <img src={icon} alt="tag" className={Styles.leadTagIcon} />}
      {type === "location" && locationCountryCode && (
        <ReactCountryFlag countryCode={locationCountryCode} svg className={Styles.leadTagFlag} />
      )}
      <p
        className={type === "other" ? Styles.leadTagOtherText : Styles.leadTagText}
        style={type === "other" && intentStyles ? { color: "var(--lead-tag-text-color)" } : undefined}
      >
        {`${formattedContent}`}
      </p>
    </div>
  );
};

export default QualifiedLeadTag;
