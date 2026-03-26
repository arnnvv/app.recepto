import { useCallback, useMemo } from "react";
import Styles from "./index.module.scss";
import LeadSideBarProfileCard from "./ProfileCard";
import type { Lead } from "@app/types";
import { EnrichedPersona, SalesLeadCTA } from "@app/types/model/base";
import { extractLinkedInUsername, getDisplayName } from "@utils/data-utils/leads";
import { getOutreachStatusEntries } from "@utils/outreach-status";

const getFirstEmail = (contact: {
  profile?: { contact?: { verified_emails?: string[] } };
  information?: { contact?: { verified_emails?: string[] } };
  email?: string[];
}): string =>
  contact.profile?.contact?.verified_emails?.[0] ??
  contact.information?.contact?.verified_emails?.[0] ??
  (Array.isArray(contact.email) ? contact.email[0] : undefined) ??
  "";

type LeadSidebarProfileProps = {
  enrichmentType?: "ctas" | "infuse";
  enrichedContacts?: EnrichedPersona[];
  ctas?: SalesLeadCTA[];
  shortCode: string;
  leadId: string;
  sourceSlackWorkspace: string;
  mutualsCountsPerContact?: number[];
  outreachStatus?: Lead["outreach_status"];
  onOpenDraftMessage?: (method?: "email" | "linkedin") => void;
  hubspotSelectMode?: boolean;
  contactsToPush?: Array<{ profile?: unknown; information?: unknown; email?: string[] }>;
  selectedContactIndices?: ReadonlySet<number>;
  onToggleContactSelect?: (pushableIndex: number) => void;
};

const LeadSidebarProfile = ({
  enrichmentType,
  enrichedContacts,
  ctas,
  sourceSlackWorkspace,
  mutualsCountsPerContact = [],
  outreachStatus,
  onOpenDraftMessage,
  hubspotSelectMode = false,
  contactsToPush = [],
  selectedContactIndices = new Set(),
  onToggleContactSelect,
}: LeadSidebarProfileProps) => {
  const outreachStatusEntries = useMemo(() => getOutreachStatusEntries(outreachStatus ?? null), [outreachStatus]);

  const getOutreachStatusForContact = useCallback(
    (personaId: string | undefined, index: number) => {
      if (!outreachStatusEntries.length) return null;
      if (personaId) {
        const entry = outreachStatusEntries.find((e) => e.personaId === personaId);
        return entry?.status ?? null;
      }
      return outreachStatusEntries[index]?.status ?? null;
    },
    [outreachStatusEntries]
  );
  // const combinePersonImage = useMemo(() => {
  //   if (enrichedContacts && enrichmentType === "infuse" && enrichedContacts?.length > 0) {
  //     return enrichedContacts?.map((p) => {
  //       return {
  //         name: getDisplayName({
  //           first_name: p?.profile?.first_name,
  //           middle_name: p?.profile?.middle_name,
  //           last_name: p?.profile?.last_name,
  //           linkedin: p?.profile?.contact?.verified_social_profiles?.filter(
  //             (profile) => profile.platform === "linkedin"
  //           )[0]?.url,
  //           x: p?.profile?.contact?.verified_social_profiles?.filter((profile) => profile.platform === "X")[0]?.url,
  //         }),
  //         image: p?.profile?.images?.[0],
  //       };
  //     });
  //   }
  //   if (ctas && enrichmentType === "ctas" && ctas?.length > 0) {
  //     return ctas?.map((p) => {
  //       return {
  //         name: getDisplayName({
  //           first_name: p?.name,
  //           linkedin: p?.linkedin,
  //         }),
  //         image: "",
  //       };
  //     });
  //   }
  // }, [enrichedContacts, ctas]);

  const getCtaContacts = (cta: SalesLeadCTA) => {
    return {
      verified_emails: cta?.email ?? [],
      verified_phone_numbers: cta?.phone ?? [],
      verified_social_profiles: [
        {
          platform_id: null,
          platform: "linkedin",
          url: cta?.linkedin ?? null,
          username: extractLinkedInUsername(cta?.linkedin ?? ""),
        },
      ],
    };
  };

  return (
    <div className={Styles.leadSidebarProfile}>
      <div className={Styles.leadSidebarProfileBody}>
        {enrichmentType === "ctas" &&
          Array.isArray(ctas) &&
          ctas.length > 0 &&
          (() => {
            let pushableCounter = 0;
            return ctas.map((cta, index) => {
              const ctaEmail = (cta?.email?.[0] ?? "").trim().toLowerCase();
              const hasEmail = !!ctaEmail;
              const pushableIndex = hasEmail ? pushableCounter++ : -1;
              const isPushable = hubspotSelectMode && hasEmail;
              return (
                <LeadSideBarProfileCard
                  key={`${index}-${cta?.name}`}
                  name={getDisplayName({
                    first_name: cta?.name,
                    linkedin: cta?.linkedin,
                  })}
                  designation={cta?.title}
                  contacts={getCtaContacts(cta)}
                  sourceSlackWorkspace={sourceSlackWorkspace}
                  mutualsCount={mutualsCountsPerContact[index] ?? 0}
                  outreachStatus={getOutreachStatusForContact(undefined, index)}
                  onOpenDraftMessage={onOpenDraftMessage}
                  hubspotSelectMode={hubspotSelectMode && isPushable}
                  hubspotSelected={isPushable && selectedContactIndices?.has(pushableIndex)}
                  onHubspotToggle={
                    isPushable && onToggleContactSelect ? () => onToggleContactSelect(pushableIndex) : undefined
                  }
                />
              );
            });
          })()}
        {enrichmentType === "infuse" &&
          Array.isArray(enrichedContacts) &&
          enrichedContacts.length > 0 &&
          (() => {
            let pushableCounter = 0;
            return enrichedContacts.map((persona, index) => {
              const personaEmail = (persona?.profile?.contact?.verified_emails?.[0] ?? "").trim().toLowerCase();
              const hasEmail = !!personaEmail;
              const pushableIndex = hasEmail ? pushableCounter++ : -1;
              const isPushable = hubspotSelectMode && hasEmail;
              const hubspotSelected = isPushable && selectedContactIndices?.has(pushableIndex);
              return (
                <LeadSideBarProfileCard
                  key={`${index}-${persona?.id}-${persona?.profile?.first_name}`}
                  photoUrl={persona?.profile?.images?.[0]}
                  name={getDisplayName({
                    first_name: persona?.profile?.first_name,
                    middle_name: persona?.profile?.middle_name,
                    last_name: persona?.profile?.last_name,
                    linkedin: persona?.profile?.contact?.verified_social_profiles?.filter(
                      (profile) => profile.platform === "linkedin"
                    )[0]?.url,
                    x: persona?.profile?.contact?.verified_social_profiles?.filter(
                      (profile) => profile.platform === "X" || "twitter"
                    )[0]?.url,
                  })}
                  designation={persona?.profile?.current_employment?.designation ?? ""}
                  contacts={persona?.profile?.contact}
                  sourceSlackWorkspace={sourceSlackWorkspace}
                  mutualsCount={mutualsCountsPerContact[index] ?? 0}
                  outreachStatus={getOutreachStatusForContact(persona?.id, index)}
                  onOpenDraftMessage={onOpenDraftMessage}
                  hubspotSelectMode={hubspotSelectMode && isPushable}
                  hubspotSelected={hubspotSelected}
                  onHubspotToggle={
                    isPushable && onToggleContactSelect ? () => onToggleContactSelect(pushableIndex) : undefined
                  }
                />
              );
            });
          })()}
      </div>
    </div>
  );
};

export default LeadSidebarProfile;
