import backendApi from "@app/store/api/backend";
import {
  ContactDetailsPlatforms,
  FetchCampaignAccountsParams,
  Lead,
  SalesLead,
  CampaignAccount,
  CTAEnrichStatus,
} from "@app/types";
import { AppState } from "@store";

import {
  DurationOptionEnums,
  NetworkOptionEnums,
  StatusOptionsEnums,
  ScoreOptionEnums,
  SignalTypeEnum,
  QualifiedLeadViewEnum,
} from "@utils/constants";
import { LEADS_TAG, UPDATE_LEADS_TAG, SALES_LEADS_TAG, ARCHIVE_TAG, UNARCHIVE_TAG } from "@utils/constants/api-tags";
import { parseQueryString } from "../utils/cache-parser";
import { updateLead } from "@store/slices/leads";
import { ActionCreators } from "redux-undo";
import { populateCtas } from "../utils/lead-cta-utils";
import infuseApi from "./infuse";
import campaignApi from "./campaign";
import { updateCampaignAccount } from "@store/slices/campaign-accounts";

export type PaginationMetadata = {
  page: number;
  count: number;
  total_page: number;
  total: number;
};

type LeadsResponse = {
  message: string;
  data: Lead[];
  metadata: PaginationMetadata;
};

export type LeadUpdateBody = Partial<
  Pick<Lead, "is_contacted" | "is_shortlisted" | "feedback" | "is_archived" | "shortlisted_status">
> &
  Pick<Lead, "id"> & {
    companyId: string | undefined;
  } & {
    block_source?: boolean;
  };

export type SalesLeadUpdateBody = Partial<Pick<SalesLead, "status" | "comments"> & Pick<SalesLead, "id">>;

export type FetchLeadsParams = {
  companyId: string | undefined;
  page?: number;
  limit?: number;
  companyPlayId: string | null;
  view: QualifiedLeadViewEnum;
  networkFilter?: NetworkOptionEnums;
  durationFilter?: DurationOptionEnums;
  scoreFilter?: ScoreOptionEnums;
  newStatusFilter?: StatusOptionsEnums;
  searchQuery?: string;
  signalType?: SignalTypeEnum;
  locationFilter?: string[];
  isArchived?: boolean;
};

export type FetchLeadLinkParams = {
  short_code: string;
};

export type SalesLeadBatch = {
  data: SalesLead[];
  page: number;
  metadata: PaginationMetadata;
};

export type LeadBatch = {
  data: Lead[];
  page: number;
  metadata: PaginationMetadata;
};

export type RequestDetailsResponse = {
  message: string;
};

export type OpeningNoteParams = {
  short_code: string;
  lead_id: string;
  persona_id: string;
  contact: string;
  /** Platform: "email", "linkedin_connection", "linkedin_inmail", "linkedin_message" */
  platform: string;
  /** Optional tone for AI-generated message (e.g. casual, concise, less_salesy). */
  tone?: string;
};

export type MarkContactAsContactedParams = {
  lead_id: string;
  persona_id: string;
  contact: string;
  platform: string;
  is_contacted?: boolean;
  is_reported?: boolean;
  report_reason?: string;
};

/** Payload for POST /v1/lead/{leadId}/prospect/outreach (unified send from platform). */
export type ProspectOutreachEmailSendPayload = {
  operation_type: "email_send";
  persona_id: string;
  outreach_config_id: string;
  to_email: string;
  subject: string;
  body: string;
  from_email: string;
};

export type ProspectOutreachLinkedInMessagePayload = {
  operation_type: "linkedin_message";
  persona_id: string;
  outreach_config_id: string;
  recipient_linkedin_username: string;
  message_text: string;
};

export type ProspectOutreachLinkedInConnectionPayload = {
  operation_type: "linkedin_connection_request";
  persona_id: string;
  outreach_config_id: string;
  recipient_linkedin_username: string;
  invite_message: string;
};

export type ProspectOutreachPayload =
  | ProspectOutreachEmailSendPayload
  | ProspectOutreachLinkedInMessagePayload
  | ProspectOutreachLinkedInConnectionPayload;

export type SendProspectOutreachArg = { leadId: string } & ProspectOutreachPayload;

export type SendProspectOutreachResponse = {
  message: string;
  data?: unknown;
  metadata?: unknown;
};

/** Payload for POST /v1/lead/{leadId}/prospect/outreach/email */
export type ProspectEmailOutreachArg = {
  leadId: string;
  persona_id: string;
  outreach_config_id: string;
  to_email: string;
  subject: string;
  body: string;
  from_email?: string;
};

/** Payload for POST /v1/lead/{leadId}/prospect/outreach/linkedin */
export type ProspectLinkedInOutreachArg = {
  leadId: string;
  persona_id: string;
  outreach_config_id: string;
  action: "connection_request" | "message" | "inmail";
  recipient_linkedin_username: string;
  subject?: string;
  body?: string;
};

const leadsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [LEADS_TAG, UPDATE_LEADS_TAG, SALES_LEADS_TAG, ARCHIVE_TAG, UNARCHIVE_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchLeads: build.query<LeadBatch, FetchLeadsParams>({
        query: ({
          companyId,
          page,
          networkFilter = NetworkOptionEnums.ALL,
          durationFilter = DurationOptionEnums.ALL,
          scoreFilter = ScoreOptionEnums.ALL_SCORES,
          newStatusFilter = StatusOptionsEnums.ALL,
          view = QualifiedLeadViewEnum.SCOUT,
          isArchived = false,
          limit,
          searchQuery = "",
          signalType,
          locationFilter = [],
          companyPlayId,
        }) => {
          const filters: string[] = [];
          if (newStatusFilter) {
            switch (newStatusFilter) {
              case StatusOptionsEnums.ALL:
                break;
              case StatusOptionsEnums.NO_DISLIKED:
                break;
              case StatusOptionsEnums.LIKED:
                filters.push(`status=liked`);
                break;
              case StatusOptionsEnums.DISLIKED:
                filters.push(`status=disliked`);
                break;
              default:
                break;
            }
          }

          if (networkFilter && networkFilter !== "all" && signalType !== SignalTypeEnum.ICP_TRIGGER) {
            filters.push(`network=${networkFilter}`);
          }

          if (durationFilter && durationFilter !== "all") {
            filters.push(`duration=${durationFilter}`);
          }

          if (scoreFilter && scoreFilter !== "all") {
            filters.push(`score=${scoreFilter}`);
          }

          if (signalType && signalType === SignalTypeEnum.ICP_TRIGGER) {
            filters.push("type=trigger");
          }

          const shouldIncludeFilter = view === QualifiedLeadViewEnum.MANUAL && filters.length > 0;
          const filterParam = shouldIncludeFilter && `${filters.join(",")}`;

          const params: string[] = [];

          if (companyId) {
            params.push(`company=${companyId}`);
          }

          if (page) {
            params.push(`page=${page}`);
            if (limit) {
              params.push(`limit=${limit}`);
            }
          }

          if (!isArchived && filterParam) {
            params.push(filterParam);
          }

          if (view) {
            params.push(`view=${view}`);
          }

          if (companyPlayId) {
            params.push(`play_ids=${companyPlayId}`);
          }

          if (searchQuery) {
            params.push(`query=${encodeURIComponent(searchQuery)}`);
          }

          if (locationFilter.length > 0 && signalType !== SignalTypeEnum.ICP_TRIGGER) {
            params.push(`locations=${encodeURIComponent(locationFilter.join(","))}`);
          }

          if (isArchived) {
            params.push("show_archived=true");
          }

          const queryString = params.length > 0 ? `?${params.join("&")}` : "";

          return `/v1/leads/pipeline${queryString}`;
        },
        transformResponse: (response: LeadsResponse, _, args) => {
          return {
            data: response.data.map((lead) => ({
              ...lead,
              ctas: populateCtas(lead.ctas) ?? [],
            })),
            page: args.page ?? 1,
            metadata: response.metadata,
          };
        },

        keepUnusedDataFor: 180,
      }),

      requestContact: build.mutation<
        { data: { campaign_id: string } },
        {
          leadId: string;
          campaignId: string;
          campaignName?: string;
          requestedCta?: keyof CampaignAccount["cta_request_status"];
        }
      >({
        query: (args) => ({
          url: `/v1/lead/unlock`,
          method: "POST",
          body: {
            lead_id: args.leadId,
            campaign_id: args.campaignId || null,
            requested_cta: args.requestedCta || "email",
          },
        }),
        transformResponse: (response: { data: { campaign_id: string } }) => {
          return response;
        },
        onQueryStarted: async (
          { leadId, campaignName, campaignId, requestedCta = "email" },
          { dispatch, queryFulfilled, getState }
        ) => {
          const state = getState() as AppState;
          const allQueries = state[leadsApi.reducerPath]?.queries || {};
          const leadCacheKeys = Object.keys(allQueries);
          const fetchLeadCacheArgs = parseQueryString<FetchLeadsParams>(leadCacheKeys, "fetchLeads");
          const leadLinkCacheArgs = parseQueryString<FetchLeadLinkParams>(leadCacheKeys, "leadLink");
          const allCampaignsQueries = state[campaignApi.reducerPath]?.queries || {};
          const campaignCacheKeys = Object.keys(allCampaignsQueries);
          const campaignCacheArgs = parseQueryString<FetchCampaignAccountsParams>(
            campaignCacheKeys,
            "getCampaignAccountsList"
          );

          console.log("maa ki chut");
          dispatch(
            updateLead({ id: leadId, is_contacted: true, campaign_name: campaignName, campaign_id: campaignId })
          );

          const requestPatchResults = fetchLeadCacheArgs.map((cachecArg) => {
            return dispatch(
              leadsApi.util.updateQueryData("fetchLeads", cachecArg, (draft) => {
                const index = draft.data.findIndex((l) => l.id === leadId);
                if (index !== -1) {
                  console.log("dimag cgud gaya");
                  draft.data[index].is_contacted = true;
                  // TODO: handle campaign update from enriched details
                  if (campaignName) {
                    draft.data[index].campaign = {
                      name: campaignName,
                      type: "manual",
                      id: campaignId ?? "",
                    };
                  }
                  draft.data[index].unlocked_at = new Date().toISOString();
                }

                return draft;
              })
            );
          });

          // Update leadLink cache when lead is added to campaign
          const leadLinkPatchResults = leadLinkCacheArgs.map((cachecArg) => {
            return dispatch(
              leadsApi.util.updateQueryData("leadLink", cachecArg, (draft) => {
                if (draft.id === leadId) {
                  draft.is_contacted = true;
                  if (campaignName) {
                    draft.campaign = {
                      name: campaignName,
                      type: "manual",
                      id: campaignId ?? "",
                    };
                  }
                  draft.unlocked_at = new Date().toISOString();
                }
                return draft;
              })
            );
          });

          const campaignPatchResults = campaignCacheArgs.map((cachecArg) => {
            return dispatch(
              campaignApi.util.updateQueryData("getCampaignAccountsList", cachecArg, (draft) => {
                const index = draft.data.findIndex((c) => c.lead_id === leadId);
                if (index !== -1 && requestedCta) {
                  const account = draft.data[index];
                  if (requestedCta === "email") {
                    account.cta_request_status.email = true;
                    account.cta_unlock_status.email = true;
                    account.cta_enrich_status.email = CTAEnrichStatus.ENRICHING;
                  } else if (requestedCta === "phone") {
                    account.cta_request_status.phone = true;
                    account.cta_unlock_status.phone = true;
                    account.cta_enrich_status.phone = CTAEnrichStatus.ENRICHING;
                  } else if (requestedCta === "linkedin") {
                    account.cta_request_status.linkedin = true;
                    account.cta_unlock_status.linkedin = true;
                    account.cta_enrich_status.linkedin = CTAEnrichStatus.ENRICHING;
                  }
                }
              })
            );
          });

          try {
            await queryFulfilled;
          } catch (error) {
            console.error(JSON.stringify(error));
            requestPatchResults.forEach((patchResult) => patchResult?.undo());
            leadLinkPatchResults.forEach((patchResult) => patchResult?.undo());
            campaignPatchResults.forEach((patchResult) => patchResult?.undo());
            dispatch(ActionCreators.undo());
          }
        },
        invalidatesTags: (_, __, { leadId }) => {
          return [{ type: UPDATE_LEADS_TAG, id: leadId }];
        },
      }),
      updateLead: build.mutation<{ data: { campaign_id: string } }, LeadUpdateBody>({
        query: (lead) => ({
          url: `/v1/lead/${lead.id}`,
          method: "PATCH",
          body: lead,
        }),
        transformResponse: (response: { data: { campaign_id: string } }) => {
          return response;
        },
        onQueryStarted: async (args, { dispatch, queryFulfilled, getState }) => {
          const state = getState() as AppState;
          const allQueries = state[leadsApi.reducerPath]?.queries || {};
          const leadCacheKeys = Object.keys(allQueries);
          const fetchLeadCacheArgs = parseQueryString<FetchLeadsParams>(leadCacheKeys, "fetchLeads");

          const { id, is_shortlisted, is_contacted, shortlisted_status, feedback, is_archived, companyId } = args;

          dispatch(updateLead(args));

          const patchResults = fetchLeadCacheArgs.map((cachecArg) => {
            if (cachecArg.companyId !== companyId) return;
            return dispatch(
              leadsApi.util.updateQueryData("fetchLeads", cachecArg, (draft) => {
                const index = draft.data.findIndex((l) => l.id === id);
                if (index !== -1) {
                  draft.data[index].is_shortlisted = is_shortlisted ?? draft.data[index].is_shortlisted;
                  draft.data[index].shortlisted_status = shortlisted_status ?? draft.data[index].shortlisted_status;
                  draft.data[index].is_contacted = is_contacted ?? draft.data[index].is_contacted;
                  draft.data[index].is_archived = is_archived ?? draft.data[index].is_archived;
                  draft.data[index].feedback = feedback || null;

                  // Remove lead from cache when:
                  // 1. Lead is being archived (is_archived becomes true) from non-archived view
                  // 2. Lead is being unarchived (is_archived becomes false) from archived view
                  if (
                    (!cachecArg.isArchived && draft.data[index].is_archived) ||
                    (cachecArg.isArchived && !draft.data[index].is_archived)
                  ) {
                    draft.data.splice(index, 1);
                  }
                }
                return draft;
              })
            );
          });

          const leadLinkCacheArgs = parseQueryString<FetchLeadLinkParams>(leadCacheKeys, "leadLink");

          const leadLinkPatchResults = leadLinkCacheArgs.map((cachecArg) => {
            return dispatch(
              leadsApi.util.updateQueryData("leadLink", cachecArg, (draft) => {
                if (draft.id === id) {
                  draft.is_shortlisted = is_shortlisted ?? draft.is_shortlisted;
                  draft.shortlisted_status = shortlisted_status ?? draft.shortlisted_status;
                  draft.is_contacted = is_contacted ?? draft.is_contacted;
                  draft.is_archived = is_archived ?? draft.is_archived;
                  draft.feedback = feedback ?? draft.feedback;
                }
                return draft;
              })
            );
          });
          try {
            await queryFulfilled;
          } catch (error) {
            console.error(JSON.stringify(error));
            dispatch(ActionCreators.undo());
            patchResults.forEach((patchResult) => patchResult?.undo());
            leadLinkPatchResults.forEach((patchResult) => patchResult?.undo());
          }
        },
        invalidatesTags: (_, __, { companyId, is_archived }) => {
          if (is_archived !== undefined) {
            return is_archived ? [{ type: ARCHIVE_TAG, id: companyId }] : [{ type: UNARCHIVE_TAG, id: companyId }];
          } else return [];
        },
      }),

      updateSalesLead: build.mutation<void, SalesLeadUpdateBody>({
        query: (salesLead) => ({
          url: `/v1/leads/unlocked/${salesLead.id}`,
          method: "PATCH",
          body: salesLead,
        }),
        onQueryStarted: async (args, { dispatch, queryFulfilled, getState }) => {
          const state = getState() as AppState;
          const allCampaignsQueries = state[campaignApi.reducerPath]?.queries || {};
          const allQueries = state[leadsApi.reducerPath]?.queries || {};
          const salesLeadCacheKeys = Object.keys(allQueries);
          const campaignCacheKeys = Object.keys(allCampaignsQueries);
          const leadLinkCacheArgs = parseQueryString<FetchLeadLinkParams>(salesLeadCacheKeys, "leadLink");
          const campaignCacheArgs = parseQueryString<FetchCampaignAccountsParams>(
            campaignCacheKeys,
            "getCampaignAccountsList"
          );
          dispatch(updateCampaignAccount(args));

          const leadLinkPatchResults = leadLinkCacheArgs.map((cachecArg) => {
            return dispatch(
              leadsApi.util.updateQueryData("leadLink", cachecArg, (draft) => {
                if (draft.id === args.id) {
                  draft.status = args.status;
                }
                return draft;
              })
            );
          });

          const campaignPatchResults = campaignCacheArgs.map((cachecArg) => {
            return dispatch(
              campaignApi.util.updateQueryData("getCampaignAccountsList", cachecArg, (draft) => {
                const index = draft.data.findIndex((c) => c.lead_id === args.id);
                if (index !== -1) {
                  draft.data[index].comments = args.comments ?? draft.data[index].comments;
                  draft.data[index].status = args.status ?? draft.data[index].status;
                }
                return draft;
              })
            );
          });

          try {
            await queryFulfilled;
          } catch (error) {
            console.error(JSON.stringify(error));
            leadLinkPatchResults.forEach((patchResult) => patchResult?.undo());
            campaignPatchResults.forEach((patchResult) => patchResult?.undo());
          }
        },
      }),

      leadLink: build.query<Lead, FetchLeadLinkParams, { message: string; data: Lead }>({
        query: ({ short_code }) => `/v1/lead/${short_code}`,

        providesTags: (result) => [{ type: UPDATE_LEADS_TAG, id: result?.id }],
        transformResponse: (response) => {
          return {
            ...response.data,
            ctas: populateCtas(response.data.ctas),
          };
        },
      }),

      requestLeadOpeningNote: build.mutation<string | { subject: string; body: string }, OpeningNoteParams>({
        query: ({ lead_id, persona_id, contact, platform, tone }) => ({
          url: `/v1/lead/${lead_id}/opening-note`,
          method: "POST",
          body: {
            persona_id,
            contact,
            platform,
            ...(tone != null && tone !== "" && { tone }),
          },
        }),
        onQueryStarted: async (args, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;

            const { platform, short_code, persona_id, contact } = args;
            const cacheKey = `${persona_id}:${platform}:${contact}`;

            dispatch(
              leadsApi.util.updateQueryData("leadLink", { short_code }, (draft) => {
                if (draft.opening_notes) {
                  draft.opening_notes = {
                    ...draft.opening_notes,
                    [cacheKey]: data,
                  };
                }
              })
            );
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },
        transformResponse: (response: { data: string | { subject: string; body: string } }) => {
          return response.data;
        },
      }),

      markContactAsContactedOrReport: build.mutation<void, MarkContactAsContactedParams>({
        query: ({ lead_id, persona_id, contact, platform, is_contacted, report_reason, is_reported }) => ({
          url: `/v1/lead/${lead_id}/prospect`,
          method: "PATCH",
          body: {
            persona_id,
            contact,
            platform,
            is_contacted,
            is_reported,
            report_reason,
          },
        }),

        onQueryStarted: async (args, { dispatch, queryFulfilled }) => {
          const { lead_id, persona_id, contact, platform, is_reported, is_contacted } = args;

          let patchResults;
          if (is_reported && !is_contacted) {
            patchResults = dispatch(
              infuseApi.util.updateQueryData("fetchInfusedContacts", { leadId: lead_id }, (draft) => {
                const persona = draft.data.persona.find((p) => p.id === persona_id);

                if (platform === ContactDetailsPlatforms.EMAIL && persona?.profile?.contact?.verified_emails) {
                  persona.profile.contact.verified_emails = persona.profile.contact.verified_emails.filter(
                    (email: string) => email !== contact
                  );
                }

                if (
                  platform === ContactDetailsPlatforms.WHATSAPP &&
                  persona?.profile?.contact?.verified_phone_numbers
                ) {
                  persona.profile.contact.verified_phone_numbers =
                    persona.profile.contact.verified_phone_numbers.filter((phone: string) => phone !== contact);
                }

                if (
                  (platform === ContactDetailsPlatforms.LINKEDIN ||
                    platform === ContactDetailsPlatforms.X ||
                    platform === ContactDetailsPlatforms.SLACK) &&
                  persona?.profile?.contact?.verified_social_profiles
                ) {
                  persona.profile.contact.verified_social_profiles = persona.profile.contact.verified_social_profiles
                    .filter((socialProfile) => socialProfile.platform === ContactDetailsPlatforms.LINKEDIN)
                    .filter((socialProfile) => socialProfile.url !== contact);
                }
                return draft;
              })
            );
          }

          try {
            await queryFulfilled;
          } catch (error) {
            console.error(JSON.stringify(error));
            patchResults?.undo();
          }
        },
      }),

      sendProspectOutreach: build.mutation<SendProspectOutreachResponse, SendProspectOutreachArg>({
        query: (arg) => {
          const { leadId, ...body } = arg;
          return {
            url: `/v1/lead/${leadId}/prospect/outreach`,
            method: "POST",
            body,
          };
        },
      }),

      sendProspectEmailOutreach: build.mutation<SendProspectOutreachResponse, ProspectEmailOutreachArg>({
        query: (arg) => {
          const { leadId, ...body } = arg;
          return {
            url: `/v1/lead/${leadId}/prospect/outreach/email`,
            method: "POST",
            body,
          };
        },
      }),

      sendProspectLinkedInOutreach: build.mutation<SendProspectOutreachResponse, ProspectLinkedInOutreachArg>({
        query: (arg) => {
          const { leadId, ...body } = arg;
          return {
            url: `/v1/lead/${leadId}/prospect/outreach/linkedin`,
            method: "POST",
            body,
          };
        },
      }),
    }),
  });

export const {
  useFetchLeadsQuery,
  useLazyFetchLeadsQuery,
  useRequestContactMutation,
  useUpdateLeadMutation,
  useUpdateSalesLeadMutation,
  useLeadLinkQuery,
  useRequestLeadOpeningNoteMutation,
  useMarkContactAsContactedOrReportMutation,
  useSendProspectOutreachMutation,
  useSendProspectEmailOutreachMutation,
  useSendProspectLinkedInOutreachMutation,
} = leadsApi;
export default leadsApi;
