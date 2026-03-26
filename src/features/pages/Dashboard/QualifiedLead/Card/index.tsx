import React, { useEffect, useMemo, useState, useRef } from "react";
import Styles from "./index.module.scss";
import IntentSummary from "@components/IntentSummary";
import { Lead } from "@app/types";
import ClockFilledIcon from "@assets/icons/new/clock-filled-blue.svg";
import AvatarGroup from "@components/AvatarGroup";
import QualifiedLeadTag from "../Tag";
import { formatQualifiedTimeAgo } from "@utils/date";
import AddToReachoutIcon from "@assets/icons/qualifiedLead/account-added.svg";
import FolderIcon from "@assets/icons/qualifiedLead/folder.svg";
import { useGetCompanyPlaysQuery, useRequestContactMutation, useUpdateLeadMutation } from "@services/api";
import AddingIcon from "@assets/icons/qualifiedLead/adding.svg";
import { ExternalLink, ArrowRight, Undo, CheckCircle2, Info } from "lucide-react";
import CardProfile from "@features/pages/Dashboard/Components/Profile";
import { useAppDispatch, useAppSelector } from "@store";
import { QualifiedLeadViewEnum } from "@utils/constants";
import { useNavigate } from "react-router-dom";
import { track } from "@services/analytics/mixpanel";
import { LeadActionEvent, QualifiedLeadEvents } from "@utils/constants/mixpanel-events";
import { selectActiveCompany } from "@store/slices/superadmin";
import Avatar from "@components/Avatar";
import Tooltip from "@components/Tooltip";
import LikeIcon from "@assets/icons/like.svg";
import DislikeIcon from "@assets/icons/dislike.svg";
import CloseIcon from "@assets/icons/close.svg";
import { selectLeadsFilters } from "@store/slices/leads";
import { openLeadSidebar } from "@store/slices/lead-sidebar";
import { incrementFeedbackCount, resetNudgeDismiss } from "@store/slices/feedback-nudge";
import { showToast } from "@components/CustomToast";
import { BadFeedback } from "@utils/constants/enums";
import {
  attachOutreachStatusesToAvatars,
  getLeadLevelOutreachTags,
  getMergedOutreachStatusSummary,
} from "@utils/outreach-status";

type Source = Lead["content"]["source"];

export interface QualifiedLeadCardProps {
  companyLogo: string;
  companyName: string;
  companyDescription?: string;
  industry: string;
  unlockedAt: Date;
  tags: {
    country?: string | null;
    funding?: string | null;
    size?: number | null;
    designation?: string | null;
  };
  playId: string | null;
  intentSummary: string;
  rating: number;
  source?: Source;
  isContacted?: boolean;
  leadId?: string;
  feedbackScore: number | null;
  teamMembers?: {
    id?: string;
    name: string;
    image: string | undefined;
  }[];
  outreachStatus?: Lead["outreach_status"];
  playTitle: string;
  shortCode: string;
  leadParameters?: {
    [key: string]: string;
  } | null;
  isQueueModal?: boolean;
}

// Positive feedback options
const POSITIVE_FEEDBACK = [{ emoji: "😐" }, { emoji: "👍" }, { emoji: "😍" }] as const;

// Negative feedback options
const NEGATIVE_FEEDBACK = [{ emoji: "👎" }, { emoji: "💩" }] as const;

const DISLIKE_REASON_OPTIONS: { label: string; value: BadFeedback }[] = [
  { label: "Intent is not good", value: BadFeedback.INTENT_NOT_GOOD },
  { label: "Customer profile is not good", value: BadFeedback.BAD_PROFILE },
  { label: "Not relevant for my business", value: BadFeedback.NOT_RELEVANT },
  { label: "Duplicate lead", value: BadFeedback.DUPLICATE },
  { label: "Other", value: BadFeedback.OTHER },
];

const ALL_EMOJI_REACTIONS = [...POSITIVE_FEEDBACK, ...NEGATIVE_FEEDBACK];

const calculateDynamicScore = (initialRating: number, emoji: string): number => {
  // Convert 0-100 rating to 1-10 scale (default to 5 if undefined/invalid)
  const current = initialRating !== undefined ? initialRating / 10 : 5;

  let nextScore = current;
  switch (emoji) {
    case "😍":
      nextScore = current + (10 - current) * 0.8;
      break;
    case "👍":
      nextScore = current + (10 - current) * 0.5;
      break;
    case "😐":
      nextScore = current + (6 - current) * 0.5;
      break;
    case "👎":
      nextScore = current - (current - 1) * 0.5;
      break;
    case "💩":
      nextScore = current - (current - 1) * 0.8;
      break;
  }

  // Clamp between 1 and 10 and round to 1 decimal place
  return Math.round(Math.max(1, Math.min(10, nextScore)) * 10) / 10;
};

const getEmojiForScore = (score: number): string => {
  if (score >= 8.5) return "😍";
  if (score >= 7.0) return "👍";
  if (score >= 5.0) return "😐";
  if (score >= 3.0) return "👎";
  return "💩";
};

export const QualifiedLeadCard: React.FC<QualifiedLeadCardProps> = ({
  companyLogo,
  companyName,
  companyDescription,
  industry,
  unlockedAt,
  tags,
  intentSummary,
  rating,
  isContacted,
  leadId,
  playId,
  feedbackScore,
  playTitle,
  teamMembers = [],
  outreachStatus,
  shortCode,
  leadParameters,
  isQueueModal = false,
}) => {
  const activeCompanyId = useAppSelector(selectActiveCompany)?.id;
  const qualifiedLeadViewFilter = useAppSelector((state) => state.filter.qualifiedLeadViewFilter);
  const [requestContact, { isLoading: isUnlocking, isSuccess }] = useRequestContactMutation();
  const [updateLead] = useUpdateLeadMutation();
  const dispatch = useAppDispatch();

  const defaultEmoji = useMemo(() => {
    if (!feedbackScore) {
      return null;
    }
    return getEmojiForScore(feedbackScore);
  }, [feedbackScore]);

  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(defaultEmoji);
  const [selectedReason, setSelectedReason] = useState<BadFeedback | null>(null);
  const [feedbackReasonSubmitted, setFeedbackReasonSubmitted] = useState(false);
  const [otherFeedback, setOtherFeedback] = useState("");
  const [imageError, setImageError] = useState(false);
  const [feedbackStage, setFeedbackStage] = useState<"positive" | "negative" | null>(null);
  const [currentScore, setCurrentScore] = useState<number | null>(feedbackScore ?? null);
  const [flyingEmoji, setFlyingEmoji] = useState<string | null>(null);
  const [showFlyingAnimation, setShowFlyingAnimation] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(feedbackScore ? feedbackScore <= 6 : false);
  const collapseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapRef = useRef<number>(0);
  const selectedPlayId = useAppSelector(selectLeadsFilters).selectedPlayId;
  const [campaignId, setCampaignId] = useState<string>("");

  const teamMembersWithOutreachStatus = useMemo(
    () => attachOutreachStatusesToAvatars(teamMembers, outreachStatus).avatars,
    [teamMembers, outreachStatus]
  );

  const mergedOutreachSummary = useMemo(() => getMergedOutreachStatusSummary(outreachStatus), [outreachStatus]);

  const leadLevelOutreachTags = useMemo(() => getLeadLevelOutreachTags(outreachStatus), [outreachStatus]);

  // Check if lead has dislike feedback (score < 6)
  const hasDislikeFeedback = useMemo(() => {
    return feedbackScore !== null && feedbackScore < 6;
  }, [feedbackScore]);

  // Collapse card if it has dislike feedback
  const isDislikeCollapsed = useMemo(() => {
    return hasDislikeFeedback && isCollapsed;
  }, [hasDislikeFeedback, feedbackScore, isCollapsed]);

  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );

  const plays = useMemo(() => {
    return companyPlays?.flatMap((play) => play.instances?.filter((instance) => instance.is_active) ?? []) ?? [];
  }, [companyPlays]);

  const selectedPlayTitle = useMemo(() => {
    if (!selectedPlayId) {
      return "";
    }

    return plays.find((instance) => instance.id === selectedPlayId)?.title || "";
  }, [plays, selectedPlayId]);

  useEffect(() => {
    setSelectedEmoji(defaultEmoji);
    setSelectedReason(null);
    setCurrentScore(feedbackScore ?? null);

    // Determine initial stage based on feedbackScore
    if (feedbackScore) {
      if (feedbackScore >= 6) {
        setFeedbackStage("positive");
      } else {
        setFeedbackStage("negative");
      }
      // If there's a feedback score and it's not dislike, start collapsed
      // Dislike feedback will be handled by isDislikeCollapsed
      if (feedbackScore >= 6) {
        setIsCollapsed(true);
      }
    } else {
      setFeedbackStage(null);
      setIsCollapsed(false);
    }
  }, []);

  // Reset image error state when companyLogo changes
  useEffect(() => {
    setImageError(false);
  }, [companyLogo]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
    };
  }, []);

  const handleCardClick = () => {
    if (isQueueModal) {
      return;
    }
    if (isDislikeCollapsed) {
      return;
    }
    if (qualifiedLeadViewFilter !== QualifiedLeadViewEnum.SCOUT) {
      return;
    }
    if (!shortCode || !leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    dispatch(
      openLeadSidebar({
        leadShortCode: shortCode,
        leadId,
        outreachStatus: outreachStatus ?? null,
      })
    );

    track(LeadActionEvent.LeadCardClicked, {
      leadId,
      leadShortCode: shortCode,
      playId,
      view: qualifiedLeadViewFilter,
    });
  };

  const triggerFlyingAnimation = (emoji: string) => {
    setFlyingEmoji(emoji);
    setShowFlyingAnimation(true);

    // Reset animation after it completes
    setTimeout(() => {
      setShowFlyingAnimation(false);
      setFlyingEmoji(null);
    }, 1000);
  };

  const submitFeedback = async (score: number, reason?: BadFeedback, information?: string) => {
    if (!leadId) return;
    const feedbackPayload: { expected_score: number; reason?: BadFeedback; information?: string } = {
      expected_score: score,
    };
    if (reason) {
      feedbackPayload.reason = reason;
    }
    if (information) {
      feedbackPayload.information = information;
    }
    await updateLead({
      id: leadId,
      companyId: activeCompanyId,
      feedback: feedbackPayload,
    }).unwrap();
    dispatch(incrementFeedbackCount());
    dispatch(resetNudgeDismiss());
  };

  const handleLikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    // Set default like emoji (👍) and calculate dynamic score
    const defaultEmoji = "👍";
    const defaultScore = calculateDynamicScore(rating, defaultEmoji);
    const previousEmoji = selectedEmoji;
    const previousScore = currentScore;

    // Show emoji selection with default pre-selected
    setSelectedEmoji(defaultEmoji);
    setCurrentScore(defaultScore);
    setSelectedReason(null);
    setOtherFeedback("");
    setFeedbackReasonSubmitted(false);
    setFeedbackStage("positive");
    setIsCollapsed(false);
    triggerFlyingAnimation(defaultEmoji);

    // Clear existing timer
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
    }

    // Set timer to collapse after 30 seconds
    collapseTimerRef.current = setTimeout(() => {
      setIsCollapsed(true);
    }, 30000);

    track(QualifiedLeadEvents.EmojiSelected, {
      emoji: defaultEmoji,
      leadId,
    });

    // Submit feedback in the background
    try {
      await submitFeedback(defaultScore);
    } catch (error) {
      showToast.error("Failed to update feedback. Please try again.");
      setSelectedEmoji(previousEmoji ?? null);
      setCurrentScore(previousScore);
      setFeedbackStage(null);
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
    }
  };

  const handleDislikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    // Set default dislike emoji (👎) and calculate dynamic score
    const defaultEmoji = "👎";
    const defaultScore = calculateDynamicScore(rating, defaultEmoji);
    const previousEmoji = selectedEmoji;
    const previousScore = currentScore;

    // Show emoji selection with default pre-selected
    setSelectedEmoji(defaultEmoji);
    setCurrentScore(defaultScore);
    setSelectedReason(null);
    setOtherFeedback("");
    setFeedbackReasonSubmitted(false);
    setFeedbackStage("negative");
    setIsCollapsed(false);
    triggerFlyingAnimation(defaultEmoji);

    // Clear existing timer
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
    }

    // Set timer to collapse after 30 seconds (for dislike)
    collapseTimerRef.current = setTimeout(() => {
      setIsCollapsed(true);
    }, 30000);

    track(QualifiedLeadEvents.EmojiSelected, {
      emoji: defaultEmoji,
      leadId,
    });

    // Submit feedback in the background
    try {
      await submitFeedback(defaultScore);
    } catch (error) {
      showToast.error("Failed to update feedback. Please try again.");
      setSelectedEmoji(previousEmoji ?? null);
      setCurrentScore(previousScore);
      setFeedbackStage(null);
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
    }
  };

  const handleReasonClick = async (reason: BadFeedback, information: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }
    const score = currentScore ?? calculateDynamicScore(rating, "👎");
    setSelectedReason(reason);
    if (reason === BadFeedback.OTHER) {
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
      return;
    }

    try {
      await submitFeedback(score, reason, information);
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
      setFeedbackReasonSubmitted(true);
      showToast.feedbackSuccess({ duration: 4000 });
    } catch (error) {
      showToast.error("Failed to update feedback. Please try again.");
    }
  };

  const handleOtherFeedbackSubmit = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    const trimmedFeedback = otherFeedback.trim();
    if (!trimmedFeedback) {
      showToast.error("Please share your feedback before submitting.");
      return;
    }

    const score = currentScore ?? calculateDynamicScore(rating, "👎");

    try {
      await submitFeedback(score, BadFeedback.OTHER, trimmedFeedback);
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
      setFeedbackReasonSubmitted(true);
      showToast.feedbackSuccess({ duration: 4000 });
    } catch (error) {
      showToast.error("Failed to update feedback. Please try again.");
    }
  };

  const handleOtherFeedbackCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
    }
    setSelectedReason(null);
    setOtherFeedback("");
    collapseTimerRef.current = setTimeout(() => {
      setIsCollapsed(true);
    }, 30000);
  };

  const handleFeedbackAcknowledged = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFeedbackReasonSubmitted(false);
    if (selectedReason === BadFeedback.OTHER) {
      setSelectedReason(null);
    }
    setOtherFeedback("");
    setIsCollapsed(true);
  };

  const handleEmojiClick = async (emoji: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const nextScore = calculateDynamicScore(rating, emoji);
    const previousEmoji = selectedEmoji;
    const previousScore = currentScore;

    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    setSelectedEmoji(emoji);
    setCurrentScore(nextScore);
    setIsCollapsed(false);
    triggerFlyingAnimation(emoji);

    // Clear existing timer
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
    }

    // Set timer to collapse after 30 seconds
    collapseTimerRef.current = setTimeout(() => {
      setIsCollapsed(true);
    }, 30000);

    track(QualifiedLeadEvents.EmojiSelected, {
      emoji,
      leadId,
    });

    try {
      await submitFeedback(nextScore, selectedReason ?? undefined);
    } catch (error) {
      showToast.error("Failed to update feedback. Please try again.");
      setSelectedEmoji(previousEmoji ?? null);
      setCurrentScore(previousScore);
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
    }
  };

  const handleCloseClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    const previousScore = currentScore;
    const previousStage = feedbackStage;
    const previousEmoji = selectedEmoji;

    // Optimistically update UI
    setFeedbackStage(null);
    setIsCollapsed(false);
    setSelectedEmoji(null);
    setSelectedReason(null);
    setOtherFeedback("");
    setCurrentScore(null);

    // Clear timer when going back to initial
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
    }

    try {
      await updateLead({
        id: leadId,
        companyId: activeCompanyId,
        feedback: null,
      }).unwrap();
    } catch (_error) {
      showToast.error("Failed to clear feedback. Please try again.");
      // Rollback on error
      setFeedbackStage(previousStage);
      setCurrentScore(previousScore);
      setSelectedEmoji(previousEmoji);
    }
  };

  const handleUndoFeedback = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!leadId) {
      showToast.error("Missing lead information. Please refresh and try again.");
      return;
    }

    const previousScore = currentScore;
    const previousStage = feedbackStage;
    const previousEmoji = selectedEmoji;

    // Optimistically update UI
    setFeedbackStage(null);
    setIsCollapsed(false);
    setSelectedEmoji(null);
    setSelectedReason(null);
    setOtherFeedback("");
    setCurrentScore(null);
    setFeedbackReasonSubmitted(false);

    try {
      await updateLead({
        id: leadId,
        companyId: activeCompanyId,
        feedback: null,
      }).unwrap();

      track(QualifiedLeadEvents.EmojiSelected, {
        emoji: "undo",
        leadId,
        action: "clear_feedback",
      });
    } catch (_error) {
      showToast.error("Failed to clear feedback. Please try again.");
      // Rollback on error
      setFeedbackStage(previousStage);
      setCurrentScore(previousScore);
      setSelectedEmoji(previousEmoji);
    }
  };

  const handleEmojiDoubleClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const currentTime = new Date().getTime();
    const tapLength = currentTime - lastTapRef.current;

    if (tapLength < 300 && tapLength > 0) {
      // Double click detected
      setIsCollapsed(false);
      // Clear and reset timer
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
      }
      collapseTimerRef.current = setTimeout(() => {
        setIsCollapsed(true);
      }, 30000);
    }

    lastTapRef.current = currentTime;
  };
  const navigate = useNavigate();

  const handleAddToReachouts = async (event: React.MouseEvent<HTMLButtonElement>) => {
    console.log("hiii");
    event.stopPropagation();

    if (!leadId || isUnlocking || isContacted || isSuccess) {
      if (!leadId) {
        showToast.error("Missing lead information. Please refresh and try again.");
      }
      return;
    }

    try {
      const response = await requestContact({
        leadId,
        campaignId: "",
      });
      console.log({ response });
      setCampaignId(response?.data?.data?.campaign_id ?? "");
    } catch (_error) {
      showToast.error("Failed to add to Accounts. Please try again.");
    }
  };

  const handleViewAccounts = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (campaignId) {
      navigate(`/dashboard/crm/campaign/${campaignId}`);
    } else {
      navigate(`/dashboard/crm`);
    }
  };

  console.log({ isContacted });

  const renderFeedbackButtons = () => {
    const isOtherReasonSelected = selectedReason === BadFeedback.OTHER;
    const isSubmitOtherFeedbackDisabled = !otherFeedback.trim();
    const otherFeedbackSubmitButtonClassName = [
      Styles.feedbackOtherReasonButton,
      Styles.feedbackOtherReasonButtonPrimary,
    ].join(" ");

    if (feedbackStage === null) {
      // Stage 1: Like/Dislike buttons
      return (
        <div className={Styles.feedbackContainer}>
          <button className={Styles.feedbackButton} onClick={handleDislikeClick}>
            <img src={DislikeIcon} alt="Dislike" className={Styles.feedbackButtonIcon} />
          </button>
          <button className={Styles.feedbackButton} onClick={handleLikeClick}>
            <img src={LikeIcon} alt="Like" className={Styles.feedbackButtonIcon} />
          </button>
        </div>
      );
    } else if (isCollapsed && selectedEmoji) {
      // Collapsed state: Show only selected emoji with tooltip and visual timer
      return (
        <div className={Styles.feedbackContainer}>
          <Tooltip
            content={
              <div
                style={{
                  width: "130px",
                  padding: "0.25rem 0.25rem",
                  fontSize: "12px",
                  borderRadius: "8px",
                  color: "#808080",
                  background: "white",
                }}
              >
                Double Click to change
              </div>
            }
            placement="top"
          >
            <div
              className={Styles.feedbackCollapsedWrapper}
              onClick={handleEmojiDoubleClick}
              onTouchEnd={handleEmojiDoubleClick}
            >
              {feedbackScore && feedbackScore < 6 && (
                <div className={Styles.dislikeTimer}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2" />
                  </svg>
                </div>
              )}
              <button
                className={`${Styles.feedbackEmojiButton} ${Styles.feedbackEmojiButtonActive} ${Styles.feedbackEmojiButtonCollapsed}`}
              >
                {selectedEmoji}
              </button>
            </div>
          </Tooltip>
        </div>
      );
    } else if (feedbackStage === "positive") {
      // Stage 2: Positive emoji options with close button
      return (
        <div className={Styles.feedbackContainer}>
          {POSITIVE_FEEDBACK.map(({ emoji }) => (
            <button
              key={emoji}
              className={`${Styles.feedbackEmojiButton} ${
                selectedEmoji === emoji ? Styles.feedbackEmojiButtonActive : ""
              }`}
              onClick={(e) => handleEmojiClick(emoji, e)}
            >
              {emoji}
            </button>
          ))}
          <button className={Styles.feedbackCloseButton} onClick={handleCloseClick} title="Close">
            <img src={CloseIcon} alt="Cancel" className={Styles.feedbackCloseButtonIcon} />
          </button>
        </div>
      );
    } else if (feedbackReasonSubmitted) {
      // Reason submitted: show confirmation (no collapse)
      return (
        <div className={Styles.feedbackContainerNegative}>
          <div className={Styles.feedbackReasonSubmitted}>
            <CheckCircle2 size={20} className={Styles.feedbackReasonSubmittedIcon} />
            <span className={Styles.feedbackReasonSubmittedText}>
              Thanks! Your feedback has been recorded and will help improve your prospecting agents.
            </span>
            <button type="button" className={Styles.feedbackReasonSubmittedDone} onClick={handleFeedbackAcknowledged}>
              Done
            </button>
          </div>
        </div>
      );
    } else if (isOtherReasonSelected) {
      const otherFeedbackInputId = `lead-feedback-other-${leadId ?? "new"}`;

      return (
        <div className={Styles.feedbackContainerNegative}>
          <div className={Styles.feedbackOtherReason} onClick={(e) => e.stopPropagation()}>
            <label className={Styles.feedbackOtherReasonLabel} htmlFor={otherFeedbackInputId}>
              Tell us more
            </label>
            <textarea
              id={otherFeedbackInputId}
              className={Styles.feedbackOtherReasonInput}
              value={otherFeedback}
              rows={3}
              placeholder="Share why this lead was not a good fit"
              onChange={(e) => setOtherFeedback(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
            <div className={Styles.feedbackOtherReasonActions}>
              <button type="button" className={Styles.feedbackOtherReasonButton} onClick={handleOtherFeedbackCancel}>
                Cancel
              </button>
              <button
                type="button"
                className={otherFeedbackSubmitButtonClassName}
                onClick={handleOtherFeedbackSubmit}
                disabled={isSubmitOtherFeedbackDisabled}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      );
    } else {
      // Stage 2: Negative emoji options + reason chips with close button
      return (
        <div className={Styles.feedbackContainerNegative}>
          <div className={Styles.feedbackContainerNegativeRow}>
            <div className={Styles.feedbackContainer}>
              {NEGATIVE_FEEDBACK.map(({ emoji }) => (
                <button
                  key={emoji}
                  className={`${Styles.feedbackEmojiButton} ${
                    selectedEmoji === emoji ? Styles.feedbackEmojiButtonActive : ""
                  }`}
                  onClick={(e) => handleEmojiClick(emoji, e)}
                >
                  {emoji}
                </button>
              ))}
              <button className={Styles.feedbackCloseButton} onClick={handleCloseClick} title="Close">
                <img src={CloseIcon} alt="Cancel" className={Styles.feedbackCloseButtonIcon} />
              </button>
            </div>
            <div className={Styles.feedbackReasonChipsInline}>
              {DISLIKE_REASON_OPTIONS.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  className={`${Styles.feedbackReasonChip} ${
                    selectedReason === value ? Styles.feedbackReasonChipActive : ""
                  }`}
                  onClick={(e) => handleReasonClick(value, label, e)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }
  };

  const cardClassName = `${Styles.qualifiedLeadCard} ${
    qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT ? Styles.qualifiedLeadCardScoutView : ""
  } ${isQueueModal ? Styles.qualifiedLeadCardQueueModal : ""} ${
    isDislikeCollapsed ? Styles.qualifiedLeadCardDislikeCollapsed : ""
  }`;
  const hasCompanyDescription = Boolean(companyDescription?.trim());

  return (
    <div
      className={`${cardClassName} ${
        !isDislikeCollapsed && feedbackStage === "negative" ? Styles.qualifiedLeadCardDimming : ""
      }`}
      onClick={handleCardClick}
    >
      {showFlyingAnimation && flyingEmoji && <div className={Styles.flyingEmoji}>{flyingEmoji}</div>}
      {feedbackStage === "negative" && !isDislikeCollapsed && !feedbackReasonSubmitted && (
        <div className={Styles.dislikeTimerBarContainer}>
          <div className={Styles.dislikeTimerBar} />
        </div>
      )}
      <div className={Styles.qualifiedLeadCardHeader}>
        <div className={Styles.qualifiedLeadCardHeaderLeft}>
          {qualifiedLeadViewFilter !== QualifiedLeadViewEnum.SCOUT || isQueueModal ? (
            <CardProfile
              name={companyName || "Source"}
              designation={tags.designation ?? undefined}
              companyName={companyName}
              time={unlockedAt}
              isLocked
            />
          ) : (
            <>
              <div className={Styles.qualifiedLeadCardHeaderLogo}>
                {companyLogo && !imageError ? (
                  <img
                    className={Styles.qualifiedLeadCardHeaderLogoImage}
                    src={companyLogo}
                    alt={companyName || "Company logo"}
                    onError={() => {
                      setImageError(true);
                    }}
                  />
                ) : (
                  <Avatar name={companyName} />
                )}
              </div>
              <div className={Styles.qualifiedLeadCardHeaderInfo}>
                <div className={Styles.qualifiedLeadCardHeaderInfoNameBlock}>
                  <h3 className={Styles.qualifiedLeadCardHeaderInfoName}>{companyName}</h3>
                  {hasCompanyDescription && (
                    <div
                      className={Styles.qualifiedLeadCardHeaderInfoTooltipAnchor}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        className={Styles.qualifiedLeadCardHeaderInfoNameInfoButton}
                        aria-label={`Show company description for ${companyName}`}
                      >
                        <Info size={14} className={Styles.qualifiedLeadCardHeaderInfoNameInfoIcon} />
                      </button>
                      <div className={Styles.qualifiedLeadCardHeaderCompanyTooltip} role="tooltip">
                        <div className={Styles.qualifiedLeadCardHeaderCompanyTooltipHeader}>
                          <div className={Styles.qualifiedLeadCardHeaderCompanyTooltipLogo}>
                            {companyLogo && !imageError ? (
                              <img
                                src={companyLogo}
                                alt={`${companyName} logo`}
                                className={Styles.qualifiedLeadCardHeaderCompanyTooltipLogoImage}
                              />
                            ) : (
                              <Avatar name={companyName || "Unknown Company"} size="xs" />
                            )}
                          </div>
                          <div className={Styles.qualifiedLeadCardHeaderCompanyTooltipTitle}>{companyName}</div>
                        </div>
                        <p className={Styles.qualifiedLeadCardHeaderCompanyTooltipDescription}>
                          {companyDescription?.trim()}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                <div className={Styles.qualifiedLeadCardHeaderInfoIndustryContainer}>
                  {industry && <p className={Styles.qualifiedLeadCardHeaderInfoIndustry}>{industry}</p>}
                  <div className={Styles.qualifiedLeadCardHeaderInfoIndustryTimestampIconContainer}>
                    <img
                      src={ClockFilledIcon}
                      alt=""
                      className={Styles.qualifiedLeadCardHeaderInfoIndustryTimestampIcon}
                    />
                    <span className={Styles.qualifiedLeadCardHeaderInfoIndustryQualifiedTimestamp}>
                      {formatQualifiedTimeAgo(unlockedAt)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        <div className={Styles.qualifiedLeadCardHeaderRight}>
          {isDislikeCollapsed ? (
            <Tooltip
              content={<div className={Styles.qualifiedLeadCardUndoButtonText}>Clear Feedback</div>}
              placement="left"
            >
              <button className={Styles.qualifiedLeadCardUndoButton} onClick={handleUndoFeedback}>
                <Undo size={18} className={Styles.qualifiedLeadCardUndoButtonIcon} color="#667085" />
              </button>
            </Tooltip>
          ) : qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT && teamMembersWithOutreachStatus.length > 0 ? (
            <div className={Styles.qualifiedLeadCardHeaderRightOutreach}>
              <AvatarGroup avatars={teamMembersWithOutreachStatus} size="small" />
            </div>
          ) : null}
        </div>
      </div>

      {!isDislikeCollapsed && (
        <>
          <div className={Styles.qualifiedLeadCardTags}>
            {(playTitle || selectedPlayTitle) && (
              <QualifiedLeadTag type="other" content={playTitle || selectedPlayTitle} playId={playId ?? undefined} />
            )}
            {tags.country && <QualifiedLeadTag type="location" content={tags.country} />}
            {tags.funding && <QualifiedLeadTag type="fundingRound" content={tags.funding} />}
            {tags.size && <QualifiedLeadTag type="employeeCount" content={tags.size} />}
            {qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT && mergedOutreachSummary && (
              <QualifiedLeadTag
                type="outreachStatus"
                content={mergedOutreachSummary.badgeLabel}
                outreachTone={mergedOutreachSummary.tone}
                outreachIcon={mergedOutreachSummary.icon}
              />
            )}
            {leadLevelOutreachTags.map((status) => (
              <QualifiedLeadTag
                key={status.normalizedValue}
                type="outreachStatus"
                content={status.shortLabel}
                outreachTone={status.tone}
                outreachIcon={status.icon}
              />
            ))}
            {qualifiedLeadViewFilter !== QualifiedLeadViewEnum.SCOUT && industry && (
              <QualifiedLeadTag type="industry" content={industry} />
            )}
          </div>

          <div className={Styles.qualifiedLeadCardIntent}>
            <IntentSummary
              message={intentSummary}
              rating={rating}
              feedbackScore={currentScore}
              source={undefined}
              leadParameters={leadParameters}
            />
          </div>
        </>
      )}

      {!isDislikeCollapsed && (
        <div className={Styles.qualifiedLeadCardFooter}>
          {isContacted && qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT && (
            <div className={Styles.qualifiedLeadCardFooterMeta}>
              {renderFeedbackButtons()}

              {feedbackStage !== "negative" && (
                <div className={Styles.qualifiedLeadCardFooterMetaOutreachTypeContainer}>
                  <img
                    className={Styles.qualifiedLeadCardFooterMetaOutreachTypeIcon}
                    src={FolderIcon}
                    alt="accounts folder"
                  />
                  <span className={Styles.qualifiedLeadCardFooterMetaOutreachType}>
                    {playTitle ? `Accounts/${playTitle}` : "Lead added to Accounts"}
                  </span>
                </div>
              )}
            </div>
          )}

          {isContacted && (
            <div className={Styles.qualifiedLeadCardFooterSuccessRow}>
              <div className={Styles.qualifiedLeadCardFooterFeedbackGroup}>{renderFeedbackButtons()}</div>
              <div className={Styles.qualifiedLeadCardFooterSuccessMeta}>
                <div className={Styles.qualifiedLeadCardFooterMetaOutreachSuccess}>
                  <svg
                    className={Styles.qualifiedLeadCardFooterMetaOutreachSuccessIcon}
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 32 32"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      fill="currentColor"
                      d="M12.707 16.293a1 1 0 0 0-1.414 1.414zM15 20l-.707.707a1 1 0 0 0 1.414 0zm6.207-4.793a1 1 0 0 0-1.414-1.414zm-9.914 2.5l3 3l1.414-1.414l-3-3zm4.414 3l5.5-5.5l-1.414-1.414l-5.5 5.5zM29 24V11h-2v13zM26.003 8H17v2h9.003zM17 8c-.208 0-.36-.063-.552-.228c-.245-.21-.442-.477-.805-.912c-.327-.393-.755-.872-1.35-1.24C13.678 5.236 12.933 5 12 5v2c.568 0 .947.138 1.238.318c.311.194.571.465.869.822c.262.315.627.797 1.04 1.15c.463.398 1.06.71 1.853.71zm-5-3H6v2h6zM3 8v16h2V8zm3 19h20v-2H6zM6 5a3 3 0 0 0-3 3h2a1 1 0 0 1 1-1zm23 6c0-1.655-1.338-3-2.997-3v2c.55 0 .997.446.997 1zM3 24a3 3 0 0 0 3 3v-2a1 1 0 0 1-1-1zm24 0a1 1 0 0 1-1 1v2a3 3 0 0 0 3-3z"
                    />
                  </svg>
                  <span className={Styles.qualifiedLeadCardFooterMetaOutreachSuccessPath}>
                    Accounts {playTitle ? `/${playTitle}` : ""}
                  </span>
                </div>
                <button
                  type="button"
                  className={Styles.qualifiedLeadCardFooterSuccessLink}
                  onClick={handleViewAccounts}
                >
                  View
                  <ExternalLink size={14} />
                </button>
              </div>
            </div>
          )}

          {!isContacted && (
            <div className={Styles.qualifiedLeadCardFooterCtaRow}>
              {renderFeedbackButtons()}
              <button
                type="button"
                className={`${Styles.qualifiedLeadCardFooterOutreachAddToReachouts} ${
                  isUnlocking ? Styles.qualifiedLeadCardFooterOutreachAddToReachoutsLoading : ""
                }`}
                onClick={handleAddToReachouts}
                disabled={!leadId || isUnlocking}
              >
                {isUnlocking ? (
                  <>
                    <img
                      className={Styles.qualifiedLeadCardFooterOutreachAddToReachoutsSpinner}
                      src={AddingIcon}
                      alt="adding"
                    />
                    <span className={Styles.qualifiedLeadCardFooterOutreachAddToReachoutsTextAdding}>
                      Adding to Accounts
                    </span>
                  </>
                ) : (
                  <>
                    <img
                      className={Styles.qualifiedLeadCardFooterOutreachAddToReachoutsIcon}
                      src={AddToReachoutIcon}
                      alt="add to accounts"
                    />
                    <span className={Styles.qualifiedLeadCardFooterOutreachAddToReachoutsText}>Qualify this Lead</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT && !isDislikeCollapsed && (
        <button type="button" className={Styles.qualifiedLeadCardViewDetailsButton} aria-label="View Details">
          <ArrowRight size={20} />
        </button>
      )}
    </div>
  );
};
