import React from "react";
import Avatar from "@components/Avatar";
import DraftDropdown from "@components/DraftDropdown";
import Styles from "./index.module.scss";
import { EnrichedPersona, SalesLeadCTA } from "@app/types";

interface ProfileSectionProps {
  name: string;
  image?: string;
  role?: string | null;
  showLoading?: boolean;
  isRecommended?: boolean;
  contact?: EnrichedPersona | SalesLeadCTA;
  shortCode?: string;
  leadId?: string;
  openingNote?: string;
}

const ProfileSection: React.FC<ProfileSectionProps> = ({
  name,
  image,
  role,
  showLoading = false,
  isRecommended,
  contact,
  shortCode,
  leadId,
  openingNote,
}) => {
  return (
    <div className={Styles.profileSection}>
      <div className={Styles.profileSectionContainer}>
        <div className={Styles.profileSectionContent}>
          <Avatar name={name || "Unknown"} src={image} size="md" className={Styles.profileSectionImage} />
          <div className={Styles.profileSectionInfo}>
            <div className={Styles.profileSectionInfoContent}>
              <span className={Styles.profileSectionInfoName}>{name || "Unknown"}</span>
              {isRecommended && (
                <div className={Styles.profileSectionRecommended}>
                  <span className={Styles.profileSectionRecommendedText}>Recommended</span>
                </div>
              )}
            </div>
            {role ? (
              <span className={Styles.profileSectionInfoRole}>{role}</span>
            ) : (
              showLoading && <div className={`skeleton-base ${Styles.profileSectionRoleLoading}`} />
            )}
          </div>
        </div>

        {contact && (
          <DraftDropdown
            contact={contact}
            shortCode={shortCode ?? ""}
            leadId={leadId ?? ""}
            openingNote={openingNote}
          />
        )}
      </div>
    </div>
  );
};

export default ProfileSection;
