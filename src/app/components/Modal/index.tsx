import Styles from "./index.module.scss";
import { X } from "lucide-react";

import React, { forwardRef, useEffect } from "react";

type Props = {
  title: string | React.ReactNode;
  action?: string | React.ReactNode;
  onClose?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  changeXStyle?: string;
  showCloseX?: boolean;
};

const ModalWrapper = forwardRef<HTMLDivElement, Props>((props, ref) => {
  const { title, action, onClose, children, footer, className, showCloseX = true, changeXStyle } = props;

  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose(e as unknown as React.MouseEvent);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className={Styles.modalWrapper} role="dialog" aria-modal="true">
      <div className={`${Styles.modalWrapperContent}${className ? ` ${className}` : ""}`} ref={ref}>
        {(title || showCloseX) && (
          <div className={Styles.modalWrapperContentHeader}>
            {title && <div style={{ width: "100%" }}>{title}</div>}
            {showCloseX && (
              <div className={Styles.modalWrapperContentHeaderAction}>
                {action && <div>{action}</div>}
                <X
                  size={24}
                  className={`${Styles.modalWrapperContentHeaderActionClose} ${changeXStyle}`}
                  onClick={onClose}
                />
              </div>
            )}
          </div>
        )}
        <div className={Styles.modalWrapperContentBody}>{children}</div>
        {footer && <div className={Styles.modalWrapperContentFooter}>{footer}</div>}
      </div>
    </div>
  );
});

export default ModalWrapper;
