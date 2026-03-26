import React from "react";
import { Check, ChevronRight, Layers, MessageSquare, Send, Users } from "lucide-react";
import type { StepKey } from "../constants";
import Styles from "../index.module.scss";

interface SequenceReviewStepProps {
  onStepClick: (step: StepKey) => void;
  selectedDripName: string | undefined;
  isSequenceReviewComplete: boolean;
  messagingReviewValue: string;
  isMessagingReviewComplete: boolean;
  leadTimelineReviewLabel: string;
  includeLeadsAddedFromHereOn: boolean;
  isLeadsReviewComplete: boolean;
  senderAccountsReviewValue: string;
  isSenderAccountsReviewComplete: boolean;
}

export function SequenceReviewStep({
  onStepClick,
  selectedDripName,
  isSequenceReviewComplete,
  messagingReviewValue,
  isMessagingReviewComplete,
  leadTimelineReviewLabel,
  includeLeadsAddedFromHereOn,
  isLeadsReviewComplete,
  senderAccountsReviewValue,
  isSenderAccountsReviewComplete,
}: SequenceReviewStepProps) {
  return (
    <div className={Styles.aiOnboardingPanel}>
      <div className={Styles.panelInnerCol}>
        <p className={Styles.stepDescription}>
          Review your campaign setup. Click Launch to proceed or go back to edit.
        </p>
        <div className={Styles.reviewBlock}>
          <div className={Styles.reviewRow} onClick={() => onStepClick("select_sequence")}>
            <div className={Styles.reviewRowCheckSlot}>
              {isSequenceReviewComplete && (
                <span className={Styles.reviewRowCheck} aria-hidden>
                  <Check size={16} strokeWidth={2.5} />
                </span>
              )}
            </div>
            <div className={Styles.reviewRowIcon}>
              <Layers strokeWidth={2.5} />
            </div>
            <div className={Styles.reviewRowContent}>
              <span className={Styles.reviewLabel}>Sequence</span>
              <span className={Styles.reviewValue}>{selectedDripName ?? "—"}</span>
            </div>
            <div className={Styles.reviewRowAction}>
              <ChevronRight size={16} strokeWidth={2.5} />
            </div>
          </div>
          <div className={Styles.reviewRow} onClick={() => onStepClick("required_inputs")}>
            <div className={Styles.reviewRowCheckSlot}>
              {isMessagingReviewComplete && (
                <span className={Styles.reviewRowCheck} aria-hidden>
                  <Check size={16} strokeWidth={2.5} />
                </span>
              )}
            </div>
            <div className={Styles.reviewRowIcon}>
              <MessageSquare strokeWidth={2.5} />
            </div>
            <div className={Styles.reviewRowContent}>
              <span className={Styles.reviewLabel}>Messaging</span>
              <span className={Styles.reviewValue}>{messagingReviewValue}</span>
            </div>
            <div className={Styles.reviewRowAction}>
              <ChevronRight size={16} strokeWidth={2.5} />
            </div>
          </div>
          <div className={Styles.reviewRow} onClick={() => onStepClick("lead_timeline")}>
            {isLeadsReviewComplete && (
              <div className={Styles.reviewRowCheck} aria-hidden>
                <Check size={16} strokeWidth={2.5} />
              </div>
            )}
            <div className={Styles.reviewRowIcon}>
              <Users strokeWidth={2.5} />
            </div>
            <div className={Styles.reviewRowContent}>
              <span className={Styles.reviewLabel}>Leads</span>
              <span className={Styles.reviewValue}>
                {leadTimelineReviewLabel}
                {includeLeadsAddedFromHereOn && " • Includes future leads"}
              </span>
            </div>
            <div className={Styles.reviewRowAction}>
              <ChevronRight size={16} strokeWidth={2.5} />
            </div>
          </div>
          <div className={Styles.reviewRow} onClick={() => onStepClick("select_outreach_profile")}>
            <div className={Styles.reviewRowCheckSlot}>
              {isSenderAccountsReviewComplete && (
                <span className={Styles.reviewRowCheck} aria-hidden>
                  <Check size={16} strokeWidth={2.5} />
                </span>
              )}
            </div>
            <div className={Styles.reviewRowIcon}>
              <Send strokeWidth={2.5} />
            </div>
            <div className={Styles.reviewRowContent}>
              <span className={Styles.reviewLabel}>Sender Accounts</span>
              <span className={Styles.reviewValue}>{senderAccountsReviewValue}</span>
            </div>
            <div className={Styles.reviewRowAction}>
              <ChevronRight size={16} strokeWidth={2.5} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
