import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";
import LeadTag from "@components/LeadTag";
import LockIcon from "@assets/icons/lead-link/lock.svg";
import { useMemo } from "react";
import { LeadType } from "@utils/constants/enums";
import { formatString } from "@utils/pretty-functions";

type CardProfileProps = {
  name: string;
  source?: string;
  leadType?: LeadType;
  communityType?: string;
  time: Date;
  designation?: string;
  avatarUrl?: string;
  companyName?: string;
  isCampaign?: boolean;
  isLocked?: boolean;
};

const CardProfile = ({
  name,
  source,
  leadType,
  communityType,
  designation,
  avatarUrl,
  companyName,
  time,
  isCampaign = false,
  isLocked = false,
}: CardProfileProps) => {
  const sourceText = useMemo(() => {
    const defaultSourceText = (
      <span>
        Posted on a <b>Website</b>
      </span>
    );
    if (leadType === LeadType.SIGNAL) {
      if (source) {
        return (
          <span>
            Posted on <b>{formatString(source)}</b>
          </span>
        );
      } else if (communityType) {
        return (
          <span>
            Searching in <b>{communityType}</b>
          </span>
        );
      } else {
        return defaultSourceText;
      }
    } else {
      return defaultSourceText;
    }
  }, [leadType, source]);

  const avatarWrapperClassName = [Styles.cardProfileAvatarWrapper, isLocked && Styles.cardProfileAvatarWrapperLocked]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={Styles.cardProfile}>
      <div className={avatarWrapperClassName}>
        <Avatar name={name} src={avatarUrl || null} />
        {isLocked && (
          <div className={Styles.cardProfileAvatarLockOverlay}>
            <img className={Styles.cardProfileAvatarLockIcon} src={LockIcon} alt="Locked" />
          </div>
        )}
      </div>
      <div className={Styles.cardProfileDetails}>
        {!isCampaign && <p className={Styles.cardProfileDetailsName}>{sourceText}</p>}
        {isCampaign && <p className={Styles.cardProfileDetailsCampaign}>{companyName}</p>}
        <div className={Styles.cardProfileDetailsTags}>
          {designation && (
            <p className={Styles.cardProfileDetailsDesignation}>
              {designation}
              {companyName && ` • `}
            </p>
          )}

          <LeadTag type="time" content={time} />
        </div>
      </div>
    </div>
  );
};

export default CardProfile;
