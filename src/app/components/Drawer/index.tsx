import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import { X } from "lucide-react";
import Styles from "./index.module.scss";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}

const Drawer: React.FC<DrawerProps> = ({ isOpen, onClose, title, children, footer, width }) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsClosing(false);
      // Prevent body scrolling
      document.body.style.overflow = "hidden";
    } else {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
        document.body.style.overflow = "unset";
      }, 200); // Match CSS animation duration
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!shouldRender) return null;

  return ReactDOM.createPortal(
    <>
      <div className={Styles.overlay} onClick={onClose} />
      <div className={`${Styles.drawer} ${isClosing ? Styles.closing : ""}`} style={width ? { width } : undefined}>
        <div className={Styles.header}>
          <h2>{title}</h2>
          <button className={Styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className={Styles.content}>{children}</div>

        {footer && <div className={Styles.footer}>{footer}</div>}
      </div>
    </>,
    document.body
  );
};

export default Drawer;
