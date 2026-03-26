import WhatsappIcon from "@/app/assets/icons/new/whatsapp.svg";
import MailIcon from "@/app/assets/icons/new/mail.svg";
import LinkedinIcon from "@/app/assets/icons/new/linkedin.svg";
import SlackIcon from "@assets/icons/new/slack.svg";
import Styles from "./index.module.scss";
import DraftIcon from "@assets/icons/new/draft-ai-blue.svg";
import XIcon from "@assets/icons/new/x.svg";
import ThreeDotsIcon from "@assets/icons/new/three-dots.svg";
import {
  EnrichedPersona,
  ContactDetailsPlatforms,
  SalesLeadCTA,
  ReportContactReason,
  EnrichedContactsResponse,
} from "@app/types";
import { openDraftModal, setIsContacted } from "@store/slices/lead-sidebar";
import { useDispatch } from "react-redux";
import { useState, useRef } from "react";
import RetryIcon from "@assets/icons/new/retry.svg";
import DoneIcon from "@assets/icons/new/done-green.svg";
import { useAppSelector } from "@store";
import { useFetchInfusedContactsQuery } from "@services/api/backend/infuse";
import ReportIcon from "@assets/icons/new/report.svg";
import useClickOutside from "@hooks/use-click-outside";
import {
  useMarkContactAsContactedOrReportMutation,
  useRequestLeadOpeningNoteMutation,
} from "@services/api/backend/leads";
import { showToast } from "@components/CustomToast";
import Tooltip from "@components/Tooltip";
import { track } from "@services/analytics/mixpanel";
import { ContactActionEvent } from "@utils/constants/mixpanel-events";

type Props = {
  activeContact: EnrichedPersona | SalesLeadCTA;
  type: ContactDetailsPlatforms;
  icons?: "colored" | "classic";
  showSparkle?: boolean;
  contact: string;
  link: string;
  openingMessage?: string;
  setIsTooltipOpen?: (isOpen: boolean) => void;
  index: number;
  threeDots?: boolean;
  shortCode: string;
  leadId: string;
};

const ContactActionButton = (props: Props) => {
  const {
    activeContact,
    type,
    contact,
    index,
    shortCode,
    leadId,
    openingMessage,
    // icons = "colored",
    threeDots = true,
  } = props;
  const dispatch = useDispatch();
  const isContacted = useAppSelector((state) => state.leadSidebar.isContacted);

  let enrichedDetailsResponse: EnrichedContactsResponse | undefined;

  if ("profile" in activeContact) {
    const { data } = useFetchInfusedContactsQuery(
      { leadId: leadId ?? "" },
      {
        skip: !leadId,
      }
    );

    enrichedDetailsResponse = data;
  }
  const [isSent, setIsSent] = useState(false);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(() => setIsDropdownOpen(false), dropdownRef);

  const [reportLeadContact] = useMarkContactAsContactedOrReportMutation();
  const [requestLeadOpeningNote] = useRequestLeadOpeningNoteMutation();

  const handleRequestOpeningNote = async () => {
    if (!openingMessage) {
      track(ContactActionEvent.OpeningNoteRequested, {
        leadId: leadId,
        personaId: (activeContact as EnrichedPersona).id || "",
        platform: type,
        contact: contact,
        source: "contact_action_button",
      });

      await requestLeadOpeningNote({
        short_code: shortCode,
        lead_id: leadId,
        persona_id: (activeContact as EnrichedPersona).id ?? "",
        contact: contact,
        platform: type ?? "",
      });
    }
  };

  const handleReportLeadContact = async (reason: ReportContactReason) => {
    if (!leadId || !(activeContact as EnrichedPersona).id) return;

    track(ContactActionEvent.ContactReported, {
      leadId: leadId,
      personaId: (activeContact as EnrichedPersona).id || "",
      platform: type,
      contact: contact,
      reportReason: reason,
      source: "dropdown_menu",
    });

    await reportLeadContact({
      lead_id: leadId ?? "",
      persona_id: (activeContact as EnrichedPersona).id ?? "",
      contact: contact,
      platform: type,
      report_reason: reason,
      is_reported: true,
    });

    showToast.success(
      "Our team is reviewing the issue & will take the necessary action on it.",
      `Contacted Reported!`,
      {
        duration: 3000,
        position: "bottom-right",
      }
    );
  };

  const isContactAlreadyContacted = () => {
    if (!enrichedDetailsResponse) return false;

    switch (type) {
      case ContactDetailsPlatforms.EMAIL:
        return enrichedDetailsResponse.contacted_emails.includes(contact);
      case ContactDetailsPlatforms.WHATSAPP:
        return enrichedDetailsResponse.contacted_phone_numbers.includes(contact);
      case ContactDetailsPlatforms.LINKEDIN:
      case ContactDetailsPlatforms.X:
        return enrichedDetailsResponse.contacted_social_profiles.some(
          (profile) => profile.platform === type && profile.url === contact
        );
      case ContactDetailsPlatforms.SLACK:
        return enrichedDetailsResponse.contacted_social_profiles.some(
          (profile) => profile.platform === type && profile.platform_id === contact
        );
      default:
        return false;
    }
  };

  const handleSend = async () => {
    track(ContactActionEvent.DraftAIClicked, {
      leadId: leadId,
      personaId: (activeContact as EnrichedPersona).id || "",
      platform: type,
      contact: contact,
      hasOpeningMessage: !!openingMessage,
      source: "contact_action_button",
    });

    setIsSent(true);
    if (isPersona) {
      dispatch(openDraftModal({ profile: activeContact, type: type, index: index }));
      handleRequestOpeningNote();
      dispatch(setIsContacted(false));
    } else {
      showToast.error("You can't generate a opening note for it.");
    }
  };

  const isPersona = "profile" in activeContact;

  return (
    <div className={Styles.contactActionButton}>
      <div className={Styles.contactActionButtonContainer}>
        <div className={Styles.contactActionButtonButton} onClick={handleSend}>
          {isSent && isContacted ? (
            <div className={Styles.contactActionButtonSend}>
              <img className={Styles.contactActionButtonSendIcon} src={DoneIcon} alt="Done" />
              <span className={Styles.contactActionButtonSendText}>Sent</span>
            </div>
          ) : (
            <>
              <img src={DraftIcon} alt="Draft AI" />
              {isContactAlreadyContacted() ? (
                <Tooltip
                  content={<div className={Styles.contactActionButtonTooltipContent}>Re-Contact</div>}
                  placement="top"
                >
                  <img src={RetryIcon} alt="Retry" />
                </Tooltip>
              ) : (
                <img
                  src={
                    type === ContactDetailsPlatforms.EMAIL
                      ? MailIcon
                      : type === ContactDetailsPlatforms.WHATSAPP
                        ? WhatsappIcon
                        : type === ContactDetailsPlatforms.LINKEDIN
                          ? LinkedinIcon
                          : type === ContactDetailsPlatforms.X
                            ? XIcon
                            : type === "slack"
                              ? SlackIcon
                              : ""
                  }
                  alt=""
                />
              )}
            </>
          )}
        </div>

        {threeDots && (
          <div
            className={Styles.contactActionButtonDots}
            ref={dropdownRef}
            onClick={() => setIsDropdownOpen((prev) => !prev)}
          >
            <img
              className={Styles.contactActionButtonDotsImage}
              src={ThreeDotsIcon}
              alt="Three Dots"
              style={{ cursor: "pointer" }}
            />
            {isDropdownOpen && (
              <div className={Styles.contactActionButtonDropdown}>
                <div
                  className={Styles.contactActionButtonDropdownItem}
                  onClick={() => handleReportLeadContact(ReportContactReason.UNREACHABLE)}
                >
                  <img className={Styles.contactActionButtonDropdownItemReportIcon} src={ReportIcon} alt="Report" />
                  <span className={Styles.contactActionButtonDropdownItemText}>Report as someone else</span>
                </div>
                <div
                  className={Styles.contactActionButtonDropdownItem}
                  onClick={() => handleReportLeadContact(ReportContactReason.WRONG_PERSON)}
                >
                  <img className={Styles.contactActionButtonDropdownItemReportIcon} src={ReportIcon} alt="Report" />
                  <span className={Styles.contactActionButtonDropdownItemText}>Invalid contact info</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactActionButton;
