import { useCallback, useRef, useState } from "react";
import ModalWrapper from "@components/Modal";
import { FeedbackType } from "@utils/constants/enums";
import FeedbackIcon from "@assets/icons/new/feedback.svg";
import FeedbackWardIcon from "@assets/icons/new/feedback-ward.svg";
import { useUpdateLeadMutation } from "@services/api";
import { BadFeedback, GoodFeedback } from "@utils/constants/enums";
import Styles from "./index.module.scss";
import { LeadFeedback } from "@app/types";
import Lottie from "lottie-react";
import FeedbackAnimation from "@assets/animations/feedback.json";
import useClickOutside from "@hooks/use-click-outside";

interface FeedbackConfig {
  reasonsTitle: string;
  reasons: Array<{
    label: string;
    value: GoodFeedback | BadFeedback;
  }>;
}

const FEEDBACK_CONFIGS: Record<FeedbackType, FeedbackConfig> = {
  [FeedbackType.GENERAL]: {
    reasonsTitle: "",
    reasons: [],
  },
  [FeedbackType.LOW_LIKED]: {
    reasonsTitle: "Why is the lead relevant?",
    reasons: [
      {
        label: "Matches our requirements",
        value: GoodFeedback.MATCH_REQUIREMENT,
      },
      {
        label: "Better potential than score suggests",
        value: GoodFeedback.BETTER_POTENTIAL,
      },
      { label: "Good budget signal", value: GoodFeedback.GOOD_BUDGET },
      { label: "Other reason", value: GoodFeedback.OTHER },
    ],
  },
  [FeedbackType.HIGH_DISLIKED]: {
    reasonsTitle: "Why isn't the lead relevant?",
    reasons: [
      {
        label: "Not relevant for my business",
        value: BadFeedback.NOT_RELEVANT,
      },
      { label: "Poor lead quality", value: BadFeedback.POOR_QUALITY },
      { label: "Duplicate lead", value: BadFeedback.DUPLICATE },
      { label: "Other reason", value: BadFeedback.OTHER },
    ],
  },
};

interface Props {
  onClose: () => void;
  type: FeedbackType;
  leadId: string;
  companyId?: string;
  feedback?: LeadFeedback | null;
}

enum BlocklistOption {
  NONE = "none",
  REMOVE_LEAD = "remove_lead",
  BLOCK_SOURCE = "block_source",
}

const FeedbackModal = ({ onClose, type, leadId, companyId, feedback }: Props) => {
  const [formData, setFormData] = useState<{
    score: number;
    reason: GoodFeedback | BadFeedback | "";
    additionalFeedback: string;
    blocklistOption: BlocklistOption;
  }>({
    score: feedback?.expected_score ?? 6,
    reason: feedback?.reason ?? "",
    additionalFeedback: feedback?.information ?? "",
    blocklistOption: BlocklistOption.NONE, // Default to none selected
  });
  const feedbackRef = useRef<HTMLDivElement>(null);

  const config = FEEDBACK_CONFIGS[type];
  const scores = Array.from({ length: 10 }, (_, i) => ({
    value: i + 1,
    label: i + 1,
  }));
  const [updateLead, { isSuccess, isLoading }] = useUpdateLeadMutation();
  useClickOutside(
    useCallback(() => {
      onClose();
    }, []),
    feedbackRef!
  );
  const handleBlocklistOptionChange = (option: BlocklistOption) => {
    setFormData((prev) => ({
      ...prev,
      blocklistOption: prev.blocklistOption === option ? BlocklistOption.NONE : option,
    }));
  };

  const handleSubmit = async () => {
    const feedbackBody: LeadFeedback = {
      expected_score: formData.score,
      reason: formData.reason || undefined,
      information: formData.additionalFeedback || undefined,
    };

    switch (formData.blocklistOption) {
      case BlocklistOption.BLOCK_SOURCE:
        await updateLead({
          id: leadId,
          companyId,
          feedback: feedbackBody,
          block_source: true,
        }).unwrap();
        break;
      case BlocklistOption.REMOVE_LEAD:
        await updateLead({
          id: leadId,
          companyId,
          feedback: feedbackBody,
          shortlisted_status: "disliked",
        }).unwrap();
        break;
      case BlocklistOption.NONE:
      default:
        // Just update with feedback
        await updateLead({
          id: leadId,
          companyId,
          feedback: feedbackBody,
        }).unwrap();
        break;
    }
  };

  if (isSuccess || isLoading) {
    return (
      <ModalWrapper title="" onClose={onClose}>
        <div className={Styles.feedbackSuccess}>
          <Lottie
            style={{
              height: "200px",
              width: "200px",
            }}
            animationData={FeedbackAnimation}
          />
          <div className={Styles.feedbackSuccessMessage}>
            <h3>Thank you for sharing your feedback</h3>
            <p>
              Your feedback helps our system learn and improve, ensuring you get better, high-intent leads over time.
            </p>
          </div>
          <button className={Styles.feedbackSuccessButton} onClick={onClose}>
            Done
          </button>
        </div>
      </ModalWrapper>
    );
  }

  return (
    <ModalWrapper
      title={
        <div className={Styles.feedbackModalHeader}>
          <div className={Styles.feedbackModalHeaderTitle}>
            <img src={FeedbackIcon} alt="feedback" />
            <span>Provide Feedback</span>
          </div>
          <div className={Styles.feedbackModalHeaderTagline}>
            <img src={FeedbackWardIcon} alt="feedback" />
            <span>Your feedback helps us deliver more relevant leads</span>
          </div>
        </div>
      }
      onClose={onClose}
      ref={feedbackRef}
    >
      <div className={Styles.feedbackModalScore} ref={feedbackRef}>
        <span className={Styles.feedbackModalScoreTitle}>How would you score this lead?</span>
        <div className={Styles.feedbackModalScoreIndicator}>
          <span>Very bad</span>
          <span>Good</span>
        </div>
        <div className={Styles.feedbackModalScoreRating}>
          <div className={Styles.feedbackModalScoreButtons}>
            {scores.map((score) => (
              <button
                key={score.value}
                onClick={() => setFormData({ ...formData, score: score.value })}
                className={[Styles.scoreButton, formData.score === score.value ? Styles.selected : ""].join(" ")}
              >
                {score.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {type !== FeedbackType.GENERAL && config.reasons.length > 0 && (
        <div className={Styles.feedbackModalReasons}>
          <h3 className={Styles.feedbackModalReasonsTitle}>{config.reasonsTitle}</h3>
          <div className={Styles.feedbackModalReasonsOptions}>
            {config.reasons.map(({ label, value }) => (
              <button
                key={value}
                onClick={() => setFormData({ ...formData, reason: value })}
                className={[Styles.reasonButton, formData.reason === value ? Styles.selected : ""].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={Styles.feedbackModalAdditional}>
        <h3 className={Styles.feedbackModalAdditionalTitle}>Can you tell us more? (Optional)</h3>
        <textarea
          className={Styles.feedbackModalAdditionalInput}
          placeholder="Add feedback"
          value={formData.additionalFeedback}
          onChange={(e) => setFormData({ ...formData, additionalFeedback: e.target.value })}
        />
      </div>
      {type !== FeedbackType.LOW_LIKED && (
        <div className={Styles.feedbackModalAdditional}>
          <h3 className={Styles.feedbackModalAdditionalTitle}>Blocklisting Options (Optional)</h3>
          <div className={Styles.feedbackModalAdditionalOptions}>
            <div
              className={[
                Styles.feedbackOptionButton,
                formData.blocklistOption === BlocklistOption.REMOVE_LEAD ? Styles.selected : "",
              ].join(" ")}
              onClick={() => handleBlocklistOptionChange(BlocklistOption.REMOVE_LEAD)}
            >
              <span className={Styles.feedbackOptionCircle}></span>
              <span className={Styles.feedbackModalAdditionalLabel}>Remove this specific lead</span>
            </div>
            <div
              className={[
                Styles.feedbackOptionButton,
                formData.blocklistOption === BlocklistOption.BLOCK_SOURCE ? Styles.selected : "",
              ].join(" ")}
              onClick={() => handleBlocklistOptionChange(BlocklistOption.BLOCK_SOURCE)}
            >
              <span className={Styles.feedbackOptionCircle}></span>
              <span className={Styles.feedbackModalAdditionalLabel}>Block all leads from this company</span>
            </div>
          </div>
        </div>
      )}

      <div className={Styles.feedbackModalActions}>
        <button className={Styles.feedbackModalActionsCancel} onClick={onClose}>
          Cancel
        </button>
        <button
          className={Styles.feedbackModalActionsSubmit}
          onClick={handleSubmit}
          disabled={type !== FeedbackType.GENERAL && !formData.reason}
        >
          Submit
        </button>
      </div>
    </ModalWrapper>
  );
};

export default FeedbackModal;
