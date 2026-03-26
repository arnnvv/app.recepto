import Styles from "./index.module.scss";

import { EnrichedPersona, Lead, SalesLeadCTA } from "@app/types/model/base";
import { extractLinkedInUsername, getDisplayName } from "@utils/data-utils/leads";
import { getOutreachStatusPresentation } from "@utils/outreach-status";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Get outreach status from contacts API persona (used for both infuse and ctas when contacts are fetched) */
import { ChevronDown, Send, Sparkles } from "lucide-react";
import ModalWrapper from "@components/Modal";
import { showToast } from "@components/CustomToast";
import LeadSideBarProfileCard from "@features/pages/LeadSideBar/components/SidebarContent/Profile/ProfileCard";
import DraftMessage from "@features/pages/LeadSideBar/components/SidebarContent/Profile/DraftMessage";
import MutualConnectionsModal from "@features/pages/LeadSideBar/components/SidebarContent/MutualConnectionsModal";
import AvatarGroup from "@components/AvatarGroup";
import Person1Icon from "@assets/icons/lead-link/person1.svg";
import Person2Icon from "@assets/icons/lead-link/person2.svg";
import Person3Icon from "@assets/icons/lead-link/person3.svg";
import LockIcon from "@assets/icons/lead-link/lock.svg";
import HubspotIcon from "@assets/icons/new/hubspot.svg";
import UnlockButton from "@components/UnlockButton";
import { useRequestContactMutation } from "@services/api/backend/leads";
import { useFetchHubSpotStatusQuery, usePushContactToHubSpotMutation } from "@services/api/backend/crm";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { selectMutualConnectionsTotalCount } from "@store/slices/mutual-connections";
import { getLeadDecisionMakerLinkedInUsernames } from "@utils/data-utils/mutual-connections";
import { isBetaCompany } from "@utils/constants";
import { mergeModuleClasses } from "@utils/classes/className";

const HUBSPOT_DROPDOWN_ITEM_STYLE: React.CSSProperties = {
  display: "block",
  width: "100%",
  flexShrink: 0,
  padding: "0.5rem 0.75rem",
  border: "none",
  borderRadius: "0.375rem",
  background: "transparent",
  textAlign: "left",
  cursor: "pointer",
  color: "#374151",
  fontSize: "0.875rem",
  lineHeight: 1.4,
  fontFamily: "inherit",
};

type CompanyInfoForMutuals = {
  name?: string | null;
  campanyPhotoUrl?: string | null;
  industry_tag?: string | null;
};

type LeadLinkProfileProps = {
  enrichmentType?: "ctas" | "infuse";
  enrichedContacts?: EnrichedPersona[];
  ctas?: SalesLeadCTA[];
  shortCode: string;
  leadId: string;
  credits: number;
  isContacted: boolean;
  sourceSlackWorkspace?: string;
  lead?: Lead | null;
  enrichedDetails?: { persona?: EnrichedPersona[] } | null;
  companyInfo?: CompanyInfoForMutuals | null;
};

const LeadLinkProfile = ({
  enrichmentType,
  enrichedContacts,
  ctas,
  shortCode,
  leadId,
  credits,
  isContacted,
  sourceSlackWorkspace,
  lead,
  enrichedDetails,
  companyInfo,
}: LeadLinkProfileProps) => {
  const [isDraftMessageOpen, setIsDraftMessageOpen] = useState(false);
  const [draftMessageInitialMethod, setDraftMessageInitialMethod] = useState<"email" | "linkedin" | null>(null);
  const [isMutualConnectionsOpen, setIsMutualConnectionsOpen] = useState(false);
  const [hubspotDropdownOpen, setHubspotDropdownOpen] = useState(false);
  const [hubspotSelectMode, setHubspotSelectMode] = useState(false);
  const [selectedContactIndices, setSelectedContactIndices] = useState<Set<number>>(new Set());
  const [hubspotDropdownPlacement, setHubspotDropdownPlacement] = useState<{
    top: number;
    right: number;
    minWidth: number;
  } | null>(null);
  const hubspotTriggerRef = useRef<HTMLButtonElement>(null);
  const hubspotDropdownRef = useRef<HTMLDivElement>(null);
  const [sendRequestContact] = useRequestContactMutation();
  const { data: hubSpotStatus } = useFetchHubSpotStatusQuery();
  const [pushContactToHubSpot, { isLoading: isPushLoading }] = usePushContactToHubSpotMutation();
  const isHubSpotConnected = hubSpotStatus?.status === "active";

  const activeCompany = useAppSelector(selectActiveCompany);
  const isBetaCompanyFlag = isBetaCompany(activeCompany);

  const mutualUsernames = useMemo(
    () => getLeadDecisionMakerLinkedInUsernames(lead ?? undefined, enrichedDetails ?? undefined, undefined),
    [lead, enrichedDetails]
  );

  const mutualsCount = useAppSelector((state) => selectMutualConnectionsTotalCount(state, leadId || undefined));

  const decisionMakerContacts = useMemo(() => {
    if (enrichmentType === "infuse" && enrichedContacts) {
      return mutualUsernames.map((username, i) => ({
        username,
        name: enrichedContacts[i]?.profile?.first_name ?? null,
        image: enrichedContacts[i]?.profile?.images?.[0] ?? null,
        designation: enrichedContacts[i]?.profile?.current_employment?.designation ?? null,
      }));
    }
    if (enrichmentType === "ctas" && ctas) {
      return mutualUsernames.map((username, i) => ({
        username,
        name: ctas[i]?.name ?? null,
        image: null,
        designation: ctas[i]?.title ?? null,
      }));
    }
    return [];
  }, [mutualUsernames, enrichmentType, enrichedContacts, ctas]);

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

  const getContactsToPushToHubSpot = useMemo(() => {
    if (enrichmentType === "infuse" && enrichedContacts) {
      return enrichedContacts.filter((c) => {
        const emails = c?.profile?.contact?.verified_emails ?? [];
        return emails.length > 0;
      });
    }
    if (enrichmentType === "ctas" && ctas) {
      return ctas.filter((c) => {
        const emails = c?.email ?? [];
        return emails.length > 0;
      });
    }
    return [];
  }, [enrichmentType, enrichedContacts, ctas]);

  const getPublicSourceLink = useCallback((): string => {
    const source = lead?.content?.source;
    if (!source) return "";
    if (source.source === "social_media" && "social_media_source" in source && source.social_media_source?.url) {
      return source.social_media_source.url;
    }
    if (source.source === "web" && "url" in source && typeof source.url === "string") {
      const url = source.url.toLowerCase();
      if (url.includes("coresignal") || url.includes("theirstack")) return "";
      return source.url;
    }
    return "";
  }, [lead?.content?.source]);

  const pushContacts = useCallback(
    async (contacts: Array<EnrichedPersona | SalesLeadCTA>) => {
      const leadLink = `${window.location.origin}/dashboard/lead/${shortCode}`;
      const sourceLink = getPublicSourceLink();
      const play = lead?.intent_category ?? undefined;
      const companyName =
        companyInfo?.name ?? enrichedDetails?.persona?.[0]?.profile?.current_employment?.organization?.name;

      for (const contact of contacts) {
        const isCta = enrichmentType === "ctas";
        const profile = isCta ? null : (contact as EnrichedPersona).profile;
        const cta = isCta ? (contact as SalesLeadCTA) : null;

        const emails = profile?.contact?.verified_emails ?? cta?.email ?? [];
        const email = emails[0];
        if (!email) continue;

        const linkedinProfile = profile?.contact?.verified_social_profiles?.find(
          (p: { platform?: string }) => p.platform?.toLowerCase() === "linkedin"
        );
        const linkedinUrl = linkedinProfile?.url
          ? linkedinProfile.url.startsWith("http")
            ? linkedinProfile.url
            : `https://www.linkedin.com/in/${linkedinProfile.username ?? linkedinProfile.url}`
          : cta?.linkedin
            ? cta.linkedin.startsWith("http")
              ? cta.linkedin
              : `https://www.linkedin.com/in/${extractLinkedInUsername(cta.linkedin)}`
            : undefined;

        const nameParts = profile?.first_name
          ? [profile.first_name, profile.last_name ?? ""]
          : (cta?.name ?? "").split(" ");
        const firstName = nameParts[0] ?? "";
        const lastName = nameParts.slice(1).join(" ") ?? "";

        await pushContactToHubSpot({
          first_name: firstName,
          last_name: lastName,
          email,
          phone: profile?.contact?.verified_phone_numbers?.[0] ?? cta?.phone?.[0],
          company: companyName ?? undefined,
          position:
            profile?.current_employment?.designation ?? profile?.current_employment?.organization?.name ?? cta?.title,
          linkedin_url: linkedinUrl,
          play,
          lead_link: leadLink,
          source_link: sourceLink || undefined,
        }).unwrap();
      }
    },
    [
      shortCode,
      getPublicSourceLink,
      lead?.intent_category,
      companyInfo?.name,
      enrichedDetails?.persona,
      enrichmentType,
      pushContactToHubSpot,
    ]
  );

  const handlePushToHubSpot = useCallback(async () => {
    const contacts = getContactsToPushToHubSpot;
    if (contacts.length === 0) {
      showToast.error("No contacts with email to push to HubSpot.", "Push to HubSpot");
      return;
    }
    try {
      await pushContacts(contacts);
      showToast.success(
        `Pushed ${contacts.length} contact${contacts.length !== 1 ? "s" : ""} to HubSpot.`,
        "Push to HubSpot"
      );
    } catch {
      showToast.error("Failed to push contacts to HubSpot. Please try again.", "Push to HubSpot Failed");
    }
  }, [getContactsToPushToHubSpot, pushContacts]);

  const handleToggleContactSelect = useCallback((pushableIndex: number) => {
    setSelectedContactIndices((prev) => {
      const next = new Set(prev);
      if (next.has(pushableIndex)) {
        next.delete(pushableIndex);
      } else {
        next.add(pushableIndex);
      }
      return next;
    });
  }, []);

  const handlePushSelectedToHubSpot = useCallback(async () => {
    const contacts = getContactsToPushToHubSpot;
    const toPush = Array.from(selectedContactIndices)
      .sort((a, b) => a - b)
      .map((i) => contacts[i])
      .filter(Boolean);
    if (toPush.length === 0) {
      showToast.error("Select at least one contact to push.", "Push to HubSpot");
      return;
    }
    try {
      await pushContacts(toPush);
      showToast.success(
        `Pushed ${toPush.length} contact${toPush.length !== 1 ? "s" : ""} to HubSpot.`,
        "Push to HubSpot"
      );
      setHubspotSelectMode(false);
      setSelectedContactIndices(new Set());
    } catch {
      showToast.error("Failed to push contacts to HubSpot. Please try again.", "Push to HubSpot Failed");
    }
  }, [getContactsToPushToHubSpot, selectedContactIndices, pushContacts]);

  useLayoutEffect(() => {
    if (!hubspotDropdownOpen || !hubspotTriggerRef.current) {
      setHubspotDropdownPlacement(null);
      return;
    }
    const updatePlacement = () => {
      const trigger = hubspotTriggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      setHubspotDropdownPlacement({
        top: rect.bottom + 4,
        right: window.innerWidth - rect.right,
        minWidth: 256,
      });
    };
    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);
    return () => {
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [hubspotDropdownOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inTrigger = hubspotTriggerRef.current?.contains(target);
      const inDropdown = hubspotDropdownRef.current?.contains(target);
      if (!inTrigger && !inDropdown) {
        setHubspotDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDraftMessageOpen = (method?: "email" | "linkedin") => {
    if (enrichedContacts && enrichedContacts.length > 0) {
      setDraftMessageInitialMethod(method ?? null);
      setIsDraftMessageOpen(true);
    } else {
      showToast.error("You can't generate a opening note for it.");
    }
  };

  const handleDraftMessageClose = () => {
    setIsDraftMessageOpen(false);
    setDraftMessageInitialMethod(null);
  };

  return (
    <div className={Styles.leadLinkProfile}>
      <div className={Styles.leadLinkProfileHeader}>
        <div className={Styles.leadLinkProfileHeaderKeyContacts}>
          <span className={Styles.leadLinkProfileHeaderKeyContactsText}> Key Contacts</span>
          <span className={Styles.leadLinkProfileHeaderKeyContactsDescription}>
            Lead contacts and their available communication channels
          </span>
        </div>
        {isContacted ? (
          <div className={Styles.leadLinkProfileHeaderActions}>
            <button type="button" className={Styles.leadLinkProfileHeaderBtn} onClick={() => handleDraftMessageOpen()}>
              <Send size={16} strokeWidth={2.2} className={Styles.leadLinkProfileHeaderBtnIcon} />
              <span className={Styles.leadLinkProfileHeaderBtnText}>Draft AI Message</span>
            </button>
            {isHubSpotConnected && getContactsToPushToHubSpot.length > 0 && (
              <div className={Styles.leadLinkProfilePushHubspotWrap}>
                {hubspotSelectMode ? (
                  <div className={Styles.leadLinkProfilePushHubspotSelectActions}>
                    <button
                      type="button"
                      className={Styles.leadLinkProfileHeaderBtn}
                      onClick={handlePushSelectedToHubSpot}
                      disabled={isPushLoading || selectedContactIndices.size === 0}
                      aria-label="Push selected to HubSpot"
                    >
                      <img
                        className={Styles.leadLinkProfilePushHubspotIcon}
                        src={HubspotIcon}
                        alt="HubSpot"
                        width={16}
                        height={16}
                      />
                      <span className={Styles.leadLinkProfileHeaderBtnText}>
                        {isPushLoading ? "Pushing..." : `Push selected (${selectedContactIndices.size})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={mergeModuleClasses(
                        Styles.leadLinkProfileHeaderBtn,
                        Styles.leadLinkProfilePushHubspotCancel
                      )}
                      onClick={() => {
                        setHubspotSelectMode(false);
                        setSelectedContactIndices(new Set());
                      }}
                      aria-label="Cancel selection"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      ref={hubspotTriggerRef}
                      type="button"
                      className={Styles.leadLinkProfileHeaderBtn}
                      onClick={() => setHubspotDropdownOpen((o) => !o)}
                      disabled={isPushLoading}
                      aria-label="Push to HubSpot"
                      aria-expanded={hubspotDropdownOpen}
                      aria-haspopup="menu"
                    >
                      <img
                        className={Styles.leadLinkProfilePushHubspotIcon}
                        src={HubspotIcon}
                        alt="HubSpot"
                        width={16}
                        height={16}
                      />
                      <span className={Styles.leadLinkProfileHeaderBtnText}>Push to HubSpot</span>
                      <ChevronDown className={Styles.leadLinkProfilePushHubspotChevron} size={14} strokeWidth={2.5} />
                    </button>
                    {hubspotDropdownOpen &&
                      hubspotDropdownPlacement &&
                      createPortal(
                        <div
                          ref={hubspotDropdownRef}
                          className={Styles.leadLinkProfilePushHubspotDropdown}
                          role="menu"
                          style={{
                            position: "fixed",
                            top: hubspotDropdownPlacement.top,
                            right: hubspotDropdownPlacement.right,
                            minWidth: hubspotDropdownPlacement.minWidth,
                            display: "flex",
                            flexDirection: "column",
                            gap: "4px",
                            padding: "0.25rem",
                            background: "#fff",
                            border: "1px solid #e5e7eb",
                            borderRadius: "0.5rem",
                            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
                            zIndex: 1000,
                          }}
                        >
                          <button
                            type="button"
                            className={Styles.leadLinkProfilePushHubspotDropdownItemBtn}
                            onClick={() => {
                              setHubspotDropdownOpen(false);
                              handlePushToHubSpot();
                            }}
                            role="menuitem"
                            style={HUBSPOT_DROPDOWN_ITEM_STYLE}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = "#f9fafb";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = "transparent";
                            }}
                          >
                            Push all to HubSpot
                          </button>
                          <button
                            type="button"
                            className={Styles.leadLinkProfilePushHubspotDropdownItemBtn}
                            onClick={() => {
                              setHubspotDropdownOpen(false);
                              setHubspotSelectMode(true);
                            }}
                            role="menuitem"
                            style={HUBSPOT_DROPDOWN_ITEM_STYLE}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = "#f9fafb";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = "transparent";
                            }}
                          >
                            Select contacts to push
                          </button>
                        </div>,
                        document.body
                      )}
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className={Styles.leadLinkProfileHeaderKey}>
            <AvatarGroup
              avatars={[
                {
                  name: "Sarah Doe",
                  image: Person1Icon,
                },
                {
                  name: "Jane Doe",
                  image: Person2Icon,
                },
                {
                  name: "Kohn Doe",
                  image: Person3Icon,
                },
              ]}
              size="small"
            />
            <span className={Styles.leadLinkProfileHeaderKeyText}>Upto 3 key Contacts</span>
          </div>
        )}
      </div>
      {isBetaCompanyFlag && (
        <div className={Styles.leadLinkProfileMutualsBanner}>
          <div className={Styles.leadLinkProfileMutualsBannerGradient} />
          <Sparkles className={Styles.leadLinkProfileMutualsBannerIcon} size={20} strokeWidth={2} />
          <span className={Styles.leadLinkProfileMutualsBannerText}>
            {mutualsCount > 0 && mutualUsernames.length > 0 ? (
              <>
                Found <strong className={Styles.leadLinkProfileMutualsBannerCount}>{mutualsCount}</strong> mutual
                connection{mutualsCount !== 1 ? "s" : ""} from your team&apos;s network
              </>
            ) : (
              <>Discover mutual connections from your team&apos;s network</>
            )}
          </span>
          <button
            type="button"
            className={Styles.leadLinkProfileMutualsBannerView}
            onClick={() => setIsMutualConnectionsOpen(true)}
          >
            {mutualsCount > 0 && mutualUsernames.length > 0 ? "View" : "Find mutuals"}
          </button>
        </div>
      )}
      {isContacted && (
        <div className={Styles.leadLinkProfileBody}>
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
                const hubspotSelected = isPushable && selectedContactIndices.has(pushableIndex);
                return (
                  <LeadSideBarProfileCard
                    key={`${index}-${cta?.name}`}
                    name={getDisplayName({
                      first_name: cta?.name,
                      linkedin: cta?.linkedin,
                    })}
                    designation={cta?.title}
                    contacts={getCtaContacts(cta)}
                    sourceSlackWorkspace={sourceSlackWorkspace ?? ""}
                    outreachStatus={getOutreachStatusPresentation(enrichedDetails?.persona?.[index]?.outreach_status)}
                    onOpenDraftMessage={handleDraftMessageOpen}
                    hubspotSelectMode={isPushable}
                    hubspotSelected={hubspotSelected}
                    onHubspotToggle={isPushable ? () => handleToggleContactSelect(pushableIndex) : undefined}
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
                const hubspotSelected = isPushable && selectedContactIndices.has(pushableIndex);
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
                        (profile) => profile.platform === "X"
                      )[0]?.url,
                    })}
                    designation={persona?.profile?.current_employment?.designation ?? ""}
                    contacts={persona?.profile?.contact}
                    sourceSlackWorkspace={sourceSlackWorkspace ?? ""}
                    outreachStatus={getOutreachStatusPresentation(persona.outreach_status)}
                    onOpenDraftMessage={handleDraftMessageOpen}
                    hubspotSelectMode={isPushable}
                    hubspotSelected={hubspotSelected}
                    onHubspotToggle={isPushable ? () => handleToggleContactSelect(pushableIndex) : undefined}
                  />
                );
              });
            })()}
        </div>
      )}

      {!isContacted && (
        <div className={Styles.leadLinkProfileFooter}>
          <div className={Styles.leadLinkProfileFooterContent}>
            <div className={Styles.leadLinkProfileFooterLeft}>
              <img className={Styles.leadLinkProfileFooterIcon} src={LockIcon} alt="lock-icon" />
              <div className={Styles.leadLinkProfileFooterText}>
                <span className={Styles.leadLinkProfileFooterTitle}>Add to Campaign to Get Key Contacts</span>
                <span className={Styles.leadLinkProfileFooterSubtitle}>
                  Find prospects and enrich their contact details
                </span>
              </div>
            </div>
            <div className={Styles.leadLinkProfileFooterButton}>
              <UnlockButton
                leadId={leadId}
                credits={credits}
                source="lead_page"
                sendRequestContact={sendRequestContact}
              />
            </div>
          </div>
        </div>
      )}

      {isDraftMessageOpen && enrichedContacts && enrichedContacts.length > 0 && (
        <ModalWrapper title="" showCloseX={false} className={Styles.draftMessageModalWrapper}>
          <DraftMessage
            enrichedContacts={enrichedContacts}
            shortCode={shortCode}
            leadId={leadId}
            onClose={handleDraftMessageClose}
            initialMethod={draftMessageInitialMethod ?? undefined}
          />
        </ModalWrapper>
      )}

      {isMutualConnectionsOpen && leadId && (
        <ModalWrapper
          title=""
          showCloseX={false}
          onClose={() => setIsMutualConnectionsOpen(false)}
          className={Styles.mutualConnectionsModalWrapper}
        >
          <MutualConnectionsModal
            onClose={() => setIsMutualConnectionsOpen(false)}
            leadId={leadId}
            linkedinUsernames={mutualUsernames}
            decisionMakerContacts={decisionMakerContacts}
            companyName={companyInfo?.name ?? null}
            companyLogo={companyInfo?.campanyPhotoUrl ?? null}
            companyIndustry={companyInfo?.industry_tag ?? null}
          />
        </ModalWrapper>
      )}
    </div>
  );
};

export default LeadLinkProfile;
