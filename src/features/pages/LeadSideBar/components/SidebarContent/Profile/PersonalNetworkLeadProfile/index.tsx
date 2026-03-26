import Styles from "./index.module.scss";
import LeadSideBarProfileCard from "../ProfileCard";
import Avatar from "@app/components/Avatar";
import { Lead, SalesLeadCTA } from "@app/types/model/base";
import { extractLinkedInUsername, getDisplayName } from "@utils/data-utils/leads";
import { getOutreachStatusEntries } from "@utils/outreach-status";
import SlackIcon from "@assets/icons/new/slack.svg";
import WhatsappIcon from "@assets/icons/new/whatsapp.svg";
import { Platform } from "@utils/constants/enums";

type PersonalNetworkLeadProfileProps = {
  lead: Lead;
  outreachStatus?: Lead["outreach_status"] | null;
};

const getCtaContacts = (cta: SalesLeadCTA, lead: Lead) => {
  const socialProfiles: Array<{
    platform_id: null;
    platform: "linkedin" | "slack";
    url: string | null;
    username: string | null;
  }> = [
    {
      platform_id: null,
      platform: "linkedin",
      url: cta?.linkedin ?? null,
      username: extractLinkedInUsername(cta?.linkedin ?? ""),
    },
  ];

  if (lead.source === Platform.SLACK && lead.content?.source && "workspace_team_id" in lead.content.source) {
    const slackSource = lead.content.source as { workspace_team_id: string; id?: string };
    const channelId = slackSource.id;
    const slackUrl =
      channelId && slackSource.workspace_team_id
        ? `https://app.slack.com/client/${slackSource.workspace_team_id}/${channelId}`
        : slackSource.workspace_team_id
          ? `https://app.slack.com/client/${slackSource.workspace_team_id}`
          : null;
    if (slackUrl) {
      socialProfiles.push({
        platform_id: null,
        platform: "slack",
        url: slackUrl,
        username: null,
      });
    }
  }

  return {
    verified_emails: (cta?.email ?? []).filter((e): e is string => Boolean(e)),
    verified_phone_numbers: (cta?.phone ?? []).filter((p): p is string => Boolean(p)),
    verified_social_profiles: socialProfiles,
  };
};

const getGroupDisplay = (lead: Lead): string | null => {
  const source = lead.content?.source;
  if (!source) return null;
  if (source.source === Platform.SLACK) {
    const parts = [source.workspace_name, source.channel_name].filter(Boolean);
    return parts.length > 0 ? parts.join(" · ") : null;
  }
  if (source.source === Platform.WHATSAPP && source.name) {
    return source.name;
  }
  return null;
};

const getSourceSlackWorkspace = (lead: Lead): string => {
  const source = lead.content?.source;
  if (source && "workspace_name" in source) {
    return source.workspace_name ?? "";
  }
  return "";
};

const PersonalNetworkLeadProfile = ({ lead, outreachStatus }: PersonalNetworkLeadProfileProps) => {
  const groupDisplay = getGroupDisplay(lead);
  const networkOwner = lead.users?.[0];
  const peopleCtas = (lead.ctas ?? []).filter((c) => c.type === "people");
  const author = lead.content?.author;
  const effectiveOutreachStatus = outreachStatus ?? lead.outreach_status ?? null;
  const outreachStatusEntries = getOutreachStatusEntries(effectiveOutreachStatus);

  const hasInfoSection = groupDisplay || networkOwner;

  return (
    <div className={Styles.personalNetworkLeadProfile}>
      <div className={Styles.personalNetworkLeadProfileBody}>
        {hasInfoSection && (
          <div className={Styles.personalNetworkLeadProfileSection}>
            <span className={Styles.personalNetworkLeadProfileSectionTitle}>From</span>
            <div className={Styles.personalNetworkLeadProfileInfoRow}>
              {groupDisplay && (
                <div className={Styles.personalNetworkLeadProfileInfoItem}>
                  <img
                    className={Styles.personalNetworkLeadProfileGroupIcon}
                    src={lead.source === Platform.SLACK ? SlackIcon : WhatsappIcon}
                    alt={lead.source === Platform.SLACK ? "Slack" : "WhatsApp"}
                  />
                  <span className={Styles.personalNetworkLeadProfileGroupText}>{groupDisplay}</span>
                </div>
              )}
              {networkOwner && (
                <div className={Styles.personalNetworkLeadProfileInfoItem}>
                  {networkOwner.photo_url ? (
                    <img
                      className={Styles.personalNetworkLeadProfileNetworkOwnerImage}
                      src={networkOwner.photo_url}
                      alt={networkOwner.name}
                    />
                  ) : (
                    <Avatar name={networkOwner.name} size="sm" />
                  )}
                  <span className={Styles.personalNetworkLeadProfileNetworkOwnerLabel}>
                    <span className={Styles.personalNetworkLeadProfileNetworkOwnerLabelAccent}>
                      {networkOwner.name}
                    </span>
                    &apos;s network
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className={Styles.personalNetworkLeadProfileSection}>
          <span className={Styles.personalNetworkLeadProfileSectionTitle}>Contacts</span>
          <div className={Styles.personalNetworkLeadProfileContacts}>
            {peopleCtas.length > 0 ? (
              peopleCtas.map((cta, index) => {
                const photoUrl =
                  author?.name && cta?.name && author.name.trim() === cta.name.trim() ? author.photo_url : undefined;
                return (
                  <LeadSideBarProfileCard
                    key={`${index}-${cta?.name}`}
                    name={getDisplayName({
                      first_name: cta?.name ?? undefined,
                      linkedin: cta?.linkedin ?? undefined,
                    })}
                    designation={cta?.title}
                    contacts={getCtaContacts(cta, lead)}
                    sourceSlackWorkspace={getSourceSlackWorkspace(lead)}
                    photoUrl={photoUrl}
                    outreachStatus={outreachStatusEntries[index]?.status ?? null}
                  />
                );
              })
            ) : (
              <span className={Styles.personalNetworkLeadProfileGroupText}>No contacts available</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonalNetworkLeadProfile;
