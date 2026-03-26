import React, { useEffect, useMemo, useRef, useState } from "react";
import Styles from "./index.module.scss";
import { Zap, Trophy, Activity, Plus, Users } from "lucide-react";
import CreditIcon from "@assets/icons/new/credit-icon.svg";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay as getIconForPlayUtil } from "@utils/data-utils";
import CustomPlayBackground from "@/app/assets/customplay.png";

type PlayCardProps = {
  title: string;
  playId?: string;
  description: string;
  hypothesis?: string;
  qualifications_enabled?: boolean;
  photo_url?: string | null;
  super_category?: string | null;
  badgeLabel?: string | null;
  metaLabel?: string | null;
  volumeLabel?: string | null;
  budgetLabel?: string | null;
  variant?: "available" | "active" | "recommended" | "custom";
  ctaLabel?: string;
  onPrimaryAction?: () => void;
  onCardClick?: () => void;
  className?: string;
  isCustomType?: boolean;
  designVersion?: "classic" | "redesigned" | "skill" | "notion";
  showDescriptionTooltip?: boolean;
};

const PlayCard: React.FC<PlayCardProps> = ({
  title,
  playId,
  description,
  hypothesis,
  badgeLabel,
  metaLabel,
  volumeLabel,
  budgetLabel,
  variant = "available",
  onPrimaryAction,
  onCardClick,
  className,
  isCustomType = false,
}) => {
  const colorScheme = getPlayColorScheme(playId ?? title);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [isTitleMultiline, setIsTitleMultiline] = useState(false);

  const resolvedBadge = badgeLabel ?? (variant === "recommended" ? "Recommended" : null);

  const primaryRgb = useMemo(() => {
    const hex = colorScheme.primary.replace("#", "");
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      return `${r}, ${g}, ${b}`;
    }
    return "40, 89, 223";
  }, [colorScheme.primary]);

  const IconComponent = useMemo(() => getIconForPlayUtil(title), [title]);

  const summaryText = hypothesis?.trim() || description?.trim() || "";

  const formattedMetaLabel = useMemo(() => {
    if (!metaLabel) return null;
    const normalized = metaLabel
      .trim()
      .replace(/\s+/g, " ")
      .replace(/leads\s*\/\s*(month|mo)/gi, "leads/month")
      .replace(/leads\s+per\s+month/gi, "leads/month")
      .replace(/monthnth/gi, "month");
    return normalized.replace(/\b(leads\/month)(?:\s*\1)+/gi, "$1");
  }, [metaLabel]);

  const volumeTrimmed = volumeLabel?.trim() ?? "";
  const budgetTrimmed = budgetLabel?.trim() ?? "";
  const hasMetricBadges = Boolean(volumeTrimmed || budgetTrimmed);

  const titleSegments = useMemo(() => {
    const parts = title.split(/(\[[^\]]+\])/g);
    return parts.map((part) => {
      const match = part.match(/^\[([^\]]+)\]$/);
      if (match) {
        return { type: "bracketed" as const, text: match[1] };
      }
      return { type: "plain" as const, text: part };
    });
  }, [title]);

  const cardClassName = [
    Styles.playCard,
    variant === "active" ? Styles.playCardVariantActive : "",
    variant === "recommended" ? Styles.playCardVariantRecommended : "",
    variant === "custom" ? Styles.playCardVariantCustom : "",
    onCardClick ? Styles.playCardInteractive : "",
    className || "",
  ]
    .filter(Boolean)
    .join(" ");

  // Keep the total text footprint stable: when the title fits on one line,
  // we allow the summary/meta to use an extra line; otherwise they stay compact.
  const titleClassName = Styles.title;
  const subtitleClassName = [Styles.subtitle, !isTitleMultiline ? Styles.subtitleExpanded : ""]
    .filter(Boolean)
    .join(" ");
  const metaLineClassName = [Styles.metaLine, !isTitleMultiline ? Styles.metaLineExpanded : ""]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    const titleElement = titleRef.current;
    if (!titleElement) return;

    const updateTitleLineState = () => {
      const computedStyle = window.getComputedStyle(titleElement);
      const lineHeight = Number.parseFloat(computedStyle.lineHeight);

      if (Number.isNaN(lineHeight) || lineHeight <= 0) {
        setIsTitleMultiline(false);
        return;
      }

      // Compare the rendered height against a single line to detect whether the
      // title wrapped, then use that to decide how many lines the summary gets.
      setIsTitleMultiline(titleElement.getBoundingClientRect().height > lineHeight * 1.5);
    };

    updateTitleLineState();

    const resizeObserver = new ResizeObserver(updateTitleLineState);
    resizeObserver.observe(titleElement);
    window.addEventListener("resize", updateTitleLineState);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateTitleLineState);
    };
  }, [title]);

  return (
    <div
      className={cardClassName}
      style={
        {
          "--play-card-primary": colorScheme.primary,
          "--play-card-surface": colorScheme.background,
          "--play-card-text": colorScheme.text,
          "--play-card-primary-rgb": primaryRgb,
          ...(variant === "custom"
            ? {
                backgroundImage: `url(${CustomPlayBackground})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
              }
            : {}),
        } as React.CSSProperties
      }
      onClick={onCardClick}
    >
      {variant === "custom" ? (
        <div className={Styles.playCardContent}>
          <div className={Styles.playCardCustomContent}>
            <div className={Styles.playCardCustomIcons}>
              <div className={Styles.playCardCustomIconWrapper}>
                <Zap className={Styles.playCardCustomIcon} />
              </div>
              <div className={Styles.playCardCustomIconWrapper}>
                <Trophy className={Styles.playCardCustomIcon} />
              </div>
              <div className={Styles.playCardCustomIconWrapper}>
                <Activity className={Styles.playCardCustomIcon} />
              </div>
            </div>
            <h3 className={Styles.playCardCustomHeading}>Didn't find the play you like?</h3>
            <button
              type="button"
              className={Styles.playCardCustomButton}
              onClick={(event) => {
                event.stopPropagation();
                onPrimaryAction?.();
              }}
            >
              <Plus className={Styles.playCardCustomButtonIcon} size={18} />
              <span className={Styles.playCardCustomButtonText}>Create Play</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={Styles.illustrationContainer} style={{ backgroundColor: `rgba(${primaryRgb}, 0.08)` }}>
            <div className={Styles.illustrationWindow}>
              <IconComponent size={14} style={{ color: colorScheme.primary }} className={Styles.windowIcon} />
              <div className={Styles.windowContent}>
                {(resolvedBadge || (isCustomType && resolvedBadge === "Activated")) && (
                  <div className={Styles.windowPillContainer}>
                    {resolvedBadge && (
                      <div
                        className={Styles.windowPill}
                        style={{ backgroundColor: `rgba(${primaryRgb}, 0.15)`, color: colorScheme.primary }}
                      >
                        {resolvedBadge}
                      </div>
                    )}
                    {isCustomType && resolvedBadge === "Activated" && (
                      <div className={`${Styles.windowPill} ${Styles.windowPillCustom}`}>Custom Play</div>
                    )}
                  </div>
                )}
                <div className={Styles.windowLine} style={{ width: "100%" }} />
                <div className={Styles.windowLine} style={{ width: "80%" }} />
                {!resolvedBadge && !(isCustomType && resolvedBadge === "Activated") && (
                  <div className={Styles.windowLine} style={{ width: "60%" }} />
                )}
                {hasMetricBadges && (
                  <div className={Styles.windowMetrics}>
                    {volumeTrimmed && (
                      <span className={Styles.windowMetricPill} title="Volume">
                        <Users size={10} strokeWidth={2.5} className={Styles.windowMetricIcon} />
                        <span>{volumeTrimmed}</span>
                      </span>
                    )}
                    {budgetTrimmed && (
                      <span className={Styles.windowMetricPill} title="Daily budget">
                        <img src={CreditIcon} alt="" className={Styles.windowMetricIcon} />
                        <span>{budgetTrimmed}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={Styles.textContainer}>
            <div className={Styles.titleRow}>
              {variant === "active" ? (
                <div className={Styles.titleIconBadge} style={{ backgroundColor: colorScheme.primary }}>
                  <IconComponent size={12} stroke="white" strokeWidth={2.5} className={Styles.titleIconFilled} />
                </div>
              ) : (
                <IconComponent size={18} style={{ color: colorScheme.primary }} className={Styles.titleIcon} />
              )}
              <h3 ref={titleRef} className={titleClassName}>
                {titleSegments.map((seg, i) =>
                  seg.type === "bracketed" ? (
                    <span key={i} className={Styles.titleHighlight}>
                      {seg.text}
                    </span>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  )
                )}
              </h3>
            </div>
            {summaryText && <p className={subtitleClassName}>{summaryText}</p>}
            {formattedMetaLabel && !hasMetricBadges && <p className={metaLineClassName}>{formattedMetaLabel}</p>}
          </div>
        </>
      )}
    </div>
  );
};

export default PlayCard;
