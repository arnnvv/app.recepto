import { useState, useRef, useEffect, useMemo, useCallback, memo } from "react";
import Styles from "./index.module.scss";
import { ParsedMessage } from "@app/types";
import { formatParsedMessageKey } from "@utils/data-utils/leads";

export interface MessageProps {
  text: string;
  className?: string;
  lines?: number;
  lineHeight?: number;
  isAlwaysExpanded?: boolean;
  btnText?: string;
  isWeb?: boolean;
  parsedMessage?: ParsedMessage;
}

const CollapsibleMessage: React.FC<MessageProps> = memo(
  ({
    text,
    className = "",
    lines = 2,
    lineHeight = 19,
    isAlwaysExpanded = false,
    btnText = "Read more",
    isWeb = false,
    parsedMessage,
  }) => {
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [isExpandable, setIsExpandable] = useState<boolean>(false);
    const [isInitialized, setIsInitialized] = useState<boolean>(false);
    const contentRef = useRef<HTMLDivElement>(null);

    const content = useMemo(() => {
      if (isWeb && !parsedMessage?.unparsed) {
        return Object.entries(parsedMessage || {}).map(([key, value]) => {
          if (key === "tag" || key === "unparsed") {
            return null;
          }
          return (
            <div key={key} className={Styles.messageContentParsed}>
              <span className={Styles.messageContentParsedKey}>{formatParsedMessageKey(key)}</span> :{" "}
              <span className={Styles.messageContentParsedValue}>{value}</span>
            </div>
          );
        });
      }
      return text;
    }, [isWeb, parsedMessage, text]);

    useEffect(() => {
      if (!contentRef.current || isAlwaysExpanded) {
        setIsInitialized(true);
        return;
      }

      const element = contentRef.current;

      const checkHeight = () => {
        requestAnimationFrame(() => {
          const height = element.scrollHeight;
          const maxAllowedHeight = lineHeight * lines;
          setIsExpandable(height > maxAllowedHeight);
          setIsInitialized(true);
        });
      };

      const resizeObserver = new ResizeObserver(() => {
        checkHeight();
      });

      resizeObserver.observe(element);
      checkHeight();

      return () => {
        resizeObserver.disconnect();
      };
    }, [text, lines, lineHeight, isAlwaysExpanded]);

    const toggleExpand = useCallback(
      (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (isExpandable) {
          setIsExpanded((prev) => !prev);
        }
      },
      [isExpandable]
    );

    const contentStyle = useMemo(
      () => ({
        maxHeight: !isExpanded && isExpandable ? `${lineHeight * lines}px` : "none",
        lineHeight: `${lineHeight}px`,
        overflow: "hidden",
        transition: isInitialized ? "max-height 0.3s ease-in-out" : "none",
        wordBreak: "break-word" as const,
        overflowWrap: "break-word" as const,
        whiteSpace: "pre-wrap" as const,
      }),
      [isExpanded, isExpandable, lineHeight, lines, isInitialized]
    );

    const wrapperStyle = useMemo(
      () => ({
        maxWidth: "100%",
        whiteSpace: "pre-wrap" as const,
        opacity: isInitialized ? 1 : 0,
        transition: isInitialized ? "opacity 0.1s ease-in" : "none",
      }),
      [isInitialized]
    );

    return (
      <div className={`${Styles.message} ${className}`} style={wrapperStyle}>
        <div
          ref={contentRef}
          className={`${Styles.messageContent} ${!isExpanded && isExpandable ? Styles.messageContentCollapsed : ""}`}
          style={contentStyle}
        >
          {content}
        </div>
        {isExpandable && (
          <div className={`${Styles.messageButtonWrapper} ${isExpanded ? "" : "open"}`}>
            <button onClick={toggleExpand} className={Styles.messageButton}>
              {isExpanded ? "Show less" : btnText}
            </button>
          </div>
        )}
      </div>
    );
  }
);

CollapsibleMessage.displayName = "CollapsibleMessage";

export default CollapsibleMessage;
