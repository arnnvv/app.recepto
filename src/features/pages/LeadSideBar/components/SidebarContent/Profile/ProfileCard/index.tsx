import Avatar from "@components/Avatar";
import OutreachStatusIcon from "@components/OutreachStatusIcon";
import { mergeModuleClasses } from "@utils/classes/className";
import Styles from "./index.module.scss";
import { useState } from "react";
import { UsersRound } from "lucide-react";
import RightArrowIcon from "@assets/icons/leadsidebar/right-arrow.svg";
import DownArrowIcon from "@assets/icons/leadsidebar/down-arrow.svg";
import ContactTag from "../ContactTag";
import { EnrichedContact } from "@app/types/model/base";
import ContactItem from "../ContactItem";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import type { OutreachStatusPresentation } from "@utils/outreach-status";

type LeadSideBarProfileCardProps = {
  photoUrl?: string;
  name?: string;
  designation?: string;
  contacts: EnrichedContact | null;
  sourceSlackWorkspace: string;
  mutualsCount?: number;
  outreachStatus?: OutreachStatusPresentation | null;
  onOpenDraftMessage?: (method: "email" | "linkedin") => void;
  hubspotSelectMode?: boolean;
  hubspotSelected?: boolean;
  onHubspotToggle?: () => void;
};

const getOutreachBadgeToneClassName = (
  tone: OutreachStatusPresentation["tone"],
  icon: OutreachStatusPresentation["icon"]
) => {
  // Pending uses neutral (grayish) to match lead feed tag design
  const effectiveTone = icon === "pending" ? "neutral" : tone;
  const toneMap: Record<OutreachStatusPresentation["tone"], string> = {
    brand: "brand",
    warning: "warning",
    success: "success",
    neutral: "neutral",
    error: "error",
  };
  return Styles[`leadSidebarProfileOutreachBadge${toneMap[effectiveTone]}`];
};

const LeadSideBarProfileCard = ({
  photoUrl,
  name,
  designation,
  contacts,
  sourceSlackWorkspace,
  mutualsCount = 0,
  outreachStatus,
  onOpenDraftMessage,
  hubspotSelectMode = false,
  hubspotSelected = false,
  onHubspotToggle,
}: LeadSideBarProfileCardProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [copiedState, setCopiedState] = useState<Record<string, boolean>>({});
  const { copyToClipboard } = useCopyToClipboard();

  const handleCopy = (text: string, tooltipKey: string) => {
    if (!text) return;

    copyToClipboard(text);
    setCopiedState((prev) => ({
      ...prev,
      [tooltipKey]: true,
    }));

    setTimeout(() => {
      setCopiedState((prev) => ({
        ...prev,
        [tooltipKey]: false,
      }));
    }, 1000);
  };

  const handleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <div className={Styles.leadSidebarProfileCard} onClick={handleCollapse}>
      <div className={Styles.leadSidebarProfile}>
        {hubspotSelectMode && onHubspotToggle && (
          <label
            className={Styles.leadSidebarProfileHubspotCheckbox}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Enter" && e.stopPropagation()}
          >
            <input
              type="checkbox"
              checked={hubspotSelected}
              onChange={() => onHubspotToggle()}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Select ${name ?? "contact"} for HubSpot`}
            />
            <span
              className={mergeModuleClasses(
                Styles.leadSidebarProfileHubspotCheckboxBox,
                hubspotSelected && Styles.leadSidebarProfileHubspotCheckboxBoxChecked
              )}
            />
          </label>
        )}
        <div className={Styles.leadSidebarProfileDetails}>
          <Avatar name={name || "Unknown Person"} src={photoUrl} size="md" className={Styles.leadSidebarProfileImage} />
          <div className={Styles.leadSidebarProfileDetail}>
            <div className={Styles.leadSidebarProfileDetailRow}>
              <div className={Styles.leadSidebarProfileDetailName}>{name || "Unknown Person"}</div>
              {outreachStatus && (
                <span
                  className={[
                    Styles.leadSidebarProfileOutreachBadge,
                    getOutreachBadgeToneClassName(outreachStatus.tone, outreachStatus.icon),
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  title={outreachStatus.label}
                >
                  <OutreachStatusIcon
                    icon={outreachStatus.icon}
                    size={12}
                    strokeWidth={2.2}
                    className={Styles.leadSidebarProfileOutreachBadgeIcon}
                  />
                  <span className={Styles.leadSidebarProfileOutreachBadgeText}>{outreachStatus.shortLabel}</span>
                </span>
              )}
              {mutualsCount > 0 && (
                <span className={Styles.leadSidebarProfileDetailMutualsTag}>
                  <UsersRound className={Styles.leadSidebarProfileDetailMutualsIcon} size={14} strokeWidth={2} />
                  {mutualsCount} mutual{mutualsCount !== 1 ? "s" : ""}
                </span>
              )}
            </div>
            <div className={Styles.leadSidebarProfileDetailDesignation}>{designation}</div>
          </div>
        </div>

        <div className={Styles.leadSidebarProfileActionBtn}>
          <img
            className={Styles.leadSidebarProfileActionBtnIcon}
            src={isCollapsed ? DownArrowIcon : RightArrowIcon}
            alt="arrow-icon"
          />
        </div>
      </div>

      {isCollapsed ? (
        <div className={Styles.leadSidebarProfileContactItems}>
          {contacts?.verified_emails &&
            contacts?.verified_emails?.length > 0 &&
            contacts?.verified_emails?.map((email, index) => (
              <ContactItem
                key={`${index}-${email}`}
                copiedState={copiedState}
                handleCopy={handleCopy}
                type="email"
                value={email}
                index={index}
                onOpenDraftMessage={onOpenDraftMessage}
              />
            ))}
          {contacts?.verified_phone_numbers &&
            contacts?.verified_phone_numbers?.length > 0 &&
            contacts?.verified_phone_numbers?.map((phone, index) => (
              <ContactItem
                key={`${index}-${phone}`}
                copiedState={copiedState}
                handleCopy={handleCopy}
                type="phone"
                value={phone}
                index={index}
              />
            ))}
          {contacts?.verified_social_profiles &&
            contacts?.verified_social_profiles?.length > 0 &&
            contacts?.verified_social_profiles?.map((profile, index) => {
              if (profile.platform === "slack" && profile.url) {
                return (
                  <ContactItem
                    key={`${index}-${profile.platform}`}
                    copiedState={copiedState}
                    handleCopy={handleCopy}
                    type="slack"
                    value={profile.url ?? ""}
                    index={index}
                    sourceSlackWorkspace={sourceSlackWorkspace}
                  />
                );
              } else if (
                (profile.platform === "X" || profile.platform === "twitter") &&
                profile.username !== null &&
                profile.username !== ""
              ) {
                return (
                  <ContactItem
                    key={`${index}-${profile.platform}`}
                    copiedState={copiedState}
                    handleCopy={handleCopy}
                    type="X"
                    value={profile.username ?? ""}
                    index={index}
                  />
                );
              } else if (profile.platform === "linkedin" && profile.username !== null && profile.username !== "") {
                return (
                  <ContactItem
                    key={`${index}-${profile.platform}`}
                    copiedState={copiedState}
                    handleCopy={handleCopy}
                    type="linkedin"
                    value={profile.username}
                    index={index}
                    onOpenDraftMessage={onOpenDraftMessage}
                  />
                );
              }
            })}
        </div>
      ) : (
        <div className={Styles.leadSidebarProfileContactTags}>
          {contacts?.verified_emails &&
            contacts?.verified_emails?.length > 0 &&
            (onOpenDraftMessage ? (
              <button
                type="button"
                className={Styles.leadSidebarProfileContactTagButton}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDraftMessage("email");
                }}
              >
                <ContactTag type="email" count={contacts.verified_emails.length} value={contacts.verified_emails[0]} />
              </button>
            ) : (
              <ContactTag type="email" count={contacts.verified_emails.length} value={contacts.verified_emails[0]} />
            ))}
          {contacts?.verified_phone_numbers && contacts?.verified_phone_numbers?.length > 0 && (
            <ContactTag
              type="phone"
              count={contacts.verified_phone_numbers.length}
              value={contacts.verified_phone_numbers[0]}
            />
          )}
          {contacts?.verified_social_profiles && contacts?.verified_social_profiles?.length > 0 && (
            <>
              {contacts.verified_social_profiles
                .filter(
                  (profile) => profile.platform === "linkedin" && profile.username !== null && profile.username !== ""
                )
                .slice(0, 1)
                .map((profile, index) =>
                  onOpenDraftMessage ? (
                    <button
                      key={`linkedin-${index}`}
                      type="button"
                      className={Styles.leadSidebarProfileContactTagButton}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDraftMessage("linkedin");
                      }}
                    >
                      <ContactTag
                        type="linkedin"
                        count={
                          contacts.verified_social_profiles?.filter(
                            (p) => p.platform === "linkedin" && p.username !== null && p.username !== ""
                          ).length || 0
                        }
                        value={profile.username || ""}
                      />
                    </button>
                  ) : (
                    <ContactTag
                      key={`linkedin-${index}`}
                      type="linkedin"
                      count={
                        contacts.verified_social_profiles?.filter(
                          (p) => p.platform === "linkedin" && p.username !== null && p.username !== ""
                        ).length || 0
                      }
                      value={profile.username || ""}
                    />
                  )
                )}
              {contacts.verified_social_profiles
                .filter(
                  (profile) =>
                    (profile.platform === "X" || profile.platform === "twitter") &&
                    profile.username !== null &&
                    profile.username !== ""
                )
                .slice(0, 1)
                .map((profile, index) => (
                  <ContactTag
                    key={`x-${index}`}
                    type="X"
                    count={
                      contacts.verified_social_profiles?.filter(
                        (p) =>
                          (p.platform === "X" || p.platform === "twitter") && p.username !== null && p.username !== ""
                      ).length || 0
                    }
                    value={profile.username || ""}
                  />
                ))}
              {contacts.verified_social_profiles
                .filter((profile) => profile.platform === "slack" && profile.url !== null && profile.url !== "")
                .slice(0, 1)
                .map((profile, index) => (
                  <ContactTag
                    key={`slack-${index}`}
                    type="slack"
                    count={
                      contacts.verified_social_profiles?.filter(
                        (p) => p.platform === "slack" && p.url !== null && p.url !== ""
                      ).length || 0
                    }
                    value={profile.url || ""}
                  />
                ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default LeadSideBarProfileCard;
