import { useState, useEffect } from "react";
import { Copy, Check, Undo2 } from "lucide-react";
import Avatar from "@app/components/Avatar";
import Styles from "./index.module.scss";
import LinkedinIcon from "@assets/icons/new/linkedin-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-blue.svg";
import MailIcon from "@assets/icons/new/mail-blue.svg";
import CheckIcon from "@assets/icons/manual-task/task-done.svg";
import SkipIcon from "@assets/icons/manual-task/skip.svg";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import { useUpdateTaskProspectStatusMutation, useLeadLinkQuery } from "@services/api";
import { useDebounce } from "@hooks/debounce";
import Tooltip from "@components/Tooltip";
import { parseIntentSummary } from "@utils/intent-summary";

export type personType = {
  name: string;
  company: string;
  phone_numbers: string[];
  linkedins: string[];
  emails: string[];
  notes: string;
  status: string;
  lead_short_code?: string;
};

interface ProspectsDetailsProps {
  prospectData?: personType;
  prospectId?: string;
  taskId?: string;
}

const ProspectsDetails = ({ prospectData, prospectId, taskId }: ProspectsDetailsProps) => {
  const person = prospectData;
  const { copyToClipboard } = useCopyToClipboard();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>(person?.notes || "");
  const [updateTaskProspectStatus, { isLoading: isUpdatingStatus }] = useUpdateTaskProspectStatusMutation();
  const isCompleted = person?.status === "completed";

  const {
    data: lead,
    isLoading: isLeadLoading,
    isSuccess: isLeadSuccess,
  } = useLeadLinkQuery(
    {
      short_code: person?.lead_short_code || "",
    },
    {
      skip: !person?.lead_short_code,
    }
  );

  useEffect(() => {
    setNotes(person?.notes || "");
  }, [person?.notes, person?.name]);

  const debouncedUpdateNotes = useDebounce(async (notesValue: string) => {
    if (!prospectId || !taskId) return;

    try {
      await updateTaskProspectStatus({
        prospectId,
        taskId,
        status: person?.status as "pending" | "completed" | "skipped" | undefined,
        notes: notesValue && notesValue.trim() ? notesValue : undefined,
      }).unwrap();
    } catch (error) {
      console.error("Failed to update notes:", error);
    }
  }, 1000);

  const handleCopy = (text: string, field: string) => {
    copyToClipboard(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleStatusUpdate = async (status: "completed" | "skipped") => {
    if (!prospectId || !taskId) return;

    try {
      if (isCompleted) return;
      await updateTaskProspectStatus({
        prospectId,
        taskId,
        status,
        notes: notes && notes.trim() ? notes : undefined,
      }).unwrap();
    } catch (error) {
      console.error("Failed to update prospect status:", error);
    }
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newNotes = e.target.value;
    setNotes(newNotes);
    debouncedUpdateNotes(newNotes);
  };

  const handleSkip = () => {
    handleStatusUpdate("skipped");
  };

  const handleMarkAsDone = () => {
    handleStatusUpdate("completed");
  };

  const handleUndo = async () => {
    if (!prospectId || !taskId) return;

    try {
      await updateTaskProspectStatus({
        prospectId,
        taskId,
        status: "pending",
        notes: notes && notes.trim() ? notes : undefined,
      }).unwrap();
    } catch (error) {
      console.error("Failed to undo prospect status:", error);
    }
  };

  const currentStatus = person?.status || "pending";
  const isSkippedOrPending = currentStatus === "skipped" || currentStatus === "pending";

  const intentSummary = lead?.content?.message || "";
  const processedIntentSummary = intentSummary
    ? parseIntentSummary(intentSummary, lead?.intent_parameters ?? null)
    : "";
  const hasIntentSummary = isLeadSuccess && processedIntentSummary && processedIntentSummary.trim() !== "";

  if (!person) {
    return (
      <div className={Styles.prospectsDetailsWrapper}>
        <div className={Styles.prospectsDetailsEmpty}>
          <div className={Styles.prospectsDetailsEmptyContent}>
            <p className={Styles.prospectsDetailsEmptyText}>No prospect selected</p>
            <p className={Styles.prospectsDetailsEmptySubtext}>Select a prospect from the table to view details.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.prospectsDetailsWrapper}>
      <div className={Styles.prospectsDetails}>
        <div className={Styles.prospectsDetailsHeader}>
          <div className={Styles.prospectsDetailsHeaderProfile}>
            <div className={Styles.prospectsDetailsHeaderProfileAvatar}>
              <Avatar name={person?.name} size="lg" />
              <div className={Styles.prospectsDetailsHeaderProfileAvatarBadge}>
                <Check size={10} color="white" />
              </div>
            </div>
            <div className={Styles.prospectsDetailsHeaderProfileInfo}>
              <h2 className={Styles.prospectsDetailsHeaderProfileInfoName}>{person?.name}</h2>
              <p className={Styles.prospectsDetailsHeaderProfileInfoCompany}>{person?.company}</p>
            </div>
          </div>
          {/* <div className={Styles.prospectsDetailsHeaderProfileActions}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Mail size={16} />
              Mail
            </div>
          </div> */}
        </div>

        <div className={Styles.prospectsDetailsSection}>
          <h3 className={Styles.prospectsDetailsSectionTitle}>Contact Info</h3>
          <div className={Styles.prospectsDetailsSectionList}>
            {person?.emails && person.emails.length > 0
              ? person?.emails.map((email, index) => (
                  <div key={`email-${index}`} className={Styles.prospectsDetailsSectionListItem}>
                    <img src={MailIcon} alt="Email" className={Styles.prospectsDetailsSectionListItemIcon} />
                    <span className={Styles.prospectsDetailsSectionListItemLabel}>Email</span>
                    <span className={Styles.prospectsDetailsSectionListItemValue} title={email}>
                      {email}
                    </span>
                    <button
                      className={Styles.prospectsDetailsSectionListItemCopy}
                      onClick={() => handleCopy(email, `email-${index}`)}
                      title="Copy email"
                    >
                      {copiedField === `email-${index}` ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                ))
              : null}
            {person?.phone_numbers && person.phone_numbers.length > 0
              ? person?.phone_numbers.map((phone, index) => (
                  <div key={`phone-${index}`} className={Styles.prospectsDetailsSectionListItem}>
                    <img src={PhoneIcon} alt="Phone" className={Styles.prospectsDetailsSectionListItemIcon} />
                    <span className={Styles.prospectsDetailsSectionListItemLabel}>Phone</span>
                    <span className={Styles.prospectsDetailsSectionListItemValue} title={phone}>
                      {phone}
                    </span>
                    <button
                      className={Styles.prospectsDetailsSectionListItemCopy}
                      onClick={() => handleCopy(phone, `phone-${index}`)}
                      title="Copy phone"
                    >
                      {copiedField === `phone-${index}` ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                ))
              : null}
            {person?.linkedins && person.linkedins.length > 0
              ? person?.linkedins.map((linkedin, index) => (
                  <div key={`linkedin-${index}`} className={Styles.prospectsDetailsSectionListItem}>
                    <img src={LinkedinIcon} alt="LinkedIn" className={Styles.prospectsDetailsSectionListItemIcon} />
                    <span className={Styles.prospectsDetailsSectionListItemLabel}>LinkedIn</span>
                    <span className={Styles.prospectsDetailsSectionListItemValue} title={linkedin}>
                      {linkedin}
                    </span>
                    <button
                      className={Styles.prospectsDetailsSectionListItemCopy}
                      onClick={() => handleCopy(linkedin, `linkedin-${index}`)}
                      title="Copy LinkedIn"
                    >
                      {copiedField === `linkedin-${index}` ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                ))
              : null}
          </div>
        </div>

        {hasIntentSummary && (
          <div className={Styles.prospectsDetailsSection}>
            <h3 className={Styles.prospectsDetailsSectionTitle}>Intent Summary</h3>
            <div className={Styles.prospectsDetailsIntentSummary}>
              {isLeadLoading ? (
                <div className={Styles.prospectsDetailsIntentSummaryLoading}>
                  <p className={Styles.prospectsDetailsIntentSummaryLoadingText}>Loading intent summary...</p>
                </div>
              ) : (
                <div
                  className={Styles.prospectsDetailsIntentSummaryContent}
                  dangerouslySetInnerHTML={{ __html: processedIntentSummary }}
                />
              )}
            </div>
          </div>
        )}

        <div className={Styles.prospectsDetailsSection}>
          <h3 className={Styles.prospectsDetailsSectionTitle}>Notes</h3>
          <div className={Styles.prospectsDetailsNotes}>
            <textarea
              placeholder="Add Comment"
              className={Styles.prospectsDetailsNotesInput}
              value={notes}
              onChange={handleNotesChange}
            />
          </div>
        </div>
      </div>

      <div className={Styles.prospectsDetailsFooter}>
        <div
          className={[
            Styles.prospectsDetailsFooterActions,
            isCompleted ? Styles.prospectsDetailsFooterActionsHidden : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <Tooltip
            content={
              <div
                style={{
                  padding: "0.25rem 0.5rem",
                  borderRadius: "8px",
                  color: "#8e97ab",
                  background: "white",
                }}
              >
                Mark as skipped
              </div>
            }
            placement="top"
          >
            <button
              className={Styles.prospectsDetailsFooterActionsButton}
              onClick={handleSkip}
              disabled={isUpdatingStatus || isCompleted}
            >
              <img src={SkipIcon} alt="Skip" className={Styles.prospectsDetailsFooterActionsButtonIcon} />
            </button>
          </Tooltip>
        </div>
        {isCompleted ? (
          <div className={Styles.prospectsDetailsFooterStatusContainer}>
            <span className={Styles.prospectsDetailsFooterStatusBadge}>
              <img className={Styles.prospectsDetailsFooterStatusBadgeIcon} src={CheckIcon} alt="Check" />
              <span className={Styles.prospectsDetailsFooterStatusBadgeText}>Done</span>
            </span>
            <button
              className={Styles.prospectsDetailsFooterUndoButton}
              onClick={handleUndo}
              disabled={isUpdatingStatus}
              title="Undo"
            >
              <Undo2 size={16} />
            </button>
          </div>
        ) : (
          <button
            className={[
              Styles.prospectsDetailsFooterButton,
              isSkippedOrPending ? Styles.prospectsDetailsFooterButtonSkippedOrPending : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={handleMarkAsDone}
            disabled={isUpdatingStatus}
          >
            <div className={Styles.prospectsDetailsFooterButtonContent}>
              <img className={Styles.prospectsDetailsFooterButtonIcon} src={CheckIcon} alt="Check" />
              <span className={Styles.prospectsDetailsFooterButtonText}>Mark as done</span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProspectsDetails;
