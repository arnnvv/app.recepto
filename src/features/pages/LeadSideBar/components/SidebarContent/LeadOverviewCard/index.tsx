import Styles from "./index.module.scss";
import LeadTag from "@components/LeadTag";
import DomainIcon from "@assets/icons/leadsidebar/domain.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import Avatar from "@components/Avatar";
import { Link } from "react-router-dom";
import ColorDropdown from "@components/ColorDropdown";
import { SalesLeadStatusEnum, statusItems } from "@utils/constants";
import { useUpdateSalesLeadMutation } from "@services/api";
import { useRef, useState } from "react";

type LeadOverviewCardProps = {
  campaignType?: string;
  campanyPhotoUrl: string | null;
  name?: string | null;
  domain?: string | null;
  linkedin?: string | null;
  leadId?: string;
  number_of_employees?: number | null;
  funding_round?: string | null;
  industry_tag?: string | null;
  location?: string | null;
  playTitle: string | null;
  status?: SalesLeadStatusEnum;
  companyDescription?: string | null;
};

const LeadOverviewCard = ({
  name,
  campanyPhotoUrl,
  domain,
  linkedin,
  status,
  leadId,
  number_of_employees,
  funding_round,
  industry_tag,
  location,
  companyDescription,
}: LeadOverviewCardProps) => {
  const [updateLeadStatus] = useUpdateSalesLeadMutation();
  const [imageError, setImageError] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const MAX_DESCRIPTION_LENGTH = 150;
  const shouldShowReadMore = companyDescription && companyDescription.length > MAX_DESCRIPTION_LENGTH;
  const displayDescription = isDescriptionExpanded
    ? companyDescription
    : companyDescription?.substring(0, MAX_DESCRIPTION_LENGTH);

  const handleStatusChange = (status: SalesLeadStatusEnum, leadId: string) => {
    updateLeadStatus({
      id: leadId,
      status,
    });
  };

  const statusDropdownRef = useRef<HTMLDivElement>(null);

  const handleStatusRowClick = (e: React.MouseEvent) => {
    if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
      statusDropdownRef.current.click();
    }
  };

  return (
    <div className={Styles.companyCard}>
      <div className={Styles.companyCardMain}>
        <div className={Styles.companyCardCompany}>
          <div className={Styles.companyCardCompanyInfo}>
            <div className={Styles.companyCardCompanyAvatar}>
              {campanyPhotoUrl && !imageError ? (
                <img
                  src={campanyPhotoUrl}
                  alt="company"
                  className={Styles.companyCardCompanyAvatarImage}
                  onError={() => {
                    setImageError(true);
                  }}
                />
              ) : (
                <Avatar name={name || "Unknown Company"} />
              )}
            </div>
            <div className={Styles.companyCardCompanyDetails}>
              <h3 className={Styles.companyCardCompanyName}>{name || "Unknown Company"}</h3>
              <p className={Styles.companyCardCompanyType}>{industry_tag}</p>
            </div>
          </div>

          {(domain || linkedin) && (
            <div className={Styles.companyCardCompanyContacts}>
              <div className={Styles.companyCardCompanyContactsWrapper}>
                {domain && (
                  <Link
                    to={`https://${domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className={Styles.companyCardCompanyContactDomain}
                  >
                    <img src={DomainIcon} alt="domain" className={Styles.companyCardCompanyContactDomainIcon} />
                  </Link>
                )}
                {linkedin && (
                  <Link
                    to={linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className={Styles.companyCardCompanyContactLinkedin}
                  >
                    <img src={LinkedInIcon} alt="linkedin" className={Styles.companyCardCompanyContactLinkedinIcon} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {companyDescription && (
          <div className={Styles.companyCardDescription}>
            <p className={Styles.companyCardDescriptionText}>
              {displayDescription}
              {!isDescriptionExpanded && shouldShowReadMore && "..."}
              {shouldShowReadMore && (
                <button
                  className={Styles.companyCardDescriptionReadMore}
                  onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                >
                  {isDescriptionExpanded ? " Read less" : " Read more"}
                </button>
              )}
            </p>
          </div>
        )}

        {(location || number_of_employees || funding_round) && (
          <div className={Styles.companyCardTags}>
            {location && <LeadTag type="location" content={location} />}
            {number_of_employees && <LeadTag type="employeeCount" content={number_of_employees} />}
            {funding_round && <LeadTag type="fundingRound" content={funding_round} />}
          </div>
        )}

        <div
          className={Styles.companyCardStatus}
          onClick={handleStatusRowClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              statusDropdownRef.current?.click();
            }
          }}
        >
          <div className={Styles.companyCardStatusText}>Contact Status</div>

          <ColorDropdown
            ref={statusDropdownRef}
            defaultValue={status || SalesLeadStatusEnum.UNLOCKED}
            items={statusItems}
            position="left"
            onSelect={(item) => {
              handleStatusChange(item.label, leadId || "");
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default LeadOverviewCard;
