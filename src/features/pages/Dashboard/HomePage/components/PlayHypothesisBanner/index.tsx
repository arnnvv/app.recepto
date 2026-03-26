import { useState, useMemo, useEffect, useRef } from "react";
import Styles from "./index.module.scss";
import { getPlayColorScheme } from "@utils/color-scheme";

type PlayHypothesisBannerProps = {
  hypothesis?: string | null;
  playTitle?: string;
  playId?: string;
};

const PlayHypothesisBanner = ({ hypothesis, playTitle, playId }: PlayHypothesisBannerProps) => {
  const previousPlayTitleRef = useRef<string | undefined>(playTitle);
  const [isVisible, setIsVisible] = useState(true);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Get the full text to display
  const fullText = useMemo(() => {
    if (hypothesis) {
      return hypothesis;
    }
    return "Populate the play hypothesis.";
  }, [hypothesis]);

  // Reset visibility when play changes - show banner again when navigating to a different play
  useEffect(() => {
    // If play changed, reset visibility to show banner for the new play
    if (previousPlayTitleRef.current !== playTitle) {
      previousPlayTitleRef.current = playTitle;
      setIsVisible(true);
    }
  }, [playTitle]);

  // Typewriter effect
  useEffect(() => {
    if (!isVisible) {
      setDisplayedText("");
      setIsTyping(false);
      return;
    }

    setDisplayedText("");
    setIsTyping(true);
    let currentIndex = 0;

    const typeInterval = setInterval(() => {
      if (currentIndex < fullText.length) {
        setDisplayedText(fullText.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        setIsTyping(false);
        clearInterval(typeInterval);
      }
    }, 12); // Adjust speed here (lower = faster)

    return () => {
      clearInterval(typeInterval);
    };
  }, [fullText, isVisible]);

  const colorScheme = useMemo(() => {
    if (playId ?? playTitle) {
      return getPlayColorScheme(playId ?? playTitle ?? "");
    }
    // Default grey scheme if no play title
    return {
      primary: "rgb(107, 114, 128)",
      background: "rgba(243, 244, 246, 0.8)",
      text: "rgb(75, 85, 99)",
    };
  }, [playId, playTitle]);

  // Create unique gradient ID based on play title
  const gradientId = useMemo(() => {
    const sanitized = playTitle ? playTitle.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase() : "default";
    return `thunder-gradient-${sanitized}`;
  }, [playTitle]);

  if (!isVisible) {
    return null;
  }

  // Convert color to rgba for background with opacity
  const colorToRgba = (color: string, alpha: number) => {
    // Handle hex colors
    if (color.startsWith("#")) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    // Handle rgb colors
    if (color.startsWith("rgb")) {
      const rgbMatch = color.match(/\d+/g);
      if (rgbMatch && rgbMatch.length >= 3) {
        return `rgba(${rgbMatch[0]}, ${rgbMatch[1]}, ${rgbMatch[2]}, ${alpha})`;
      }
    }
    // Fallback
    return `rgba(107, 114, 128, ${alpha})`;
  };

  const primaryRgba = colorToRgba(colorScheme.primary, 0.15);
  const primaryRgbaLight = colorToRgba(colorScheme.primary, 0.08);
  const borderRgba = colorToRgba(colorScheme.primary, 0.2);

  return (
    <div
      className={Styles.playHypothesisBanner}
      style={{
        borderColor: borderRgba,
        background: `linear-gradient(to right, ${primaryRgbaLight}, ${primaryRgba})`,
      }}
    >
      <svg className={Styles.playHypothesisBannerGrid} width="100%" height="100%">
        <defs>
          <pattern id="play-hypothesis-grid-pattern" x="-1" y="-2" width="13" height="13" patternUnits="userSpaceOnUse">
            <path d="M 13 0 L 0 0 0 13" fill="transparent" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
          </pattern>
        </defs>
        <rect fill="url(#play-hypothesis-grid-pattern)" width="100%" height="100%" />
      </svg>
      <div className={Styles.playHypothesisBannerContent}>
        <div className={Styles.playHypothesisBannerIcon}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={colorScheme.primary} />
                <stop offset="50%" stopColor={colorScheme.primary} stopOpacity="0.8" />
                <stop offset="100%" stopColor={colorScheme.primary} stopOpacity="0.6" />
              </linearGradient>
            </defs>
            <path
              d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
              fill={`url(#${gradientId})`}
              stroke={colorScheme.primary}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.9"
            />
          </svg>
        </div>
        <p className={Styles.playHypothesisBannerText}>
          {hypothesis ? (
            <>
              <span className={Styles.playHypothesisBannerHypothesisText}>"{displayedText}"</span>
              {isTyping && <span className={Styles.playHypothesisBannerCursor}>|</span>}
            </>
          ) : (
            <>
              {(() => {
                const boldText = "play hypothesis";
                const beforeBold = "Populate the ";
                const boldStartIndex = beforeBold.length;
                const boldEndIndex = boldStartIndex + boldText.length;

                if (displayedText.length <= boldStartIndex) {
                  return displayedText;
                } else if (displayedText.length <= boldEndIndex) {
                  const before = displayedText.slice(0, boldStartIndex);
                  const bold = displayedText.slice(boldStartIndex);
                  return (
                    <>
                      {before}
                      <span className={Styles.playHypothesisBannerTextBold}>{bold}</span>
                    </>
                  );
                } else {
                  const before = displayedText.slice(0, boldStartIndex);
                  const bold = displayedText.slice(boldStartIndex, boldEndIndex);
                  const after = displayedText.slice(boldEndIndex);
                  return (
                    <>
                      {before}
                      <span className={Styles.playHypothesisBannerTextBold}>{bold}</span>
                      {after}
                    </>
                  );
                }
              })()}
              {isTyping && <span className={Styles.playHypothesisBannerCursor}>|</span>}
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        className={Styles.playHypothesisBannerClose}
        onClick={() => {
          setIsVisible(false);
        }}
        aria-label="Close banner"
        style={{ color: colorScheme.primary }}
      >
        <svg
          fill="none"
          shapeRendering="geometricPrecision"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          viewBox="0 0 24 24"
          width="14"
          height="14"
        >
          <path d="M18 6L6 18" />
          <path d="M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};

export default PlayHypothesisBanner;
