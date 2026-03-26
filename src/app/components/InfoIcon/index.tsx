import React from "react";
import { Info } from "lucide-react";
import Tooltip from "@components/Tooltip";
import styles from "./index.module.scss";

interface InfoIconProps {
  // Simple tooltip props (backward compatibility)
  tooltip?: string;
  size?: number;
  className?: string;
  placement?:
    | "top"
    | "bottom"
    | "left"
    | "right"
    | "top-start"
    | "top-end"
    | "bottom-start"
    | "bottom-end"
    | "left-start"
    | "left-end"
    | "right-start"
    | "right-end";

  // Enhanced tooltip props
  header?: string;
  description?: string;
  image?: {
    src: string;
    alt: string;
    blogLink?: string;
  };
  learnMore?: {
    text?: string;
    link?: string;
    external?: boolean;
  };
}

const InfoIcon: React.FC<InfoIconProps> = ({
  tooltip,
  header,
  description,
  image,
  learnMore,
  size = 16,
  className = "",
  placement = "top",
}) => {
  return (
    <Tooltip
      content={tooltip ? <div className={styles.tooltipContent}>{tooltip}</div> : undefined}
      header={header}
      description={description}
      image={image}
      learnMore={learnMore}
      placement={placement}
    >
      <div className={`${styles.infoIcon} ${className}`}>
        <Info size={size} />
      </div>
    </Tooltip>
  );
};

export default InfoIcon;
