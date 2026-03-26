import { memo } from "react";
import Styles from "./index.module.scss";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import FolderIcon from "@/app/assets/icons/campaigns/folder-icon.svg";
import HoverToggle from "@app/components/HoverToggle";

interface ContactListProps {
  name: string;
  avatarUrl?: string;
  campaignId?: string;
  playId?: string;
  /** Whether the play instance is active. Omit for manual/automated campaigns or when unknown. */
  isActive?: boolean;
}

const ContactList = memo(({ name, avatarUrl, campaignId, playId, isActive }: ContactListProps) => {
  const colorScheme = getPlayColorScheme(playId ?? campaignId ?? name);
  const isCampaignType = name === "Manual Campaign" || name === "Automated Campaign";
  const ContactIcon = getIconForPlay(name);

  return (
    <div className={Styles.contactList}>
      <div className={Styles.contactListLeft}>
        <div className={Styles.contactListAvatarBadge} style={{ backgroundColor: colorScheme.primary }}>
          {isCampaignType ? (
            <img src={FolderIcon} alt={name} className={Styles.contactListAvatarIcon} />
          ) : avatarUrl ? (
            <img src={avatarUrl} alt={name} className={Styles.contactListAvatarIcon} />
          ) : (
            <ContactIcon className={Styles.contactListAvatarIcon} size={17} strokeWidth={2.5} color="white" />
          )}
        </div>
        <div className={Styles.contactListInfo}>
          <div className={Styles.contactListName}>{name}</div>
          {typeof isActive === "boolean" && (
            <span
              className={isActive ? Styles.contactListStatusActive : Styles.contactListStatusInactive}
              title={isActive ? "Active" : "Inactive"}
            >
              {isActive ? "Active" : "Inactive"}
            </span>
          )}
        </div>
      </div>
      {campaignId && (
        <div className={Styles.contactListHoverToggle}>
          <HoverToggle />
        </div>
      )}
    </div>
  );
});

export default ContactList;
