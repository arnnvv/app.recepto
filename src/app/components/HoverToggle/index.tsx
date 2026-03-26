import { memo } from "react";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";

export interface HoverToggleProps extends React.HTMLAttributes<HTMLDivElement> {
  text?: string;
  icon?: string;
}

const HoverToggle = memo(
  ({ text = "OPEN", icon = "cuida:sidebar-expand-outline", className, ...props }: HoverToggleProps) => (
    <div className={[Styles.hoverToggle, className].filter(Boolean).join(" ")} {...props}>
      <div className={Styles.hoverToggleButton}>
        <Icon icon={icon} width={20} height={20} className={Styles.hoverToggleIcon} />
        <span className={Styles.hoverToggleText}>{text}</span>
      </div>
    </div>
  )
);

HoverToggle.displayName = "HoverToggle";

export default HoverToggle;
