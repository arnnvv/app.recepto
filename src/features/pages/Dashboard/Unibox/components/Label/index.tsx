import React from "react";
import Styles from "./index.module.scss";

export type LabelType =
  | "Interested"
  | "Not interested"
  | "Hard no"
  | "Introduction"
  | "Not the right person"
  | "Forwarded to the right person"
  | "Asked to circle back later"
  | "Out of the office"
  | "Meeting booked"
  | "Unclassified"
  | null;

interface LabelProps {
  label: LabelType;
  className?: string;
}

const Label: React.FC<LabelProps> = ({ label, className = "" }) => {
  if (!label) {
    return (
      <span className={[Styles.label, Styles.labelUnclassified, className].filter(Boolean).join(" ")}>
        Unclassified
      </span>
    );
  }

  const labelClass =
    label === "Interested"
      ? Styles.labelPositive
      : label === "Not interested"
        ? Styles.labelNotInterested
        : label === "Hard no"
          ? Styles.labelNegative
          : label === "Introduction"
            ? Styles.labelInfo
            : label === "Not the right person"
              ? Styles.labelWarning
              : label === "Forwarded to the right person"
                ? Styles.labelForwarded
                : label === "Asked to circle back later"
                  ? Styles.labelNeutral
                  : label === "Out of the office"
                    ? Styles.labelBlue
                    : label === "Meeting booked"
                      ? Styles.labelMeeting
                      : Styles.labelUnclassified;

  return <span className={[Styles.label, labelClass, className].filter(Boolean).join(" ")}>{label}</span>;
};

export default Label;
