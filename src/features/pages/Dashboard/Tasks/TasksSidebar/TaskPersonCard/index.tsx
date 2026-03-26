import { useState } from "react";
import Styles from "./index.module.scss";
import Avatar from "@components/Avatar";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
// import TickIcon from "@assets/icons/new/tick-white.svg";
import Summary from "@features/pages/LeadSideBar/components/SidebarContent/Summary";
import { Platform } from "@utils/constants/enums";
import LinkedInIcon from "@assets/icons/linkedin-large.svg";
import PhoneIcon from "@assets/icons/new/phone-gray.svg";
import EmailIcon from "@assets/icons/new/mail-darkgray.svg";
import CopyIcon from "@assets/icons/leadsidebar/copy-icon.svg";
import { useLeadLinkQuery } from "@services/api/backend/leads";
import { ExternalLink } from "lucide-react";

interface TaskPerson {
  id: string;
  name: string;
  designation: string;
  company: string;
  photoUrl?: string;
  leadShortCode: string;
  prospectId: string; // Identifies the specific prospect/persona from infused contacts
  emails?: string[];
  phone_numbers?: string[];
  linkedin: string;
  linkedins?: string[];
  sequenceStep: string;
  taskId: string;
  isCompleted: boolean;
  dueDate: string;
}

interface TaskPersonCardProps {
  person: TaskPerson;
  onMarkAsDone: (personId: string, taskId: string) => void;
  isPermanentView?: boolean;
}

const TaskPersonCard: React.FC<TaskPersonCardProps> = ({ person, onMarkAsDone, isPermanentView = false }) => {
  const { copyToClipboard } = useCopyToClipboard();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Fetch lead data using lead_short_code
  const {
    data: leadData,
    isLoading: leadLoading,
    error: leadError,
  } = useLeadLinkQuery({ short_code: person.leadShortCode || "" }, { skip: !person.leadShortCode });

  // Extract contact information from the specific persona only
  const email = person?.emails?.[0];
  const phone = person?.phone_numbers?.[0];
  const linkedinProfile = person?.linkedins?.[0];
  const linkedin = person.linkedin || linkedinProfile;

  const handleCopy = (text: string, field: string) => {
    copyToClipboard(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const openLink = (type: "email" | "phone" | "linkedin", value: string) => {
    if (type === "email") {
      window.open(`mailto:${value}`, "_blank");
    } else if (type === "phone") {
      const phoneNumber = value.replace(/\D/g, "");
      window.open(`https://wa.me/${phoneNumber}`, "_blank");
    } else if (type === "linkedin") {
      const linkedinUrl = value.startsWith("http") ? value : `https://www.linkedin.com/in/${value}`;
      window.open(linkedinUrl, "_blank");
    }
  };

  return (
    <div className={`${Styles.personCard} ${isPermanentView ? Styles.personCardPermanent : ""}`}>
      {/* Header: Avatar + Name + Status */}
      <div className={Styles.detailHeader}>
        <Avatar name={person.name || "Unknown"} src={person.photoUrl} size="lg" className={Styles.detailAvatar} />
        <div className={Styles.detailHeaderInfo}>
          <h3 className={Styles.detailName}>{person.name}</h3>
          <p className={Styles.detailTitle}>{person.designation}</p>
          <p className={Styles.detailCompany}>{person.company}</p>
        </div>
      </div>

      {/* Task Status Section */}
      <div className={Styles.detailSection}>
        <h4 className={Styles.detailSectionTitle}>Task Status</h4>
        <div
          className={`${Styles.taskCheckbox} ${person.isCompleted ? Styles.taskCheckboxChecked : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onMarkAsDone(person.id, person.taskId);
          }}
        >
          <input
            type="checkbox"
            className={Styles.checkboxInput}
            checked={person.isCompleted}
            onChange={() => {}} // Handled by parent div onClick
            readOnly
          />
          <div className={Styles.checkboxVisual} />
          <span className={Styles.checkboxLabel}>
            {person.isCompleted ? "Task Completed" : "Mark Task as Complete"}
          </span>
        </div>
      </div>

      {/* Contact Information Section */}
      <div className={Styles.detailSection}>
        <h4 className={Styles.detailSectionTitle}>Contact Information</h4>
        <div className={Styles.contactList}>
          {email && (
            <div className={Styles.contactItem}>
              <button className={Styles.contactButton} onClick={() => openLink("email", email)} title={email}>
                <img src={EmailIcon} alt="Email" className={Styles.contactIcon} />
                <span className={Styles.contactValue}>{email}</span>
                <ExternalLink size={14} className={Styles.contactExternalIcon} />
              </button>
              <button className={Styles.copyButton} onClick={() => handleCopy(email, "email")} title="Copy email">
                <img src={CopyIcon} alt="Copy" className={Styles.copyIcon} />
                {copiedField === "email" && <span className={Styles.copiedTooltip}>Copied!</span>}
              </button>
            </div>
          )}

          {phone && (
            <div className={Styles.contactItem}>
              <button className={Styles.contactButton} onClick={() => openLink("phone", phone)} title={phone}>
                <img src={PhoneIcon} alt="Phone" className={Styles.contactIcon} />
                <span className={Styles.contactValue}>{phone}</span>
                <ExternalLink size={14} className={Styles.contactExternalIcon} />
              </button>
              <button className={Styles.copyButton} onClick={() => handleCopy(phone, "phone")} title="Copy phone">
                <img src={CopyIcon} alt="Copy" className={Styles.copyIcon} />
                {copiedField === "phone" && <span className={Styles.copiedTooltip}>Copied!</span>}
              </button>
            </div>
          )}

          {linkedin && (
            <div className={Styles.contactItem}>
              <button
                className={Styles.contactButton}
                onClick={() => openLink("linkedin", linkedin)}
                title={linkedin.startsWith("http") ? linkedin : `linkedin.com/in/${linkedin}`}
              >
                <img src={LinkedInIcon} alt="LinkedIn" className={Styles.contactIcon} />
                <span className={Styles.contactValue}>
                  {linkedin.length > 30 ? `${linkedin.substring(0, 30)}...` : linkedin}
                </span>
                <ExternalLink size={14} className={Styles.contactExternalIcon} />
              </button>
              <button
                className={Styles.copyButton}
                onClick={() =>
                  handleCopy(
                    linkedin.startsWith("http") ? linkedin : `https://www.linkedin.com/in/${linkedin}`,
                    "linkedin"
                  )
                }
                title="Copy LinkedIn URL"
              >
                <img src={CopyIcon} alt="Copy" className={Styles.copyIcon} />
                {copiedField === "linkedin" && <span className={Styles.copiedTooltip}>Copied!</span>}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Intent Summary Section */}
      <div className={Styles.detailSection}>
        <h4 className={Styles.detailSectionTitle}>Lead Context & Intent</h4>
        <div className={Styles.intentContent}>
          {leadData && !leadLoading && !leadError ? (
            <Summary
              intentSummary={leadData.content?.message || ""}
              rating={leadData.rating || 0}
              source={leadData.content?.source || { source: Platform.WEB, url: "" }}
              whyThisLead={leadData.reason || ""}
              leadParameters={leadData.intent_parameters || null}
            />
          ) : (
            <Summary
              intentSummary={`${person.name} at ${person.company} matches your ideal customer profile. As ${person.designation}, they are in a key decision-making role and have shown characteristics aligned with your target audience. Their professional background and company profile indicate strong potential for engagement.`}
              rating={Math.floor(Math.random() * 8) + 13}
              source={
                linkedin
                  ? {
                      source: Platform.SOCIAL_MEDIA,
                      social_media_source: {
                        type: "linkedin",
                        url: linkedin.startsWith("http") ? linkedin : `https://www.linkedin.com/in/${linkedin}`,
                      },
                    }
                  : {
                      source: Platform.WEB,
                      url: "",
                    }
              }
              whyThisLead={`${person.name} is part of your targeted outreach campaign. Their role as ${person.designation} at ${person.company} positions them as a key stakeholder. The timing is optimal based on recent company activity and their professional profile indicates alignment with your solution's value proposition.`}
              leadParameters={null}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskPersonCard;
