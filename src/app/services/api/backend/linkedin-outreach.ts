import backendApi from "@store/api/backend";

export interface GetLinkedInUserConnectionParams {
  outreach_config_id: string;
  FirstName: string;
  username: string;
}

export interface GetLinkedInUserConnectionResponse {
  message: string;
  data: {
    success: boolean;
    connection: unknown | null;
    message: string;
  };
  metadata?: unknown;
}

/** Normalized result for consumers: connected when backend returned a non-null connection. */
export interface GetLinkedInUserConnectionNormalized {
  connected: boolean;
}

const linkedinOutreachApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    getLinkedInUserConnection: build.query<GetLinkedInUserConnectionNormalized, GetLinkedInUserConnectionParams>({
      query: (body) => ({
        url: "/v1/outreach/linkedin/get-user-connection",
        method: "POST",
        body,
      }),
      transformResponse: (response: GetLinkedInUserConnectionResponse): GetLinkedInUserConnectionNormalized => ({
        connected: response.data?.connection != null,
      }),
    }),
  }),
});

export const { useGetLinkedInUserConnectionQuery, useLazyGetLinkedInUserConnectionQuery } = linkedinOutreachApi;
export default linkedinOutreachApi;
