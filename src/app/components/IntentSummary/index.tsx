import { useCallback, useEffect, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { MoveUpRight } from "lucide-react";
import Styles from "./index.module.scss";
import ScoreBar from "@components/ScoreBar";
import { Lead } from "@app/types";
import { track } from "@services/analytics/mixpanel";
import { SocialMediaEvent } from "@utils/constants/mixpanel-events";
import { Platform } from "@utils/constants/enums";
import LinkedinIcon from "@assets/icons/new/linkedin-dark-gray.svg";
import XIcon from "@assets/icons/new/x.svg";
import RedditIcon from "@assets/icons/new/reddit.svg";
import { parseIntentSummary } from "@utils/intent-summary";

type Source = Lead["content"]["source"];

function getSocialMediaTypeFromUrl(url: string): "linkedin" | "x" | "reddit" | "twitter" | null {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes("linkedin.com") || lowerUrl.includes("linkedin.in")) {
    return "linkedin";
  }
  if (lowerUrl.includes("x.com") || lowerUrl.includes("twitter.com")) {
    return "x";
  }
  if (lowerUrl.includes("reddit.com")) {
    return "reddit";
  }
  return null;
}

function isSocialMediaUrl(url: string): boolean {
  return getSocialMediaTypeFromUrl(url) !== null;
}

const socialMediaIcons = new Map([
  ["linkedin", LinkedinIcon],
  ["x", XIcon],
  ["reddit", RedditIcon],
  ["twitter", XIcon],
]);

function getSocialMediaTypeIcon(type: "linkedin" | "x" | "reddit" | "twitter"): string | undefined {
  return socialMediaIcons.get(type);
}

function getSourceLabel(type: "linkedin" | "x" | "reddit" | "twitter" | null): string | null {
  if (type === "linkedin") return "Linkedin Post";
  if (type === "x" || type === "twitter") return "X Post";
  if (type === "reddit") return "Reddit Post";
  return null;
}

export type IntentSummaryProps = {
  message: string;
  rating?: number;
  /** User feedback score (2–10). When set, overrides rating for ScoreBar display and animates the bar. */
  feedbackScore?: number | null;
  source?: Source;
  leadParameters?: Record<string, string> | null;
  /** When true, renders only the content (no outer container, no ScoreBar). For embedding inside Summary. */
  embedded?: boolean;
};

const IntentSummary = ({
  message,
  rating,
  feedbackScore,
  source,
  leadParameters,
  embedded = false,
}: IntentSummaryProps) => {
  const confirmExternalNavigation = useCallback((url: string): boolean => {
    return window.confirm(`You are about to open an external link:\n${url}\n\nDo you want to continue?`);
  }, []);

  const handleMessageContentClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      const targetElement = event.target;
      if (!(targetElement instanceof Element)) return;

      const anchorElement = targetElement.closest("a");
      if (!anchorElement) return;

      const href = anchorElement.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("/")) return;

      event.preventDefault();
      if (!confirmExternalNavigation(href)) {
        return;
      }

      window.open(href, "_blank", "noopener,noreferrer");
    },
    [confirmExternalNavigation]
  );

  const parsedMessage = parseIntentSummary(message, leadParameters);

  const hasIntentSource =
    (source?.source === Platform.SOCIAL_MEDIA && source.social_media_source?.url) ||
    (source?.source === Platform.WEB && source.url && isSocialMediaUrl(source.url));

  useEffect(() => {
    const indicators = document.querySelectorAll("[data-availability-indicator]");
    indicators.forEach((indicator) => {
      indicator.setAttribute("title", "Add to reachouts to unlock & enrich all the contacts info");
    });
  }, [message]);

  const contentClassName = leadParameters ? Styles.intentSummaryContent : Styles.intentSummaryContentLocked;

  const renderSourceLink = () => {
    if (!hasIntentSource) return null;

    if (source?.source === Platform.SOCIAL_MEDIA && source.social_media_source.url) {
      const type = source.social_media_source.type as "linkedin" | "x" | "reddit" | "twitter";
      const icon = getSocialMediaTypeIcon(type);
      const label = getSourceLabel(type);
      if (!label) return null;

      return (
        <div className={Styles.intentSummarySourceContainer}>
          <Link
            to={source.social_media_source.url}
            target="_blank"
            rel="noreferrer"
            className={Styles.intentSummarySourceLink}
            onClick={(event) => {
              event.preventDefault();
              if (!confirmExternalNavigation(source.social_media_source.url)) {
                return;
              }
              window.open(source.social_media_source.url, "_blank", "noopener,noreferrer");
              track(SocialMediaEvent.SocialPostOpened, {
                platform: source.social_media_source.type,
                url: source.social_media_source.url,
                source: "intent_summary",
                signalType: "leadside_bar",
              });
            }}
          >
            {icon && <img className={Styles.intentSummarySourceIcon} src={icon} alt="Source" />}
            <span className={Styles.intentSummarySourceText}>{label}</span>
            <MoveUpRight size={14} />
          </Link>
        </div>
      );
    }

    if (source?.source === Platform.WEB && source.url && isSocialMediaUrl(source.url)) {
      const type = getSocialMediaTypeFromUrl(source.url);
      const icon = type ? getSocialMediaTypeIcon(type) : null;
      const label = type ? getSourceLabel(type) : null;
      if (!label) return null;

      return (
        <div className={Styles.intentSummarySourceContainer}>
          <Link
            to={source.url}
            target="_blank"
            rel="noreferrer"
            className={Styles.intentSummarySourceLink}
            onClick={(event) => {
              event.preventDefault();
              if (!confirmExternalNavigation(source.url)) {
                return;
              }
              window.open(source.url, "_blank", "noopener,noreferrer");
              track(SocialMediaEvent.SocialPostOpened, {
                platform: type,
                url: source.url,
                source: "intent_summary",
                signalType: "leadside_bar",
              });
            }}
          >
            {icon && <img className={Styles.intentSummarySourceIcon} src={icon} alt="Source" />}
            <span className={Styles.intentSummarySourceText}>{label}</span>
            <MoveUpRight size={14} />
          </Link>
        </div>
      );
    }

    return null;
  };

  const innerContent = (
    <>
      <div className={Styles.intentSummaryHeader}>
        <span className={Styles.intentSummaryTitle}>Intent Summary :</span>
        {renderSourceLink()}
      </div>
      <div
        className={contentClassName}
        onClick={handleMessageContentClick}
        dangerouslySetInnerHTML={{ __html: parsedMessage }}
      />
    </>
  );

  if (embedded) {
    return innerContent;
  }

  const displayRating = feedbackScore != null ? feedbackScore * 10 : rating;
  const heightPercent = feedbackScore != null ? feedbackScore * 10 : undefined;

  return (
    <div className={Styles.intentSummaryContainer}>
      {displayRating !== undefined && (
        <ScoreBar rating={displayRating} heightPercent={heightPercent} variant="gradient" />
      )}
      <div className={Styles.intentSummary}>{innerContent}</div>
    </div>
  );
};

export default IntentSummary;
