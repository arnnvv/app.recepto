import React, { useEffect, useLayoutEffect, useRef, useMemo, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Sparkles, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import CrmBanner from "@components/EnrichementStatusBanner";
import ProfileSkeleton from "../../../Dashboard/Components/ProfileSkeleton";
import { useAppSelector, useAppDispatch } from "@store";
import { closeLeadSidebar, setActiveLead } from "@store/slices/lead-sidebar";
import { selectActiveCompany } from "@store/slices/superadmin";
import {
  selectMutualConnectionsTotalCount,
  selectMutualConnectionsCountByUsernameMap,
} from "@store/slices/mutual-connections";
import { useLeadLinkQuery } from "@services/api/backend/leads";
import infuseApi, { useFetchInfusedContactsQuery } from "@services/api/backend/infuse";
import { useFetchHubSpotStatusQuery, usePushContactToHubSpotMutation } from "@services/api/backend/crm";
import { MINUTE } from "@utils/constants/time";
import { isBetaCompany } from "@utils/constants";
import { getHoursElapsed } from "@utils/date";

import { extractLinkedInUsername, mapOrganizationToCardProps } from "@utils/data-utils/leads";
import { getLeadDecisionMakerLinkedInUsernames } from "@utils/data-utils/mutual-connections";
import { AddDetailsData, ManualEnrichedOrganization, ManualEnrichedPersona, SalesLeadCTA } from "@app/types/model";
import Styles from "./index.module.scss";
import { deepClone } from "@utils/data-utils/copy";
import { EmptyCompanyDetails, EmptyPersonDetails } from "@utils/constants/data";
import { generateRandomAlphanumeric } from "@utils/data-utils/random";
import { checkEnrichmentTimedOut } from "@utils/data-utils/enrichmentTime";
import LeadOverviewCard from "./LeadOverviewCard";
import Summary from "./Summary";
import LeadSidebarProfile from "./Profile";
import PersonalNetworkLeadProfile from "./Profile/PersonalNetworkLeadProfile";
import LeadSkeleton from "../LeadSkeleton";
import DraftIcon from "@assets/icons/leadsidebar/draft-icon.svg";
import HubspotIcon from "@assets/icons/new/hubspot.svg";
import AvatarGroup from "@components/AvatarGroup";
import ActivityLog from "./ActivityLog";
import ActivityDetailsTimeline from "./ActivityDetailsTimeline";
import DraftMessage from "./Profile/DraftMessage";
import MutualConnectionsModal from "./MutualConnectionsModal";
import SequenceStepsGrid from "./SequenceStepsGrid";
import SenderAccounts from "./SenderAccounts";
import ModalWrapper from "@components/Modal";
import { showToast } from "@components/CustomToast";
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

export type SidebarContentProps = {
  setAddDetailsData: (data: AddDetailsData) => void;
  addDetailsData: AddDetailsData;
  addDetailsMode: "base" | "add" | "preview";
  isDraftMessageOpen: boolean;
  onDraftMessageOpenChange: (open: boolean) => void;
};

type DetailTabId = "leadDetails" | "activityDetails" | "activityLog" | "sequenceDetails" | "senderAccounts";

const DETAIL_TABS: { id: DetailTabId; label: string }[] = [
  { id: "leadDetails", label: "Lead Details" },
  { id: "activityDetails", label: "Outreach Timeline" },
  { id: "activityLog", label: "Activity Logs" },
  { id: "sequenceDetails", label: "Sequence Details" },
  { id: "senderAccounts", label: "Sender Accounts" },
];

const VISIBLE_TAB_COUNT = 4;
const MAX_DETAIL_TAB_OFFSET = DETAIL_TABS.length - VISIBLE_TAB_COUNT;

const SidebarContent: React.FC<SidebarContentProps> = ({
  setAddDetailsData,
  addDetailsData,
  addDetailsMode,
  isDraftMessageOpen,
  onDraftMessageOpenChange,
}) => {
  const dispatch = useAppDispatch();
  const isLeadSideBarOpen = useAppSelector((state) => state.leadSidebar.isOpen);
  const activeLeadId = useAppSelector((state) => state.leadSidebar.leadId);
  const activeLeadShortCode = useAppSelector((state) => state.leadSidebar.leadShortCode);
  const storeOutreachStatus = useAppSelector((state) => state.leadSidebar.outreachStatus);
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTabId>("leadDetails");
  const [detailTabOffset, setDetailTabOffset] = useState(0);
  const [slideDirection, setSlideDirection] = useState<"left" | "right">("right");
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
  const leadSideBarRef = useRef<HTMLDivElement>(null);
  const hubspotTriggerRef = useRef<HTMLButtonElement>(null);
  const hubspotDropdownRef = useRef<HTMLDivElement>(null);

  const activeCompany = useAppSelector(selectActiveCompany);
  const isBetaCompanyFlag = isBetaCompany(activeCompany);

  useEffect(() => {
    setActiveDetailTab("leadDetails");
    setDetailTabOffset(0);
  }, [activeLeadId, activeLeadShortCode, isLeadSideBarOpen]);

  useEffect(() => {
    setHubspotSelectMode(false);
    setSelectedContactIndices(new Set());
  }, [activeLeadId, activeLeadShortCode]);

  const visibleDetailTabs = useMemo(
    () => DETAIL_TABS.slice(detailTabOffset, detailTabOffset + VISIBLE_TAB_COUNT),
    [detailTabOffset]
  );

  const detailTabIndex = useMemo(() => DETAIL_TABS.findIndex((t) => t.id === activeDetailTab), [activeDetailTab]);

  const setActiveDetailTabWithDirection = useCallback(
    (newTabId: DetailTabId) => {
      const newIndex = DETAIL_TABS.findIndex((t) => t.id === newTabId);
      setSlideDirection(newIndex > detailTabIndex ? "right" : "left");
      setActiveDetailTab(newTabId);
    },
    [detailTabIndex]
  );

  const handleDetailTabsMoveRight = useCallback(() => {
    if (detailTabOffset >= MAX_DETAIL_TAB_OFFSET) return;
    const nextOffset = detailTabOffset + 1;
    setDetailTabOffset(nextOffset);
    setSlideDirection("right");
    setActiveDetailTab("senderAccounts");
  }, [detailTabOffset]);

  const handleDetailTabsMoveLeft = useCallback(() => {
    if (detailTabOffset <= 0) return;
    const prevOffset = detailTabOffset - 1;
    setDetailTabOffset(prevOffset);
    setSlideDirection("left");
    setActiveDetailTab(DETAIL_TABS[prevOffset].id);
  }, [detailTabOffset]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (leadSideBarRef.current && !leadSideBarRef.current.contains(event.target as Node)) {
        if (isLeadSideBarOpen) {
          dispatch(closeLeadSidebar());
        }
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const {
    data: leadDetails,
    isSuccess: isActiveLeadSuccess,
    isFetching: isActiveLeadLoading,
  } = useLeadLinkQuery(
    {
      short_code: activeLeadShortCode ?? "",
    },
    {
      skip: !isLeadSideBarOpen || !activeLeadShortCode,
    }
  );

  const {
    data: EnrichedDetailsResponse,
    isFetching: isInfusedContactsLoading,
    isSuccess: isInfusedContactsSuccess,
  } = useFetchInfusedContactsQuery(
    { leadId: activeLeadId ?? "" },
    {
      skip:
        !isLeadSideBarOpen ||
        !activeLeadId ||
        !isActiveLeadSuccess ||
        isActiveLeadLoading ||
        !leadDetails?.is_contacted ||
        leadDetails?.enrichment_type !== "infuse",
    }
  );

  const EnrichedDetails = EnrichedDetailsResponse?.data;

  const mutualUsernames = useMemo(
    () =>
      getLeadDecisionMakerLinkedInUsernames(
        leadDetails,
        EnrichedDetails as Parameters<typeof getLeadDecisionMakerLinkedInUsernames>[1],
        addDetailsData?.persona as Parameters<typeof getLeadDecisionMakerLinkedInUsernames>[2]
      ),
    [leadDetails, EnrichedDetails, addDetailsData?.persona]
  );
  const mutualsCount = useAppSelector((state) => selectMutualConnectionsTotalCount(state, activeLeadId ?? undefined));
  const mutualsCountByUsername = useAppSelector((state) =>
    selectMutualConnectionsCountByUsernameMap(state, activeLeadId ?? undefined)
  );
  const mutualsCountsPerContact = useMemo(
    () => mutualUsernames.map((username) => mutualsCountByUsername[username] ?? 0),
    [mutualUsernames, mutualsCountByUsername]
  );

  useEffect(() => {
    if (leadDetails) {
      dispatch(
        setActiveLead({
          leadId: leadDetails.id,
          feedback: leadDetails.feedback ?? null,
          leadShortCode: leadDetails.short_code,
          outreachStatus: leadDetails.outreach_status ?? storeOutreachStatus ?? null,
        })
      );
    }
    if (leadDetails && addDetailsMode === "base") {
      let personaList: ManualEnrichedPersona[] = [];
      let organizationList: ManualEnrichedOrganization[] = [];
      if (leadDetails?.enrichment_type === "infuse" && EnrichedDetails) {
        personaList = EnrichedDetails?.persona?.map((persona) => ({
          information: {
            ...deepClone(persona.profile),
            source: {
              type: "enrichment",
              platform: "recepto-webApp",
              method: "manual",
              used: [],
              enrichment_id: generateRandomAlphanumeric(20),
            },
          },
          deleted: persona.deleted,
          recommended: persona.recommended,
          verified: persona.verified,
          id: persona.id,
        }));

        organizationList =
          EnrichedDetails.organization.length !== 0
            ? EnrichedDetails?.organization?.map((organization) => ({
                information: {
                  ...deepClone(organization.profile),
                  source: {
                    type: "enrichment",
                    platform: "recepto-webApp",
                    method: "manual",
                    used: [],
                    enrichment_id: generateRandomAlphanumeric(20),
                  },
                },
                deleted: organization.deleted,
                recommended: organization.recommended,
                verified: organization.verified,
                id: organization.id,
              }))
            : [
                {
                  information: {
                    ...deepClone(EmptyCompanyDetails),
                    ...(EnrichedDetails.persona[0]?.profile.current_employment?.organization
                      ? deepClone(EnrichedDetails.persona[0].profile.current_employment.organization)
                      : {}),
                    source: {
                      type: "enrichment",
                      platform: "recepto-webApp",
                      method: "manual",
                      used: [],
                      enrichment_id: generateRandomAlphanumeric(20),
                    },
                  },
                  deleted: false,
                  recommended: false,
                  verified: false,
                  id: EnrichedDetails.persona[0]?.profile.current_employment?.organization?.id,
                },
              ];
      } else if (leadDetails?.enrichment_type === "ctas") {
        personaList = (leadDetails?.ctas ?? [])
          ?.filter((cta) => cta.type === "people")
          .map((cta) => {
            const personaInfo = deepClone(EmptyPersonDetails);
            personaInfo.first_name = cta?.name ?? null;
            if (personaInfo.contact) {
              personaInfo.contact.verified_emails = cta?.email ?? [];
              personaInfo.contact.verified_phone_numbers = cta?.phone ?? [];
              personaInfo.contact.verified_social_profiles = [
                {
                  platform: "linkedin",
                  url: cta?.linkedin ?? "",
                  username: cta?.linkedin ?? "",
                },
              ];
            } else {
              personaInfo.contact = {
                verified_emails: cta?.email ?? [],
                verified_phone_numbers: cta?.phone ?? [],
              };
            }
            const linkedinUserName = cta?.linkedin ?? "";
            if (cta?.linkedin !== null && linkedinUserName !== null) {
              if (personaInfo.contact) {
                personaInfo.contact.verified_social_profiles = [
                  {
                    platform: "linkedin",
                    url: cta?.linkedin ?? null,
                    username: linkedinUserName,
                  },
                ];
              } else {
                personaInfo.contact = {
                  verified_social_profiles: [
                    {
                      platform: "linkedin",
                      url: cta?.linkedin ?? null,
                      username: linkedinUserName,
                    },
                  ],
                };
              }
            }

            if (personaInfo.current_employment) {
              personaInfo.current_employment.designation = cta?.title ?? null;
            } else {
              personaInfo.current_employment = {
                organization: null,
                designation: cta?.title ?? null,
                department: null,
                level: null,
                location: null,
                start_date: null,
                end_date: null,
              };
            }
            return {
              information: {
                ...personaInfo,
                source: {
                  type: "enrichment",
                  platform: "recepto-webApp",
                  method: "manual",
                  used: [],
                  enrichment_id: generateRandomAlphanumeric(20),
                },
              },
              deleted: false,
              recommended: false,
              verified: false,
            };
          });

        organizationList = (leadDetails?.ctas ?? [])
          .filter((cta) => cta.type === "company")
          .map((cta: SalesLeadCTA) => {
            const organizationInfo = deepClone(EmptyCompanyDetails);
            organizationInfo.name = cta?.name ?? null;
            organizationInfo.description = cta?.description ?? null;
            if (organizationInfo.contact) {
              organizationInfo.contact.verified_emails = cta?.email ?? [];
              organizationInfo.contact.verified_phone_numbers = cta?.phone ?? [];
              organizationInfo.contact.website_domain = cta?.domain || null;
            } else {
              organizationInfo.contact = {
                verified_emails: cta?.email ?? [],
                verified_phone_numbers: cta?.phone ?? [],
                website_domain: cta?.domain || null,
              };
            }
            const linkedinUserName = extractLinkedInUsername(cta?.linkedin ?? undefined);
            if (cta?.linkedin !== null && linkedinUserName !== null) {
              if (organizationInfo.contact) {
                organizationInfo.contact.verified_company_profiles = [
                  {
                    platform: "linkedin",
                    url: cta?.linkedin ?? null,
                    username: linkedinUserName,
                  },
                ];
              } else {
                organizationInfo.contact = {
                  verified_company_profiles: [
                    {
                      platform: "linkedin",
                      url: cta?.linkedin ?? null,
                      username: linkedinUserName,
                    },
                  ],
                };
              }
            }
            return {
              information: {
                ...organizationInfo,
                source: {
                  type: "enrichment",
                  platform: "recepto-webApp",
                  method: "manual",
                  used: [],
                  enrichment_id: generateRandomAlphanumeric(20),
                },
              },
              deleted: false,
              recommended: false,
              verified: false,
            };
          });
      }
      if (personaList.length === 0) {
        personaList = [
          {
            information: {
              ...deepClone(EmptyPersonDetails),
              source: {
                type: "enrichment",
                platform: "recepto-webApp",
                method: "manual",
                used: [],
                enrichment_id: generateRandomAlphanumeric(20),
              },
            },
            deleted: false,
            recommended: false,
            verified: false,
          },
        ];
      }
      if (organizationList.length === 0) {
        organizationList = [
          {
            information: {
              ...deepClone(EmptyCompanyDetails),
              source: {
                type: "enrichment",
                platform: "recepto-webApp",
                method: "manual",
                used: [],
                enrichment_id: generateRandomAlphanumeric(20),
              },
            },
            deleted: false,
            recommended: false,
            verified: false,
          },
        ];
      }
      setAddDetailsData({
        leadDetails: leadDetails,
        persona: personaList,
        organization: organizationList,
      });
    }
  }, [leadDetails, EnrichedDetails, addDetailsMode]);

  useEffect(() => {
    const updateEnrichmentTimeout = () => {
      if (checkEnrichmentTimedOut({ lead: leadDetails })) {
        dispatch(
          infuseApi.util.updateQueryData("fetchInfusedContacts", { leadId: activeLeadId ?? "" }, (draft) => {
            draft.data.persona.forEach((person) => {
              person.is_enrichment_pending = false;
            });
            return draft;
          })
        );
        return true;
      }
      return false;
    };

    if (!updateEnrichmentTimeout()) {
      const interval = setInterval(() => {
        if (updateEnrichmentTimeout()) {
          clearInterval(interval);
        }
      }, MINUTE);
    }
  }, [leadDetails, activeLeadId, EnrichedDetails]);

  const companyInfo = useMemo(() => {
    if (addDetailsData && addDetailsMode === "preview") {
      return {
        ...mapOrganizationToCardProps(addDetailsData.organization[0]?.information),
        unlockedBy: leadDetails?.unlocked_by || null,
        status: leadDetails?.status,
        leadId: activeLeadId,
        intentSummary: leadDetails?.content?.message,
        campanyPhotoUrl: addDetailsData.organization[0]?.information?.logo_images?.[0] ?? null,
        playTitle: leadDetails?.play?.title || null,
        playId: leadDetails?.play?.id || null,
        rating: leadDetails?.rating,
        source: leadDetails?.content?.source,
        reason: leadDetails?.reason,
        leadParameters: leadDetails?.intent_parameters,
        companyDescription:
          addDetailsData.organization[0]?.information?.description || leadDetails?.company_details?.description || null,
      };
    } else {
      if (!leadDetails) return null;

      if (leadDetails?.enrichment_type === "infuse" && leadDetails?.is_contacted) {
        const orgProfile =
          EnrichedDetails?.organization[0]?.profile ||
          EnrichedDetails?.persona[0]?.profile.current_employment?.organization;
        return {
          ...mapOrganizationToCardProps(orgProfile || undefined),
          unlockedBy: leadDetails?.unlocked_by || null,
          status: leadDetails?.status,
          intentSummary: leadDetails?.content?.message,
          rating: leadDetails?.rating,
          playTitle: leadDetails?.play?.title || null,
          playId: leadDetails?.play?.id || null,
          location: leadDetails?.tags?.country,
          leadParameters: leadDetails?.intent_parameters,
          campanyPhotoUrl: EnrichedDetails?.organization[0]?.profile?.logo_images?.[0] ?? null,
          leadId: activeLeadId,
          source: leadDetails?.content?.source,
          reason: leadDetails?.reason,
          companyDescription: orgProfile?.description || leadDetails?.company_details?.description || null,
        };
      }

      const ctaCompany = (leadDetails?.ctas ?? []).filter((ctas) => ctas.type === "company").at(0);

      return {
        name: ctaCompany?.name,
        domain: ctaCompany?.domain,
        linkedin: ctaCompany?.linkedin,
        rating: leadDetails?.rating,
        unlockedBy: leadDetails?.unlocked_by || null,
        intentSummary: leadDetails?.content?.message,
        leadParameters: leadDetails?.intent_parameters ?? null,
        // tags
        number_of_employees: leadDetails?.tags?.size,
        industry_tag: leadDetails.tags?.industry,
        funding_round: leadDetails?.tags?.funding,
        location: leadDetails.tags?.country,
        campanyPhotoUrl: EnrichedDetails?.organization[0]?.profile?.logo_images?.[0] ?? null,
        // metadata
        leadId: activeLeadId,
        status: leadDetails?.status,
        playTitle: leadDetails?.play?.title || null,
        playId: leadDetails?.play?.id || null,
        source: leadDetails?.content?.source,
        reason: leadDetails?.reason,
        companyDescription:
          ctaCompany?.description ||
          EnrichedDetails?.organization[0]?.profile?.description ||
          leadDetails?.company_details?.description ||
          null,
      };
    }
  }, [leadDetails, EnrichedDetails, addDetailsMode]);

  const personaInfo = useMemo(() => {
    return addDetailsData?.persona
      ?.filter((persona) => !persona.deleted)
      .map((persona) => ({
        ...persona,
        profile: persona.information,
        type: "cta",
        ondemand_enrichment_processed: true,
        manual_enrichment_required: false,
        is_author: false,
        id: persona.id ?? "",
      }));
  }, [addDetailsMode, EnrichedDetails, leadDetails, addDetailsData]);

  const decisionMakerContacts = useMemo(
    () =>
      mutualUsernames.map((username, i) => ({
        username,
        name: personaInfo?.[i]?.profile?.first_name ?? null,
        image: personaInfo?.[i]?.profile?.images?.[0] ?? null,
        designation: personaInfo?.[i]?.profile?.current_employment?.designation ?? null,
      })),
    [mutualUsernames, personaInfo]
  );

  const manualEnrichmentTimeout = useMemo(() => {
    if (leadDetails && leadDetails.is_contacted && leadDetails.unlocked_at) {
      return getHoursElapsed(leadDetails.unlocked_at) > 3;
    }
    return false;
  }, [leadDetails]);

  const showCreditRefundBanner = useMemo(() => {
    let bannerRequired = false;
    if (leadDetails && leadDetails.is_contacted) {
      if (leadDetails.enrichment_type === "infuse") {
        const enrichedPersona = EnrichedDetails?.persona?.slice(0, 3);
        bannerRequired = !!(
          enrichedPersona?.every((person) => !person.is_enrichment_pending) &&
          enrichedPersona?.every((person) => !person.is_cta_available)
        );
      } else if (leadDetails.enrichment_type === "ctas") {
        const persona_ctas = leadDetails?.ctas?.filter((ctas) => ctas.type === "people")?.slice(0, 3);
        bannerRequired = !!(
          persona_ctas?.every((cta) => !cta.is_enrichment_pending) &&
          persona_ctas?.every((cta) => !cta.is_cta_available)
        );
      }
    }
    return bannerRequired;
  }, [leadDetails, EnrichedDetails]);
  const showEnrichmentBanner = showCreditRefundBanner && !manualEnrichmentTimeout;
  const showSkeletonLoader = isInfusedContactsLoading || isActiveLeadLoading;

  const { data: hubSpotStatus } = useFetchHubSpotStatusQuery();
  const [pushContactToHubSpot, { isLoading: isPushLoading }] = usePushContactToHubSpotMutation();
  const isHubSpotConnected = hubSpotStatus?.status === "active";

  const getEnrichedContactsForDraft = useMemo(() => {
    if (addDetailsMode === "preview") {
      return personaInfo;
    }
    if (leadDetails?.enrichment_type === "infuse" && leadDetails?.is_contacted) {
      return EnrichedDetails?.persona;
    }
    return null;
  }, [addDetailsMode, personaInfo, leadDetails, EnrichedDetails]);

  const handleDraftMessageOpen = (initialMethod?: "email" | "linkedin") => {
    if (getEnrichedContactsForDraft && getEnrichedContactsForDraft.length > 0) {
      setDraftMessageInitialMethod(initialMethod ?? null);
      onDraftMessageOpenChange(true);
    } else {
      showToast.error("You can't generate a opening note for it.");
    }
  };

  const getPublicSourceLink = useCallback((): string => {
    const source = leadDetails?.content?.source;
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
  }, [leadDetails?.content?.source]);

  const getContactsToPushToHubSpot = useMemo(() => {
    const contacts = getEnrichedContactsForDraft ?? personaInfo ?? [];
    return contacts.filter((c) => {
      const profile = c.profile ?? c.information;
      const emails = profile?.contact?.verified_emails ?? [];
      return emails.length > 0;
    });
  }, [getEnrichedContactsForDraft, personaInfo]);

  const handlePushToHubSpot = useCallback(async () => {
    const contacts = getContactsToPushToHubSpot;
    if (contacts.length === 0) {
      showToast.error("No contacts with email to push to HubSpot.", "Push to HubSpot");
      return;
    }

    const leadLink = `${window.location.origin}/dashboard/lead/${activeLeadShortCode}`;
    const sourceLink = getPublicSourceLink();
    const play = leadDetails?.intent_category ?? undefined;
    const companyName =
      companyInfo?.name ??
      EnrichedDetails?.organization?.[0]?.profile?.name ??
      addDetailsData?.organization?.[0]?.information?.name;

    try {
      for (const contact of contacts) {
        const profile = contact.profile ?? contact.information;
        const emails = profile?.contact?.verified_emails ?? [];
        const email = emails[0];
        if (!email) continue;

        const linkedinProfile = profile?.contact?.verified_social_profiles?.find(
          (p: { platform?: string }) => p.platform?.toLowerCase() === "linkedin"
        );
        const linkedinUrl = linkedinProfile?.url
          ? linkedinProfile.url.startsWith("http")
            ? linkedinProfile.url
            : `https://www.linkedin.com/in/${linkedinProfile.username ?? linkedinProfile.url}`
          : undefined;

        const nameParts = (
          profile?.first_name ? [profile.first_name, profile.last_name ?? ""] : (profile?.name ?? "").split(" ")
        ).filter(Boolean);
        const firstName = nameParts[0] ?? "";
        const lastName = nameParts.slice(1).join(" ") ?? "";

        await pushContactToHubSpot({
          first_name: firstName,
          last_name: lastName,
          email,
          phone: profile?.contact?.verified_phone_numbers?.[0],
          company: companyName ?? undefined,
          position: profile?.current_employment?.designation ?? profile?.current_employment?.organization?.name,
          linkedin_url: linkedinUrl,
          play,
          lead_link: leadLink,
          source_link: sourceLink || undefined,
        }).unwrap();
      }

      showToast.success(
        `Pushed ${contacts.length} contact${contacts.length !== 1 ? "s" : ""} to HubSpot.`,
        "Push to HubSpot"
      );
    } catch {
      showToast.error("Failed to push contacts to HubSpot. Please try again.", "Push to HubSpot Failed");
    }
  }, [
    getContactsToPushToHubSpot,
    getPublicSourceLink,
    activeLeadShortCode,
    leadDetails?.intent_category,
    companyInfo?.name,
    EnrichedDetails?.organization,
    addDetailsData?.organization,
    pushContactToHubSpot,
  ]);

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
    const leadLink = `${window.location.origin}/dashboard/lead/${activeLeadShortCode}`;
    const sourceLink = getPublicSourceLink();
    const play = leadDetails?.intent_category ?? undefined;
    const companyName =
      companyInfo?.name ??
      EnrichedDetails?.organization?.[0]?.profile?.name ??
      addDetailsData?.organization?.[0]?.information?.name;

    try {
      for (const contact of toPush) {
        const profile = contact.profile ?? contact.information;
        const emails = profile?.contact?.verified_emails ?? [];
        const email = emails[0];
        if (!email) continue;

        const linkedinProfile = profile?.contact?.verified_social_profiles?.find(
          (p: { platform?: string }) => p.platform?.toLowerCase() === "linkedin"
        );
        const linkedinUrl = linkedinProfile?.url
          ? linkedinProfile.url.startsWith("http")
            ? linkedinProfile.url
            : `https://www.linkedin.com/in/${linkedinProfile.username ?? linkedinProfile.url}`
          : undefined;

        const nameParts = (
          profile?.first_name ? [profile.first_name, profile.last_name ?? ""] : (profile?.name ?? "").split(" ")
        ).filter(Boolean);
        const firstName = nameParts[0] ?? "";
        const lastName = nameParts.slice(1).join(" ") ?? "";

        await pushContactToHubSpot({
          first_name: firstName,
          last_name: lastName,
          email,
          phone: profile?.contact?.verified_phone_numbers?.[0],
          company: companyName ?? undefined,
          position: profile?.current_employment?.designation ?? profile?.current_employment?.organization?.name,
          linkedin_url: linkedinUrl,
          play,
          lead_link: leadLink,
          source_link: sourceLink || undefined,
        }).unwrap();
      }

      showToast.success(
        `Pushed ${toPush.length} contact${toPush.length !== 1 ? "s" : ""} to HubSpot.`,
        "Push to HubSpot"
      );
      setHubspotSelectMode(false);
      setSelectedContactIndices(new Set());
    } catch {
      showToast.error("Failed to push contacts to HubSpot. Please try again.", "Push to HubSpot Failed");
    }
  }, [
    getContactsToPushToHubSpot,
    selectedContactIndices,
    getPublicSourceLink,
    activeLeadShortCode,
    leadDetails?.intent_category,
    companyInfo?.name,
    EnrichedDetails?.organization,
    addDetailsData?.organization,
    pushContactToHubSpot,
  ]);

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

  const handleDraftMessageClose = () => {
    onDraftMessageOpenChange(false);
    setDraftMessageInitialMethod(null);
  };

  const detailPanelSlideClassName = [
    Styles.leadSideBarContentDetailPanelSlide,
    slideDirection === "right"
      ? Styles.leadSideBarContentDetailPanelSlideFromRight
      : Styles.leadSideBarContentDetailPanelSlideFromLeft,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={[Styles.leadSideBarContent, addDetailsMode === "preview" ? Styles.preview : ""].join(" ")}>
      {!showSkeletonLoader && showCreditRefundBanner && (
        <CrmBanner
          type={showEnrichmentBanner ? "enriching" : "refunded"}
          text={
            showEnrichmentBanner
              ? "Gathering contact details. If not found within 3 hours, no credits will be deducted."
              : "This lead contacts took longer to process. No credits were deducted."
          }
        />
      )}

      {leadDetails?.enrichment_type === "infuse" ? (
        showSkeletonLoader ? (
          <LeadSkeleton />
        ) : companyInfo ? (
          <>
            <LeadOverviewCard {...companyInfo} />
            <div className={Styles.leadSideBarContentDetailTabs}>
              <div className={Styles.leadSideBarContentDetailTabsRow}>
                {detailTabOffset > 0 && (
                  <button
                    type="button"
                    className={Styles.leadSideBarContentDetailTabsArrow}
                    onClick={handleDetailTabsMoveLeft}
                    aria-label="Show previous tabs"
                  >
                    <ChevronLeft size={18} strokeWidth={2.5} />
                  </button>
                )}
                <div className={Styles.leadSideBarContentDetailTabsContent} role="tablist">
                  {visibleDetailTabs.map((tab) => {
                    const isActive = activeDetailTab === tab.id;
                    const tabClassName = [
                      Styles.leadSideBarContentDetailTab,
                      isActive ? Styles.leadSideBarContentDetailTabActive : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <div
                        key={tab.id}
                        className={tabClassName}
                        role="tab"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        onClick={() => setActiveDetailTabWithDirection(tab.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setActiveDetailTabWithDirection(tab.id);
                          }
                        }}
                      >
                        <div className={Styles.leadSideBarContentDetailTabContent}>
                          <div className={Styles.leadSideBarContentDetailTabLabel}>{tab.label}</div>
                          <div className={Styles.leadSideBarContentDetailTabIndicator} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {detailTabOffset < MAX_DETAIL_TAB_OFFSET && (
                  <button
                    type="button"
                    className={Styles.leadSideBarContentDetailTabsArrow}
                    onClick={handleDetailTabsMoveRight}
                    aria-label="Show next tabs"
                  >
                    <ChevronRight size={18} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
            <div className={Styles.leadSideBarContentDetailPanelWrap}>
              <div key={activeDetailTab} className={detailPanelSlideClassName}>
                {activeDetailTab === "leadDetails" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <Summary
                      intentSummary={companyInfo.intentSummary || ""}
                      rating={companyInfo.rating || 0}
                      leadParameters={companyInfo.leadParameters || {}}
                      source={companyInfo.source}
                      whyThisLead={companyInfo.reason || ""}
                      playTitle={companyInfo.playTitle}
                      playId={companyInfo.playId}
                      unlockedBy={companyInfo.unlockedBy}
                    />
                  </div>
                )}
                {activeDetailTab === "activityDetails" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <ActivityDetailsTimeline leadId={activeLeadId ?? ""} />
                  </div>
                )}
                {activeDetailTab === "activityLog" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <ActivityLog leadId={activeLeadId ?? ""} leadShortCode={activeLeadShortCode ?? ""} />
                  </div>
                )}
                {activeDetailTab === "sequenceDetails" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <SequenceStepsGrid companyId={activeCompany?.id ?? ""} playId={leadDetails?.play?.id ?? ""} />
                  </div>
                )}
                {activeDetailTab === "senderAccounts" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <SenderAccounts playId={leadDetails?.play?.id ?? ""} companyId={activeCompany?.id ?? ""} />
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <LeadSkeleton />
        )
      ) : leadDetails?.enrichment_type === "ctas" ? (
        isActiveLeadLoading ? (
          <LeadSkeleton />
        ) : companyInfo ? (
          <>
            <LeadOverviewCard {...companyInfo} />
            <div className={Styles.leadSideBarContentDetailTabs}>
              <div className={Styles.leadSideBarContentDetailTabsRow}>
                {detailTabOffset > 0 && (
                  <button
                    type="button"
                    className={Styles.leadSideBarContentDetailTabsArrow}
                    onClick={handleDetailTabsMoveLeft}
                    aria-label="Show previous tabs"
                  >
                    <ChevronLeft size={18} strokeWidth={2.5} />
                  </button>
                )}
                <div className={Styles.leadSideBarContentDetailTabsContent} role="tablist">
                  {visibleDetailTabs.map((tab) => {
                    const isActive = activeDetailTab === tab.id;
                    const tabClassName = [
                      Styles.leadSideBarContentDetailTab,
                      isActive ? Styles.leadSideBarContentDetailTabActive : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <div
                        key={tab.id}
                        className={tabClassName}
                        role="tab"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        onClick={() => setActiveDetailTabWithDirection(tab.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setActiveDetailTabWithDirection(tab.id);
                          }
                        }}
                      >
                        <div className={Styles.leadSideBarContentDetailTabContent}>
                          <div className={Styles.leadSideBarContentDetailTabLabel}>{tab.label}</div>
                          <div className={Styles.leadSideBarContentDetailTabIndicator} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {detailTabOffset < MAX_DETAIL_TAB_OFFSET && (
                  <button
                    type="button"
                    className={Styles.leadSideBarContentDetailTabsArrow}
                    onClick={handleDetailTabsMoveRight}
                    aria-label="Show next tabs"
                  >
                    <ChevronRight size={18} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
            <div className={Styles.leadSideBarContentDetailPanelWrap}>
              <div key={activeDetailTab} className={detailPanelSlideClassName}>
                {activeDetailTab === "leadDetails" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <Summary
                      intentSummary={companyInfo.intentSummary || ""}
                      rating={companyInfo.rating || 0}
                      leadParameters={companyInfo.leadParameters || {}}
                      source={companyInfo.source}
                      whyThisLead={companyInfo.reason || ""}
                      playTitle={companyInfo.playTitle}
                      playId={companyInfo.playId}
                      unlockedBy={companyInfo.unlockedBy}
                    />
                  </div>
                )}
                {activeDetailTab === "activityDetails" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <ActivityDetailsTimeline leadId={activeLeadId ?? ""} />
                  </div>
                )}
                {activeDetailTab === "activityLog" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <ActivityLog leadId={activeLeadId ?? ""} leadShortCode={activeLeadShortCode ?? ""} />
                  </div>
                )}
                {activeDetailTab === "sequenceDetails" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <SequenceStepsGrid companyId={activeCompany?.id ?? ""} playId={leadDetails?.play?.id ?? ""} />
                  </div>
                )}
                {activeDetailTab === "senderAccounts" && (
                  <div className={Styles.leadSideBarContentDetailPanel}>
                    <SenderAccounts playId={leadDetails?.play?.id ?? ""} companyId={activeCompany?.id ?? ""} />
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <LeadSkeleton />
        )
      ) : (
        <LeadSkeleton />
      )}

      {/* Mutual connections API (get-mutual-connections-by-company) is ON-DEMAND only:
          It is called when the user clicks "Find mutuals" / "View" and opens the modal.
          We intentionally do NOT prefetch on lead open to avoid unnecessary API calls. */}
      {activeDetailTab === "leadDetails" && !showSkeletonLoader && (
        <div className={Styles.leadSideBarContentTabsWrapper}>
          <div className={Styles.leadSideBarContentTabsRow}>
            <div className={Styles.leadSideBarContentKeyContacts}>
              <AvatarGroup
                avatars={
                  personaInfo?.slice(0, 3)?.map((persona) => ({
                    name: persona.profile.first_name ?? "",
                    image: persona.profile.images?.[0] ?? undefined,
                  })) ?? []
                }
                size="xs"
              />
              <span className={Styles.leadSideBarContentKeyContactsLabel}>Key Contacts</span>
            </div>
            {getEnrichedContactsForDraft && getEnrichedContactsForDraft.length > 0 && (
              <button
                className={Styles.leadSideBarContentTabDraft}
                onClick={() => handleDraftMessageOpen()}
                type="button"
              >
                <img className={Styles.leadSideBarContentTabDraftIcon} src={DraftIcon} alt="draft-icon" />
                <span className={Styles.leadSideBarContentTabDraftText}>Draft AI Message</span>
              </button>
            )}
            {isHubSpotConnected && getContactsToPushToHubSpot.length > 0 && (
              <div className={Styles.leadSideBarContentTabPushHubspotWrap}>
                {hubspotSelectMode ? (
                  <div className={Styles.leadSideBarContentTabPushHubspotSelectActions}>
                    <button
                      className={Styles.leadSideBarContentTabDraft}
                      onClick={handlePushSelectedToHubSpot}
                      type="button"
                      disabled={isPushLoading || selectedContactIndices.size === 0}
                      aria-label="Push selected to HubSpot"
                    >
                      <img
                        className={Styles.leadSideBarContentTabPushHubspotIcon}
                        src={HubspotIcon}
                        alt="HubSpot"
                        width={16}
                        height={16}
                      />
                      <span className={Styles.leadSideBarContentTabDraftText}>
                        {isPushLoading ? "Pushing..." : `Push selected (${selectedContactIndices.size})`}
                      </span>
                    </button>
                    <button
                      className={mergeModuleClasses(
                        Styles.leadSideBarContentTabDraft,
                        Styles.leadSideBarContentTabPushHubspotCancel
                      )}
                      onClick={() => {
                        setHubspotSelectMode(false);
                        setSelectedContactIndices(new Set());
                      }}
                      type="button"
                      aria-label="Cancel selection"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      ref={hubspotTriggerRef}
                      className={Styles.leadSideBarContentTabDraft}
                      onClick={() => setHubspotDropdownOpen((o) => !o)}
                      type="button"
                      disabled={isPushLoading}
                      aria-label="Push to HubSpot"
                      aria-expanded={hubspotDropdownOpen}
                      aria-haspopup="menu"
                    >
                      <img
                        className={Styles.leadSideBarContentTabPushHubspotIcon}
                        src={HubspotIcon}
                        alt="HubSpot"
                        width={16}
                        height={16}
                      />
                      <span className={Styles.leadSideBarContentTabDraftText}>Push to HubSpot</span>
                      <ChevronDown
                        className={Styles.leadSideBarContentTabPushHubspotChevron}
                        size={14}
                        strokeWidth={2.5}
                      />
                    </button>
                    {hubspotDropdownOpen &&
                      hubspotDropdownPlacement &&
                      createPortal(
                        <div
                          ref={hubspotDropdownRef}
                          className={Styles.leadSideBarContentTabPushHubspotDropdown}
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
                            className={Styles.leadSideBarContentTabPushHubspotDropdownItemBtn}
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
                            className={Styles.leadSideBarContentTabPushHubspotDropdownItemBtn}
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
          {isBetaCompanyFlag && (
            <div className={Styles.leadSideBarContentMutualsBanner}>
              <div className={Styles.leadSideBarContentMutualsBannerGradient} />
              <Sparkles className={Styles.leadSideBarContentMutualsBannerIcon} size={20} strokeWidth={2} />
              <span className={Styles.leadSideBarContentMutualsBannerText}>
                {mutualsCount > 0 && mutualUsernames.length > 0 ? (
                  <>
                    Found <strong className={Styles.leadSideBarContentMutualsBannerCount}>{mutualsCount}</strong> mutual
                    connection{mutualsCount !== 1 ? "s" : ""} from your team&apos;s network
                  </>
                ) : (
                  <>Discover mutual connections from your team&apos;s network</>
                )}
              </span>
              {/* Opens modal; API (get-mutual-connections-by-company) is triggered on-demand inside modal, not on lead open */}
              <button
                type="button"
                className={Styles.leadSideBarContentMutualsBannerView}
                onClick={() => setIsMutualConnectionsOpen(true)}
              >
                {mutualsCount > 0 && mutualUsernames.length > 0 ? "View" : "Find mutuals"}
              </button>
            </div>
          )}
          {
            <>
              {isActiveLeadSuccess || !!isActiveLeadLoading ? (
                leadDetails &&
                (leadDetails.source === "slack" || leadDetails.source === "whatsapp") &&
                leadDetails.network === "personal" ? (
                  <PersonalNetworkLeadProfile
                    key={leadDetails.id}
                    lead={leadDetails}
                    outreachStatus={storeOutreachStatus ?? leadDetails?.outreach_status ?? null}
                  />
                ) : addDetailsMode === "preview" ? (
                  <LeadSidebarProfile
                    key={leadDetails?.id}
                    enrichmentType="infuse"
                    enrichedContacts={personaInfo}
                    shortCode={activeLeadShortCode ?? ""}
                    leadId={activeLeadId ?? ""}
                    sourceSlackWorkspace={
                      leadDetails?.source === "slack" ? (leadDetails?.content?.source?.workspace_name ?? "") : ""
                    }
                    mutualsCountsPerContact={mutualsCountsPerContact}
                    outreachStatus={storeOutreachStatus ?? leadDetails?.outreach_status ?? null}
                    onOpenDraftMessage={handleDraftMessageOpen}
                    hubspotSelectMode={hubspotSelectMode}
                    contactsToPush={getContactsToPushToHubSpot}
                    selectedContactIndices={selectedContactIndices}
                    onToggleContactSelect={handleToggleContactSelect}
                  />
                ) : leadDetails?.enrichment_type === "infuse" ? (
                  (!isInfusedContactsSuccess || showSkeletonLoader) && leadDetails?.is_contacted ? (
                    <ProfileSkeleton />
                  ) : (
                    <LeadSidebarProfile
                      key={leadDetails?.id}
                      enrichmentType={leadDetails?.enrichment_type}
                      enrichedContacts={EnrichedDetails?.persona}
                      shortCode={activeLeadShortCode ?? ""}
                      leadId={activeLeadId ?? ""}
                      sourceSlackWorkspace={
                        leadDetails?.source === "slack" ? (leadDetails?.content?.source?.workspace_name ?? "") : ""
                      }
                      mutualsCountsPerContact={mutualsCountsPerContact}
                      outreachStatus={storeOutreachStatus ?? leadDetails?.outreach_status ?? null}
                      onOpenDraftMessage={handleDraftMessageOpen}
                      hubspotSelectMode={hubspotSelectMode}
                      contactsToPush={getContactsToPushToHubSpot}
                      selectedContactIndices={selectedContactIndices}
                      onToggleContactSelect={handleToggleContactSelect}
                    />
                  )
                ) : leadDetails?.enrichment_type === "ctas" ? (
                  <LeadSidebarProfile
                    key={leadDetails?.id}
                    enrichmentType={leadDetails?.enrichment_type}
                    ctas={leadDetails?.ctas?.filter((ctas) => ctas.type === "people")}
                    shortCode={activeLeadShortCode ?? ""}
                    leadId={activeLeadId ?? ""}
                    sourceSlackWorkspace={
                      leadDetails?.source === "slack" ? (leadDetails?.content?.source?.workspace_name ?? "") : ""
                    }
                    mutualsCountsPerContact={mutualsCountsPerContact}
                    outreachStatus={storeOutreachStatus ?? leadDetails?.outreach_status ?? null}
                    hubspotSelectMode={hubspotSelectMode}
                    contactsToPush={getContactsToPushToHubSpot}
                    selectedContactIndices={selectedContactIndices}
                    onToggleContactSelect={handleToggleContactSelect}
                    onOpenDraftMessage={handleDraftMessageOpen}
                  />
                ) : null
              ) : (
                <ProfileSkeleton />
              )}
            </>
          }
        </div>
      )}

      {isDraftMessageOpen && getEnrichedContactsForDraft && getEnrichedContactsForDraft.length > 0 && (
        <ModalWrapper title="" showCloseX={false} className={Styles.draftMessageModalWrapper}>
          <DraftMessage
            enrichedContacts={getEnrichedContactsForDraft}
            shortCode={activeLeadShortCode ?? ""}
            leadId={activeLeadId ?? ""}
            onClose={handleDraftMessageClose}
            initialMethod={draftMessageInitialMethod ?? undefined}
            outreachStatus={storeOutreachStatus ?? leadDetails?.outreach_status ?? null}
          />
        </ModalWrapper>
      )}

      {isMutualConnectionsOpen && activeLeadId && (
        <ModalWrapper
          title=""
          showCloseX={false}
          onClose={() => setIsMutualConnectionsOpen(false)}
          className={Styles.mutualConnectionsModalWrapper}
        >
          <MutualConnectionsModal
            onClose={() => setIsMutualConnectionsOpen(false)}
            leadId={activeLeadId}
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

export default SidebarContent;
