import React from "react";
import Styles from "./index.module.scss";

import ClockFilledIcon from "@assets/icons/new/clock-filled-blue.svg";
// import ClockIcon from "@assets/icons/new/clock.svg";
import EmployeesIcon from "@assets/icons/new/bi-people-dark-gray.svg";
import FundingIcon from "@assets/icons/new/money-bag-dark-gray.svg";
import LocationIcon from "@assets/icons/new/location-dark-gray.svg";
import IndustryIcon from "@assets/icons/new/industry.svg";
import { formatRelativeDate } from "@utils/date";
import { formatNumber } from "@utils/number";
import { getPlayColorScheme } from "@utils/color-scheme";
import ReactCountryFlag from "react-country-flag";
import { countryCodeMap } from "@utils/constants";
export type TagType = "time" | "employeeCount" | "fundingRound" | "location" | "deal" | "other" | "industry";

interface LeadTagProps {
  type: TagType;
  content: string | number | Date;
  isRipple?: boolean;
  /** Play instance ID - use for color when type is "other" and tag is play-related */
  playId?: string;
}

const LeadTag: React.FC<LeadTagProps> = ({
  type,
  content,
  playId,
  // isRipple = false,
}) => {
  // Use global color scheme function

  const renderIcon = () => {
    switch (type) {
      case "time":
        return ClockFilledIcon;
      case "employeeCount":
        return EmployeesIcon;
      case "fundingRound":
        return FundingIcon;
      case "location":
        return LocationIcon;
      case "industry":
        return IndustryIcon;
      default:
        return null;
    }
  };

  const formatContent = () => {
    switch (type) {
      case "time":
        return formatRelativeDate(content as Date);
      case "employeeCount":
        return `${formatNumber(content as number)}+ Employees`;
      case "location":
        if (content?.toString()?.toLowerCase() === "null") return "Undisclosed";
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
  const locationCountryCode = type === "location" && content ? countryCodeMap(content.toString()) : "";

  const getTagStyle = () => {
    if (type === "other" && intentColorScheme) {
      return {
        "--bg-color": intentColorScheme.background,
        "--text-color": intentColorScheme.text,
        "--border-color": intentColorScheme.primary,
        backgroundColor: intentColorScheme.background,
        color: intentColorScheme.text,
        borderColor: intentColorScheme.primary,
      } as React.CSSProperties;
    }
    return {};
  };

  return (
    <div className={[Styles.leadTag, Styles[type]].join(" ")} style={getTagStyle()}>
      {type === "other" && intentColorScheme && (
        <span className={Styles.leadTagColorDot} style={{ backgroundColor: intentColorScheme.primary }} />
      )}
      {type === "location" && locationCountryCode && (
        <ReactCountryFlag
          countryCode={locationCountryCode}
          svg
          className={Styles.leadTagFlag}
          style={{ width: "18px", height: "15px" }}
        />
      )}
      {icon && type != "location" && <img src={icon} alt="tag" className={Styles.leadTagIcon} />}
      <p className={Styles.leadTagText}>{`${formatContent()}`}</p>
    </div>
  );
};

export default LeadTag;
