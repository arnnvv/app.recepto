import Styles from "./index.module.scss";

import LinkedInIcon from "@assets/icons/new/linkedin-dark-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-dark-blue.svg";
import XIcon from "@assets/icons/new/x-dark-blue.svg";
import EmailIcon from "@assets/icons/new/email-dark-blue.svg";
import PhoneAddIcon from "@assets/icons/campaigns/phone-add.svg";
import LoadingIcons from "react-loading-icons";
import { useRequestContactMutation } from "@services/api";
import { CampaignAccount } from "@app/types";

type ContactType = "linkedin" | "email" | "phone" | "x" | "others";

type ContactCountsProps = {
  count: number;
  type: ContactType;
  ctaRequestStatus?: boolean;
  ctaEnrichStatus?: "not_enriched" | "enriched" | "failed" | "enriching";
  campaignId: string;
  leadId: string;
};

const ContactCounts = (props: ContactCountsProps) => {
  const { count, type, ctaRequestStatus, ctaEnrichStatus } = props;

  const [requestContact] = useRequestContactMutation();

  const handleRequestContact = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    requestContact({
      leadId: props.leadId,
      campaignId: props.campaignId,
      requestedCta: type as keyof CampaignAccount["cta_request_status"],
    });
  };

  const getIcon = (contactType: ContactType) => {
    switch (contactType) {
      case "linkedin":
        return LinkedInIcon;
      case "email":
        return EmailIcon;
      case "phone":
        return PhoneIcon;
      case "x":
        return XIcon;
      case "others":
      default:
        return null;
    }
  };

  // if (count === 0 && type == "phone" && ctaRequestStatus === true && ctaEnrichStatus === "failed") {
  //   return (
  //     <div className={Styles.contactCounts}>
  //       <div className={Styles.contactCountsNotFound}>
  //         <span>
  //           <Info size={16} stroke="white" fill="#98a2b3" />
  //         </span>
  //       </div>
  //     </div>
  //   );
  // }
  if (count === 0 && type === "phone" && ctaRequestStatus === true && ctaEnrichStatus === "enriching") {
    return (
      <div className={Styles.contactCounts}>
        <div className={Styles.contactCountsSearching}>
          <LoadingIcons.TailSpin stroke="#757575" strokeWidth={3} width={12} height={12} />
        </div>
      </div>
    );
  }

  if (!ctaRequestStatus && (type === "phone" || type === "email")) {
    return (
      <div className={Styles.contactCountsAvailNow} onClick={handleRequestContact}>
        <div className={Styles.contactCountsAvailNowContainer}>
          <img src={PhoneAddIcon} alt="phone-add" />
          <span className={Styles.contactCountsAvailNowText}>Avail Now</span>
          {count > 0 && <span className={Styles.contactCountsAvailNowBadge}>{count}+</span>}
        </div>
      </div>
    );
  }

  if (!ctaRequestStatus && ctaEnrichStatus === "enriched" && (type === "phone" || type === "email")) {
    const icon = getIcon(type);
    return (
      <div className={Styles.contactCounts} onClick={handleRequestContact}>
        <div className={Styles.contactCountsEnriched}>
          <div className={Styles.contactCountsEnrichedBadge}>
            {icon && <img src={icon} alt={type} />} Avail Now {count > 0 ? `(${count})` : ""}
          </div>
        </div>
      </div>
    );
  }

  if (count === 0) return null;
  if (type === "others") {
    return (
      <div className={Styles.contactCounts}>
        <div className={Styles.contactCountsEnriched}>
          <span className={Styles.contactCountsEnrichedExtra}>+{count}</span>
        </div>
      </div>
    );
  }

  const icon = getIcon(type);

  return (
    <div className={Styles.contactCounts}>
      <div className={Styles.contactCountsEnriched}>
        <div className={Styles.contactCountsEnrichedBadge}>
          {icon && <img src={icon} alt={type} />} {count}
        </div>
      </div>
    </div>
  );
};

export default ContactCounts;
