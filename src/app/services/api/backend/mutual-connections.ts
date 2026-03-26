import backendApi from "@store/api/backend";

export interface MutualConnection {
  type: string;
  industry: string | null;
  id: string;
  name: string;
  member_urn: string;
  public_identifier: string;
  profile_url: string;
  public_profile_url: string;
  profile_picture_url: string;
  profile_picture_url_large: string;
  network_distance: string;
  location: string | null;
  headline: string | null;
  verified: boolean;
  shared_connections_count: number;
}

export interface MutualConnectionsResult {
  outreach_config_id: string;
  outreach_config_name: string;
  mutual_connections: MutualConnection[];
  error: string | null;
}

export interface GetMutualConnectionsByCompanyResponse {
  message: string;
  data: {
    success: boolean;
    linkedin_username: string;
    results: MutualConnectionsResult[];
    message: string;
  };
  metadata: null;
}

export interface GetMutualConnectionsByCompanyParams {
  linkedin_username: string;
}

const MUTUAL_CONNECTIONS_TAG = "MutualConnections";

/** Cache mutual connections for 30 min after last use; cleared when tab closes (in-memory). */
export const MUTUAL_CONNECTIONS_CACHE_SECONDS = 30 * 60;

/** ON-DEMAND only: call when user clicks "Find mutuals" in sidebar, NOT on lead open. */
const mutualConnectionsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [MUTUAL_CONNECTIONS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      getMutualConnectionsByCompany: build.query<
        GetMutualConnectionsByCompanyResponse["data"],
        GetMutualConnectionsByCompanyParams
      >({
        query: ({ linkedin_username }) => ({
          url: "/v1/outreach/linkedin/get-mutual-connections-by-company",
          method: "POST",
          body: { linkedin_username },
        }),
        transformResponse: (response: GetMutualConnectionsByCompanyResponse) => response.data,
        providesTags: (_result, _error, { linkedin_username }) => [
          { type: MUTUAL_CONNECTIONS_TAG, id: linkedin_username },
        ],
        keepUnusedDataFor: MUTUAL_CONNECTIONS_CACHE_SECONDS,
      }),
    }),
  });

export const { useGetMutualConnectionsByCompanyQuery, useLazyGetMutualConnectionsByCompanyQuery } =
  mutualConnectionsApi;
export default mutualConnectionsApi;
