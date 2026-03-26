import { useState, useEffect } from "react";
import Styles from "./index.module.scss";
import ScoreBar from "@components/ScoreBar";
import { HelpCircle } from "lucide-react";
import QualifiedLeadTag from "@features/pages/Dashboard/QualifiedLead/Tag";
import Avatar from "@app/components/Avatar";
import { getPlayColorScheme } from "@utils/color-scheme";
import IntentSummary from "@app/components/IntentSummary";
import { parseIntentSummary } from "@utils/intent-summary";
import { Lead } from "@app/types";

type Source = Lead["content"]["source"];

type SummaryProps = {
  intentSummary: string;
  rating: number;
  source: Source;
  whyThisLead: string;
  leadParameters: {
    [key: string]: string;
  } | null;
  showFullIntentSummary?: boolean;
  playTitle?: string | null;
  playId?: string | null;
  unlockedBy?: {
    name: string;
    email?: string;
    _id?: string;
    photo_url?: string;
  } | null;
};

type TabType = "intent" | "why";

const Summary = ({
  intentSummary,
  rating,
  source,
  whyThisLead,
  leadParameters,
  playTitle,
  playId,
  unlockedBy,
}: SummaryProps) => {
  const [activeTab, setActiveTab] = useState<TabType>("intent");
  const [isExpanded, setIsExpanded] = useState(false);
  const [typewriterText, setTypewriterText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasCompletedInitialTyping, setHasCompletedInitialTyping] = useState(false);

  const playColorScheme = (playId ?? playTitle) ? getPlayColorScheme(playId ?? playTitle ?? "") : null;

  useEffect(() => {
    const indicators = document.querySelectorAll("[data-availability-indicator]");
    indicators.forEach((indicator) => {
      // Set native title attribute for system default tooltip
      indicator.setAttribute("title", "Add to reachouts to unlock & enrich all the contacts info");
    });
  }, [intentSummary, whyThisLead]);

  // Extract plain text from HTML
  const extractPlainText = (html: string): string => {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || "";
  };

  // Typewriter effect for whyThisLead - only runs once on initial load
  useEffect(() => {
    if (activeTab !== "why") {
      setTypewriterText("");
      setIsTyping(false);
      setHasCompletedInitialTyping(false);
      return;
    }

    // If we've already completed initial typing, don't restart
    if (hasCompletedInitialTyping) {
      return;
    }

    const processedWhyThisLead = parseIntentSummary(whyThisLead, leadParameters);
    const plainText = extractPlainText(processedWhyThisLead);
    // Always type out the truncated version initially
    const targetText = truncateText(plainText, 300);

    // Only start typing if we have text
    if (targetText.length === 0) {
      setIsTyping(false);
      setTypewriterText("");
      setHasCompletedInitialTyping(true);
      return;
    }

    setIsTyping(true);
    setTypewriterText("");

    let currentIndex = 0;
    const typingSpeed = 10; // milliseconds per character

    const typeInterval = setInterval(() => {
      if (currentIndex < targetText.length) {
        setTypewriterText(targetText.substring(0, currentIndex + 1));
        currentIndex++;
      } else {
        setIsTyping(false);
        setHasCompletedInitialTyping(true);
        clearInterval(typeInterval);
      }
    }, typingSpeed);

    return () => {
      clearInterval(typeInterval);
    };
  }, [activeTab, whyThisLead, leadParameters, hasCompletedInitialTyping]);

  const truncateText = (text: string, maxLength: number = 160) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  const renderContent = () => {
    if (activeTab === "intent") {
      return <IntentSummary message={intentSummary} source={source} leadParameters={leadParameters} embedded />;
    }

    const processedWhyThisLead = parseIntentSummary(whyThisLead, leadParameters);
    const plainText = extractPlainText(processedWhyThisLead);
    const shouldShowReadMore = plainText.length > 300;

    const displayContent = isTyping
      ? typewriterText
      : isExpanded
        ? processedWhyThisLead
        : truncateText(processedWhyThisLead, 300);

    return (
      <div className={Styles.summaryWhyContent}>
        {unlockedBy && (
          <div className={Styles.summaryWhyHeader}>
            <Avatar name={unlockedBy.name} size="xs" />
            <span className={Styles.summaryWhyHeaderText}>Added by {unlockedBy.name}</span>
          </div>
        )}
        <div
          className={`${leadParameters ? Styles.summaryIntentContentText : Styles.summaryIntentContentTextLocked}`}
          dangerouslySetInnerHTML={
            isTyping
              ? { __html: typewriterText.replace(/\n/g, "<br>") + '<span class="typewriter-cursor">|</span>' }
              : { __html: displayContent }
          }
        />
        {shouldShowReadMore && !isTyping && (
          <button className={Styles.summaryReadMore} onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? "Read less" : "Read more"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className={Styles.summary}>
      <div
        className={Styles.summaryHeader}
        style={
          playColorScheme
            ? {
                background: `radial-gradient(ellipse 180% 150% at 100% 0%, ${playColorScheme.background} 0%, color-mix(in srgb, ${playColorScheme.background} 55%, transparent) 35%, color-mix(in srgb, ${playColorScheme.background} 15%, transparent) 60%, transparent 85%), linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 100%)`,
              }
            : undefined
        }
      >
        <div className={Styles.summaryTabs}>
          <button
            className={`${Styles.summaryTab} ${activeTab === "intent" ? Styles.summaryTabActive : ""}`}
            onClick={() => {
              setActiveTab("intent");
              setIsExpanded(false);
            }}
            type="button"
          >
            <span className={Styles.summaryTabText}>Intent Summary</span>
          </button>
          <button
            className={`${Styles.summaryTab} ${activeTab === "why" ? Styles.summaryTabActive : ""}`}
            onClick={() => {
              setActiveTab("why");
              setIsExpanded(false);
              setHasCompletedInitialTyping(false);
            }}
            type="button"
          >
            <HelpCircle className={Styles.summaryTabIcon} size={18} />
            <span className={Styles.summaryTabText}>Why this lead?</span>
          </button>
        </div>
        {playTitle && (
          <div className={Styles.summaryHeaderTag}>
            <div className={Styles.summaryHeaderTagWrapper}>
              <QualifiedLeadTag type="other" content={playTitle ?? ""} playId={playId ?? undefined} />
            </div>
          </div>
        )}
      </div>
      <div className={Styles.summaryBody}>
        <div className={Styles.summaryContent}>
          <div className={Styles.summaryText}>{renderContent()}</div>
          {activeTab === "intent" && (
            <div className={Styles.summaryScoreWrapper}>
              <ScoreBar rating={rating} variant="gradient" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Summary;
