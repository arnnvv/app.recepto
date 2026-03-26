import backendApi from "@app/store/api/backend";

export interface LinkedinAccount {
  id: number;
  emailAddress: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  activeCampaigns: number;
  authIsValid: boolean;
  isValidNavigator: boolean;
  isValidRecruiter: boolean;
}

export interface LinkedinAccountsResponse {
  message: string;
  data: {
    accounts: LinkedinAccount[];
    total_count: number;
  };
  metadata: unknown | null;
}

const LINKEDIN_ACCOUNTS_TAG = "LinkedinAccounts";

const linkedinAccountsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [LINKEDIN_ACCOUNTS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchLinkedinAccounts: build.query<LinkedinAccount[], { companyId: string }>({
        query: ({ companyId }) => `/v1/outreach/linkedin/accounts?${companyId ? `company=${companyId}` : ""}`,
        transformResponse: (response: LinkedinAccountsResponse) => response.data.accounts ?? [],
        providesTags: [LINKEDIN_ACCOUNTS_TAG],
      }),
    }),
  });

export const { useFetchLinkedinAccountsQuery } = linkedinAccountsApi;

export default linkedinAccountsApi;
