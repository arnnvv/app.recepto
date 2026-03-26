import React from "react";
import { ThumbsDown, ThumbsUp, X } from "lucide-react";
import Styles from "./index.module.scss";
import { useAppDispatch, useAppSelector } from "@store";
import { dismissNudge } from "@store/slices/feedback-nudge";
import { FEEDBACK_GOAL_COUNT } from "@store/slices/feedback-nudge";

const MOTIVATING_MESSAGES = [
  "Your feedback shapes better leads. Keep it up!", // Won't be seen (shown on 0 but component is hidden)
  "Great start! 1st feedback helps us learn your preferences.",
  "Awesome! You're actively training the AI.",
  "Nice work! Your lead recommendations are getting sharper.",
  "Almost halfway there! Thanks for your input.",
  "5 down! You're a feedback champion today.",
];

const FeedbackNudge: React.FC = () => {
  const dispatch = useAppDispatch();
  const feedbackCountToday = useAppSelector((state) => state.feedbackNudge?.feedbackCountToday ?? 0);
  const nudgeDismissedAt = useAppSelector((state) => state.feedbackNudge?.nudgeDismissedAt ?? null);
  const isLeadSidebarOpen = useAppSelector((state) => state.leadSidebar?.isOpen ?? false);

  const progress = Math.min(feedbackCountToday / FEEDBACK_GOAL_COUNT, 1);
  const remaining = Math.max(FEEDBACK_GOAL_COUNT - feedbackCountToday, 0);
  const isComplete = feedbackCountToday >= FEEDBACK_GOAL_COUNT;

  const handleDismiss = () => {
    dispatch(dismissNudge());
  };

  // Hide if dismissed, if no feedback given yet, or if sidebar is open
  if (nudgeDismissedAt !== null || feedbackCountToday === 0 || isLeadSidebarOpen) {
    return null;
  }

  const message = isComplete
    ? "Daily goal reached! You're training the AI."
    : feedbackCountToday <= 5
      ? MOTIVATING_MESSAGES[feedbackCountToday]
      : `Rate ${remaining} more to reach your daily goal.`;

  const rootClassName = [Styles.feedbackNudge];
  if (isComplete) {
    rootClassName.push(Styles.feedbackNudgeComplete);
  }

  return (
    <div key={feedbackCountToday} className={rootClassName.join(" ")}>
      <div className={Styles.feedbackNudgeIcon}>
        <div className={Styles.feedbackNudgeIconGraphic} aria-hidden="true">
          <ThumbsUp className={Styles.feedbackNudgeIconPositive} size={10} strokeWidth={2.5} />
          <ThumbsDown className={Styles.feedbackNudgeIconNegative} size={10} strokeWidth={2.5} />
        </div>
      </div>

      <div className={Styles.feedbackNudgeInfo}>
        <span className={Styles.feedbackNudgeText}>{message}</span>
      </div>

      <div className={Styles.feedbackNudgeProgress}>
        <div className={Styles.feedbackNudgeProgressTrack}>
          <div className={Styles.feedbackNudgeProgressBar} style={{ width: `${progress * 100}%` }} />
        </div>
        <span className={Styles.feedbackNudgeProgressCount}>
          {feedbackCountToday}/{FEEDBACK_GOAL_COUNT}
        </span>
      </div>

      <button type="button" className={Styles.feedbackNudgeDismiss} onClick={handleDismiss} aria-label="Dismiss">
        <X size={14} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default FeedbackNudge;
