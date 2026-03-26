import Styles from "./index.module.scss";
import { Heart, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import LeadTag from "@components/LeadTag";
import { LeadTags } from "@app/types";
import CheckIcon from "@assets/icons/lead/card/account-tick.svg";
import ContactIcon from "@assets/icons/lead/card/contact.svg";
import { FeedbackType, LeadType } from "@utils/constants/enums";
import FeedbackModal from "@features/layouts/DashboardLayout/components/FeedbackModal";
import { useAppDispatch, useAppSelector } from "@store";
import { Link, useLocation } from "react-router-dom";
import { useRequestContactMutation, useUpdateLeadMutation } from "@services/api/backend/leads";
import { setShortlistLeadId } from "@store/slices/shortlist";
import LeadCardActions from "./actions";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import { ARCHIVE_ROUTE } from "@utils/constants/internal-routes";
import { Undo } from "lucide-react";
import { setSelectedContactIndex } from "@store/slices/lead-sidebar";
import { track } from "@services/analytics/mixpanel";
import { LeadActionEvent } from "@utils/constants/mixpanel-events";
import Tooltip from "@components/Tooltip";
import UnlockButton from "@components/UnlockButton";
import IntentSummary from "@components/IntentSummary";
import CardProfile from "../../../Components/Profile";

export type LeadCardProps = {
  leadId: string;
  name: string;
  companyName?: string;
  leadType: LeadType;
  image?: string;
  time: Date;
  tags?: LeadTags;
  intentCategory?: string;
  message?: string;
  rating: number;
  credits: number;
  contacted: boolean;
  source?: string;
  onShortlist?: () => void;
  onArchive?: (leadId: string) => void;
  shortCode: string;
  isArchived: boolean;
  campaignName?: string;
  setUnarchiveModalState?: (params: { isOpen: boolean; credits?: number; leadId?: string }) => void;
};

const LeadCard = ({
  name,
  leadId,
  leadType,
  source,
  companyName,
  image,
  time,
  tags,
  intentCategory,
  message,
  rating,
  credits,
  contacted,
  shortCode,
  isArchived,
  campaignName,
  setUnarchiveModalState,
}: LeadCardProps) => {
  const dispatch = useAppDispatch();
  const shortlist = useAppSelector((state) => state.shortlist.shortlist);
  const [shortlisted, setShortlisted] = useState(false);
  const { copyToClipboard } = useCopyToClipboard();
  const [copyActive, setCopyActive] = useState(false);
  const [showRemoveAnimation, setShowRemoveAnimation] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setShortlisted(shortlist.includes(leadId));
  }, [shortlist, leadId]);
  const [feedbackModalType, setFeedbackModalType] = useState<FeedbackType>(FeedbackType.GENERAL);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const activeLeadFeedback = useAppSelector((state) => state.leadSidebar.feedback);
  const superAdminState = useAppSelector((state) => state.superadmin);
  const [updateLead] = useUpdateLeadMutation();
  const contacts = useAppSelector((state) => state.contacts.contacts);
  const isArchivedRoute = location.pathname === ARCHIVE_ROUTE || location.pathname === `${ARCHIVE_ROUTE}/`;

  const handleShowFeedback = () => {
    track(LeadActionEvent.ShowFeedback, {
      leadId: leadId,
      leadType: leadType,
      company: superAdminState.active_company?.name,
      source: "lead_card",
    });
    setFeedbackModalType(FeedbackType.GENERAL);
    setShowFeedbackModal(true);
  };

  const handleCopyContact = () => {
    track(LeadActionEvent.CopyLeadLink, {
      leadId: leadId,
      leadType: leadType,
      company: superAdminState.active_company?.name,
      source: "lead_card",
    });
    setCopyActive(true);
    const domain = window.location.origin;
    const shareLink = `${domain}/dashboard/lead/${shortCode}`;
    copyToClipboard(shareLink);
    const timeout = setTimeout(() => {
      setCopyActive(false);
      clearTimeout(timeout);
    }, 2000);
  };

  const handleShortlist = () => {
    const isCurrentlyShortlisted = shortlisted;
    track(isCurrentlyShortlisted ? LeadActionEvent.UnshortlistLead : LeadActionEvent.ShortlistLead, {
      leadId: leadId,
      leadType: leadType,
      company: superAdminState.active_company?.name,
      credits: credits,
    });
    setShortlisted(!shortlisted);
    dispatch(setShortlistLeadId(leadId));
  };

  const handleArchiveLead = async () => {
    track(LeadActionEvent.ArchiveLead, {
      leadId: leadId,
      leadType: leadType,
      company: superAdminState.active_company?.name,
      source: "lead_card",
    });
    setShowRemoveAnimation(true);
    setTimeout(async () => {
      await updateLead({
        id: leadId,
        is_archived: true,
        companyId: superAdminState.active_company?.id,
      });
      setShowRemoveAnimation(false);
    }, 500);
  };

  const handleUndoArchive = () => {
    track(LeadActionEvent.UnarchiveLead, {
      leadId: leadId,
      leadType: leadType,
      company: superAdminState.active_company?.name,
      source: "lead_card",
    });
    setUnarchiveModalState?.({
      isOpen: true,
      leadId,
    });
  };

  const [sendRequestContact, { isLoading: isRequestContactLoading, isSuccess: isRequestContactSuccess }] =
    useRequestContactMutation();

  const isRequesting = isRequestContactLoading;
  const isRequestSuccess =
    (!isRequesting && isRequestContactSuccess) || (!isRequesting && !isRequestContactSuccess && contacted);

  const isUnlocked = !isRequesting && isRequestSuccess && contacted;

  return (
    <div className={`${Styles.leadCard} ${showRemoveAnimation ? Styles.leadCardRemoveAnimation : ""}`}>
      <div className={Styles.leadCardHeader}>
        <CardProfile
          name={name}
          source={source}
          leadType={leadType}
          communityType={tags?.community_type}
          designation={tags?.designation || ""}
          avatarUrl={image || ""}
          companyName={companyName}
          time={new Date(time)}
        />

        {!isArchivedRoute && !isArchived ? (
          <LeadCardActions
            onFeedback={handleShowFeedback}
            copyActive={copyActive}
            onCopyLink={handleCopyContact}
            onArchive={handleArchiveLead}
          />
        ) : (
          <Tooltip content={<span className={Styles.unarchiveButtonText}>Unarchive</span>} placement="right">
            <button className={Styles.unarchiveButton} onClick={handleUndoArchive}>
              <Undo size={18} className={Styles.unarchiveButtonIcon} color="#667085" />
            </button>
          </Tooltip>
        )}
      </div>

      <div className={Styles.leadCardBody}>
        <div className={Styles.leadCardBodyContainer}>
          <div className={Styles.tagsContainer}>
            {intentCategory && <LeadTag type="other" content={intentCategory} />}
          </div>

          {(tags?.country || tags?.size || tags?.funding || tags?.industry) && (
            <div className={Styles.companyDetailsTags}>
              {tags?.country && <LeadTag type="location" content={tags?.country ?? "Undisclosed"} />}
              {tags?.size && <LeadTag type="employeeCount" content={tags?.size} />}
              {tags?.funding && <LeadTag type="fundingRound" content={tags?.funding} />}
              {tags?.industry && <LeadTag type="industry" content={tags?.industry} />}
            </div>
          )}

          <IntentSummary message={message ?? ""} rating={rating} />
        </div>
      </div>

      <div className={Styles.leadCardActions}>
        {isUnlocked && (
          <div className={Styles.contactSuccess}>
            <div className={Styles.contactSuccessContent}>
              <img className={Styles.contactSuccessIcon} src={CheckIcon} alt="check" />

              <div className={Styles.contactSuccessText}>
                <div className={Styles.contactSuccessTitle}>Lead Added To {campaignName ?? "Your Campaign"} </div>
                <div className={Styles.contactSuccessSubtitle}>Contact enrichments started</div>
              </div>
            </div>
            <Link
              className={Styles.viewContactButton}
              to={"/dashboard/crm"}
              onClick={() => {
                dispatch(setSelectedContactIndex(contacts - 1));
              }}
            >
              <img src={ContactIcon} alt="contact" />
              <span className={Styles.viewContactButtonText}>View Reachouts</span>
            </Link>
          </div>
        )}
        {!isUnlocked && !isRequesting && (
          <>
            <UnlockButton
              leadId={leadId}
              credits={credits}
              source="lead_card"
              sendRequestContact={sendRequestContact}
            />

            <button
              className={`${Styles.shortlistButton} ${shortlisted ? Styles.shortlisted : ""}`}
              onClick={handleShortlist}
            >
              <Heart size={16} className={Styles.heartIcon} fill={shortlisted ? "currentColor" : "none"} />
              <span className={Styles.shortlistButtonText}>Shortlist</span>
            </button>
          </>
        )}

        {!isUnlocked && isRequesting && (
          <div className={Styles.leadCardLoadingButton}>
            <LoaderCircle size={16} className={Styles.leadCardLoadingIcon} />
            <span className={Styles.leadCardLoadingText}>Adding to Reachouts</span>
          </div>
        )}
      </div>

      {showFeedbackModal && leadId && (
        <FeedbackModal
          onClose={() => setShowFeedbackModal(false)}
          type={feedbackModalType}
          companyId={superAdminState.active_company?.id}
          leadId={leadId}
          feedback={activeLeadFeedback}
        />
      )}
    </div>
  );
};

export default LeadCard;
