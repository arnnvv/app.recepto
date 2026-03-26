import styles from "./index.module.scss";
import CloseIcon from "@assets/icons/leadsidebar/close.svg";
import { forwardRef } from "react";

interface SidebarProps {
  header: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  footer: React.ReactNode;
  className?: string;
}

const Sidebar = forwardRef<HTMLDivElement, SidebarProps>(({ header, children, footer, onClose, className }, ref) => {
  return (
    <div className={`${styles.sidebar}`} ref={ref}>
      <div className={styles.sidebarHeader}>
        <div className={styles.sidebarHeaderText}>{header}</div>
        <div className={styles.sidebarHeaderCloseButton} onClick={onClose}>
          <img className={styles.sidebarHeaderCloseButtonIcon} src={CloseIcon} alt="Close" />
        </div>
      </div>
      <div className={`${styles.sidebarContent} ${className || ""}`}>{children}</div>
      <div className={styles.sidebarFooter}>{footer}</div>
    </div>
  );
});

Sidebar.displayName = "Sidebar";

export default Sidebar;
