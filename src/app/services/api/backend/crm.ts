import backendApi from "@store/api/backend";
import { ExportFileFormat, ExportOptions } from "@utils/constants/enums";

// API tags for cache management
export const CRM_INTEGRATIONS_TAG = "CrmIntegrations";
export const HUBSPOT_SEGMENTS_TAG = "HubSpotSegments";
export const HUBSPOT_SEQUENCES_TAG = "HubSpotSequences";

export type ExportCrmRequest = {
  export_format: ExportFileFormat;
  cta_option: ExportOptions;
  lead_ids: string[];
};

export type PushToHubSpotRequest = {
  lead_ids: string[];
  cta_option: ExportOptions;
};

export type PushContactToHubSpotRequest = {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  company?: string;
  position?: string;
  linkedin_url?: string;
  play?: string;
  lead_link?: string;
  source_link?: string;
};

// CRM Integration types
export type CrmIntegration = {
  id: string;
  provider: "hubspot";
  status: "active" | "inactive" | "disconnected";
  created_at: string;
};

export type CrmIntegrationsResponse = {
  message: string;
  data: CrmIntegration[];
  metadata: null;
};

export type HubSpotStatusResponse = {
  connected: boolean;
  message: string;
};

export type HubSpotAuthResponse = {
  message: string;
  data: {
    auth_url: string;
    state: string;
    scopes: string[];
    message: string;
  };
  metadata: null;
};

export type HubSpotInitAuthResponse = {
  auth_url: string;
  state: string;
  scopes: string[];
  message: string;
};

export type OAuthCallbackRequest = {
  provider: "hubspot";
  code: string;
  state: string;
};

export type OAuthCallbackResponse = {
  message: string;
  data: {
    success: boolean;
    message: string;
    integration: CrmIntegration | null;
    account_info: unknown | null;
    error: string | null;
  };
  metadata: null;
};

// HubSpot Segment types
export type HubSpotContactProperty = {
  name: string;
  fieldType: string;
  description: string;
};

export type HubSpotContactPropertiesResponse = {
  success: boolean;
  message: string;
  data: {
    properties: HubSpotContactProperty[];
  };
  error: string | null;
  total_count: number;
  processed_count: number | null;
};

export type HubSpotFilterOperation = {
  operator: string;
  values: string[];
  operationType: "STRING" | "NUMBER" | "DATE" | "BOOL" | "MULTISTRING";
};

export type HubSpotFilter = {
  filterType: "PROPERTY";
  property: string;
  operation: HubSpotFilterOperation;
};

export type HubSpotFilterBranch = {
  filterBranchType: "AND" | "OR";
  filters?: HubSpotFilter[];
  filterBranches?: HubSpotFilterBranch[];
};

export type HubSpotSegment = {
  listId: string;
  listVersion: number;
  createdAt: string;
  updatedAt: string;
  filtersUpdatedAt: string;
  processingStatus: string;
  createdById: string;
  updatedById: string;
  processingType: "DYNAMIC" | "STATIC";
  objectTypeId: string;
  name: string;
  hs_list_size?: string;
  additionalProperties?: {
    [key: string]: string;
  };
};

export type HubSpotSegmentsResponse = {
  integration_id: string;
  provider: string;
  segments: HubSpotSegment[];
};

export type CreateHubSpotSegmentRequest = {
  name: string;
  is_dynamic: boolean;
  filter_branch: HubSpotFilterBranch;
};

export type CreateHubSpotSegmentResponse = {
  message: string;
  data: HubSpotSegment;
  metadata: null;
};

// HubSpot Sequence types
export type HubSpotSequence = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type HubSpotSequencesResponse = {
  success: boolean;
  message: string;
  data: {
    sequences: HubSpotSequence[];
  };
  error: null;
  total_count: null;
  processed_count: null;
};

// HubSpot Contact types
export type HubSpotContact = {
  id: string;
  external_id: string;
  contact_type: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  company?: string;
  position?: string;
  industry?: string;
  no_of_employees?: string;
  lead_link?: string;
  source_link?: string;
  created_at?: string;
  updated_at?: string;
};

export type HubSpotContactsResponse = {
  contacts: HubSpotContact[];
  total_count: number;
  page_size: number;
  offset: number;
  has_more: boolean;
};

export type EnrollContactsToSequenceRequest = {
  sequence_id: string;
  sender_email: string;
  contact_ids: string[]; // External CRM IDs (external_id)
};

export type EnrollContactsToSequenceResponse = {
  success: boolean;
  message: string;
  data?: any;
  error?: string | null;
};

// HubSpot Field Mapping types
export type HubSpotFieldMapping = {
  [sourceField: string]: string; // source field name -> target HubSpot field name
};

export type HubSpotFieldMappingResponse = {
  success: boolean;
  message: string;
  data: {
    field_mapping: HubSpotFieldMapping;
  };
  error: string | null;
  total_count: number | null;
  processed_count: number | null;
};

export type UpdateHubSpotFieldMappingRequest = {
  properties: HubSpotFieldMapping;
};

export type UpdateHubSpotFieldMappingResponse = {
  success: boolean;
  message: string;
  data?: any;
  error: string | null;
  total_count: number | null;
  processed_count: number | null;
};

const crmApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [CRM_INTEGRATIONS_TAG, HUBSPOT_SEGMENTS_TAG, HUBSPOT_SEQUENCES_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      exportCrmContacts: build.mutation<void, ExportCrmRequest>({
        query: (exportRequest) => ({
          url: `/v1/lead/export`,
          method: "POST",
          body: exportRequest,
        }),
      }),

      pushLeadsToHubSpot: build.mutation<
        { success: boolean; processed_count: number; message?: string },
        PushToHubSpotRequest
      >({
        query: (payload) => ({
          url: `/v1/lead/push-to-hubspot`,
          method: "POST",
          body: payload,
        }),
      }),

      pushContactToHubSpot: build.mutation<unknown, PushContactToHubSpotRequest>({
        query: (payload) => ({
          url: `/v1/integration/hubspot/contacts`,
          method: "POST",
          body: payload,
        }),
      }),

      // Fetch all CRM integrations
      fetchCrmIntegrations: build.query<CrmIntegration[], void>({
        query: () => ({
          url: `/v1/integration/crm/all`,
          method: "GET",
        }),
        transformResponse: (response: CrmIntegrationsResponse) => response.data,
      }),

      // Fetch HubSpot status
      fetchHubSpotStatus: build.query<CrmIntegration | null, void>({
        query: () => ({
          url: `/v1/integration/hubspot/status`,
          method: "GET",
        }),
        transformResponse: (response: CrmIntegration | HubSpotStatusResponse) => {
          // Handle actual API response structure (CrmIntegration)
          if ("status" in response && response.status) {
            return response as CrmIntegration;
          }
          // Fallback to old response structure (HubSpotStatusResponse) for backward compatibility
          if ("connected" in response && response.connected) {
            return {
              id: "", // ID not provided in status response
              provider: "hubspot" as const,
              status: "active" as const,
              created_at: new Date().toISOString(),
            };
          }
          return null;
        },
        providesTags: [CRM_INTEGRATIONS_TAG],
      }),

      // Initialize HubSpot OAuth - generates OAuth URL with state parameter bound to current user
      initHubSpotAuth: build.mutation<HubSpotInitAuthResponse, void>({
        query: () => ({
          url: `/v1/integration/crm/hubspot`,
          method: "POST",
        }),
        transformResponse: (response: HubSpotAuthResponse) => response.data,
      }),

      // Connect HubSpot integration (DEPRECATED - use initHubSpotAuth instead)
      // connectHubSpot: build.mutation<HubSpotAuthResponse["data"], void>({
      //   query: () => ({
      //     url: `/v1/integration/crm/hubspot`,
      //     method: "POST",
      //   }),
      //   transformResponse: (response: HubSpotAuthResponse) => response.data,
      //   invalidatesTags: [CRM_INTEGRATIONS_TAG],
      // }),

      // Disconnect HubSpot integration
      disconnectHubSpot: build.mutation<void, void>({
        query: () => ({
          url: `/v1/integration/hubspot/integration`,
          method: "DELETE",
        }),
        invalidatesTags: [CRM_INTEGRATIONS_TAG],
        onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
          try {
            await queryFulfilled;
            // Invalidate HubSpot status cache
            dispatch(crmApi.util.invalidateTags([CRM_INTEGRATIONS_TAG]));
          } catch {}
        },
      }),

      // Handle OAuth callback
      handleOAuthCallback: build.mutation<OAuthCallbackResponse["data"], OAuthCallbackRequest>({
        query: (payload) => ({
          url: `/v1/integration/crm/oauth/callback`,
          method: "POST",
          body: payload,
        }),
        onQueryStarted: async (_, { dispatch }) => {
          try {
            dispatch(
              crmApi.util.updateQueryData("fetchCrmIntegrations", undefined, (draft) => {
                draft.push({
                  id: "1",
                  provider: "hubspot",
                  status: "active",
                  created_at: new Date().toISOString(),
                });
              })
            );
          } catch (error) {
            console.error("Failed to handle OAuth callback:", error);
          }
        },
        transformResponse: (response: OAuthCallbackResponse) => response.data,
      }),

      // Fetch HubSpot segments list
      fetchHubSpotSegments: build.query<HubSpotSegment[], void>({
        query: () => ({
          url: `/v1/integration/hubspot/get-segments`,
          method: "GET",
        }),
        transformResponse: (response: HubSpotSegmentsResponse) => response.segments || [],
        providesTags: [HUBSPOT_SEGMENTS_TAG],
      }),

      // Fetch HubSpot contact properties
      fetchHubSpotContactProperties: build.query<HubSpotContactProperty[], void>({
        query: () => ({
          url: `/v1/integration/hubspot/properties`,
          method: "GET",
        }),
        transformResponse: (response: HubSpotContactPropertiesResponse) => response.data.properties || [],
      }),

      // Create HubSpot segment
      createHubSpotSegment: build.mutation<HubSpotSegment, CreateHubSpotSegmentRequest>({
        query: (segment) => ({
          url: `/v1/integration/hubspot/segments`,
          method: "POST",
          body: segment,
        }),
        transformResponse: (response: CreateHubSpotSegmentResponse) => response.data,
        invalidatesTags: [HUBSPOT_SEGMENTS_TAG],
      }),

      // Fetch HubSpot sequences
      fetchHubSpotSequences: build.query<HubSpotSequence[], void>({
        query: () => ({
          url: `/v1/integration/hubspot/sequences`,
          method: "GET",
        }),
        transformResponse: (response: HubSpotSequencesResponse) => response.data.sequences,
        providesTags: [HUBSPOT_SEQUENCES_TAG],
      }),

      // Fetch HubSpot contacts
      fetchHubSpotContacts: build.query<
        HubSpotContactsResponse,
        { limit?: number; offset?: number; segment_id?: number }
      >({
        query: (params) => {
          const queryParams = new URLSearchParams();
          if (params.limit) queryParams.append("limit", params.limit.toString());
          if (params.offset) queryParams.append("offset", params.offset.toString());
          if (params.segment_id) queryParams.append("segment_id", params.segment_id.toString());
          return {
            url: `/v1/integration/hubspot/contacts${queryParams.toString() ? `?${queryParams.toString()}` : ""}`,
            method: "GET",
          };
        },
        transformResponse: (
          response: HubSpotContact[] | HubSpotContactsResponse,
          _meta,
          arg
        ): HubSpotContactsResponse => {
          // Handle both array response and object response
          if (Array.isArray(response)) {
            const limit = arg?.limit || 50;
            // If we got the full limit, there might be more contacts
            const hasMore = response.length >= limit;
            return {
              contacts: response,
              total_count: response.length,
              page_size: response.length,
              offset: arg?.offset || 0,
              has_more: hasMore,
            };
          }
          return response;
        },
      }),

      // Enroll contacts to sequence
      enrollContactsToSequence: build.mutation<EnrollContactsToSequenceResponse, EnrollContactsToSequenceRequest>({
        query: (payload) => ({
          url: `/v1/integration/hubspot/sequences/enroll/batch`,
          method: "POST",
          body: payload,
        }),
        invalidatesTags: [HUBSPOT_SEQUENCES_TAG],
      }),

      // Fetch HubSpot field mappings
      fetchHubSpotFieldMapping: build.query<HubSpotFieldMapping, void>({
        query: () => ({
          url: `/v1/integration/hubspot/mapping`,
          method: "GET",
        }),
        transformResponse: (response: HubSpotFieldMappingResponse) => response.data.field_mapping || {},
      }),

      // Update HubSpot field mappings
      updateHubSpotFieldMapping: build.mutation<UpdateHubSpotFieldMappingResponse, UpdateHubSpotFieldMappingRequest>({
        query: (payload) => ({
          url: `/v1/integration/hubspot/mapping`,
          method: "POST",
          body: payload,
        }),
        transformResponse: (response: UpdateHubSpotFieldMappingResponse) => response,
        onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
          try {
            await queryFulfilled;
            // Invalidate field mapping cache to refetch latest data
            dispatch(crmApi.util.invalidateTags([]));
          } catch {}
        },
      }),
    }),
  });

export const {
  useExportCrmContactsMutation,
  usePushLeadsToHubSpotMutation,
  usePushContactToHubSpotMutation,
  useFetchCrmIntegrationsQuery,
  useLazyFetchCrmIntegrationsQuery,
  useFetchHubSpotStatusQuery,
  useInitHubSpotAuthMutation,
  // useConnectHubSpotMutation, // DEPRECATED - use useInitHubSpotAuthMutation instead
  useDisconnectHubSpotMutation,
  useHandleOAuthCallbackMutation,
  useFetchHubSpotSegmentsQuery,
  useFetchHubSpotContactPropertiesQuery,
  useCreateHubSpotSegmentMutation,
  useFetchHubSpotSequencesQuery,
  useFetchHubSpotContactsQuery,
  useEnrollContactsToSequenceMutation,
  useFetchHubSpotFieldMappingQuery,
  useUpdateHubSpotFieldMappingMutation,
} = crmApi;
export default crmApi;
