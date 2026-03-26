import { useState, useRef, ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import styles from "./index.module.scss";

type TooltipProps = {
  children: ReactNode;
  content: ReactNode;
};

const Tooltip = ({ children, content }: TooltipProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState<"top" | "bottom" | "left" | "right">("top");
  const [coordinates, setCoordinates] = useState({ x: 0, y: 0 });
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const calculatePosition = () => {
    if (!containerRef.current || !tooltipRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let newPosition: "top" | "bottom" | "left" | "right" = "top";
    let x = 0;
    let y = 0;

    // Check if tooltip fits above
    if (containerRect.top - tooltipRect.height - 10 > 0) {
      newPosition = "top";
      x = containerRect.left + containerRect.width / 2;
      y = containerRect.top - 10;
    }
    // Check if tooltip fits below
    else if (containerRect.bottom + tooltipRect.height + 10 < viewportHeight) {
      newPosition = "bottom";
      x = containerRect.left + containerRect.width / 2;
      y = containerRect.bottom + 10;
    }
    // Check if tooltip fits to the right
    else if (containerRect.right + tooltipRect.width + 10 < viewportWidth) {
      newPosition = "right";
      x = containerRect.right + 10;
      y = containerRect.top + containerRect.height / 2;
    }
    // Default to left
    else {
      newPosition = "left";
      x = containerRect.left - 10;
      y = containerRect.top + containerRect.height / 2;
    }

    setPosition(newPosition);
    setCoordinates({ x, y });
  };

  useEffect(() => {
    if (isVisible) {
      calculatePosition();
    }
  }, [isVisible]);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 200);
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`${styles.tooltipContainer} ${isVisible ? styles.visible : ""}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {children}
      </div>
      {isVisible &&
        createPortal(
          <div
            ref={tooltipRef}
            className={`${styles.tooltipContent} ${styles[position]}`}
            style={{
              position: "fixed",
              left:
                position === "top" || position === "bottom"
                  ? coordinates.x
                  : position === "right"
                    ? coordinates.x
                    : coordinates.x,
              top: position === "top" ? coordinates.y : position === "bottom" ? coordinates.y : coordinates.y,
              transform:
                position === "top" || position === "bottom"
                  ? "translateX(-50%)"
                  : position === "left"
                    ? "translate(-100%, -50%)"
                    : "translateY(-50%)",
              zIndex: 9999,
            }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            {content}
          </div>,
          document.body
        )}
    </>
  );
};

export default Tooltip;
