import { Company } from "@app/types";
import backendApi from "@app/store/api/backend";
import leadsApi from "./leads";
import { LEADS_TAG, TEAM_TAG } from "@utils/constants/api-tags";
import userApi from "./auth";

type TeamResponse = {
  message: string;
  data: TeamMember[];
};

type CompanyUpdateParams = {
  is_ripple_network_enabled: boolean;
  activeCompany?: Company;
};

type CompanyResponse = {
  data: Company[];
  message: string;
};

export type CompanyLeadTab =
  | "High-Intent Opportunities"
  | "Workforce Signals"
  | "Company Growth Signals"
  | "Event and Partnership Signals"
  | "Competitive Intelligence"
  | "Custom Triggers"
  | "Ideal Customer Activity";

type CompanyLeadTabResponse = {
  data: CompanyLeadTab[];
  message: string;
};

export type TeamMember = {
  id: string;
  name: string;
  email?: string;
  role: string;
  disabled: boolean;
  is_active: boolean;
  photo_url: string;
};

const companyApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [TEAM_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchTeam: build.query<TeamMember[], Company | undefined>({
        query: (activeCompany) => {
          if (activeCompany?.id) return `/v1/company/team?company=${activeCompany.id}`;
          return "/v1/company/team";
        },
        transformResponse: (response: TeamResponse) => response.data,

        providesTags: (_, __, activeCompany) => [
          {
            type: TEAM_TAG,
            id: activeCompany?.id,
          },
        ],
      }),
      fetchCompanies: build.query<Company[], void>({
        query: () => "/v1/company",
        transformResponse: (response: CompanyResponse) => response.data,
      }),
      updateCompany: build.mutation<void, CompanyUpdateParams>({
        query: ({ is_ripple_network_enabled }) => ({
          url: `/v1/company`,
          method: "PATCH",
          body: {
            is_ripple_network_enabled,
          },
        }),

        onQueryStarted: async (params, { dispatch, queryFulfilled }) => {
          try {
            await queryFulfilled;
            const activeCompany = params.activeCompany;
            dispatch(leadsApi.util.invalidateTags([{ type: LEADS_TAG, id: activeCompany?.id }]));
            dispatch(
              userApi.util.updateQueryData("fetchUser", undefined, (draft) => {
                draft.company.is_ripple_network_enabled = params.is_ripple_network_enabled;
              })
            );
          } catch (error) {
            console.error("Error updating company", JSON.stringify(error));
          }
        },
      }),
      fetchCompanyLeadTab: build.query<CompanyLeadTab[], { companyId: string }>({
        query: ({ companyId }) => `/v1/company/tabs?company=${companyId}`,
        transformResponse: (response: CompanyLeadTabResponse) => response.data,
      }),
    }),
  });

export const { useFetchTeamQuery, useFetchCompaniesQuery, useUpdateCompanyMutation, useFetchCompanyLeadTabQuery } =
  companyApi;

export default companyApi;
