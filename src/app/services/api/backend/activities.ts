import backendApi from "@store/api/backend";
import { ActivitiesResponse } from "@app/types/model/base";
import { ACTIVITIES_TAG } from "@utils/constants/api-tags";

type GetActivitiesParams = {
  page?: number;
  limit?: number;
  type?: string[];
  category?: string[];
  companyId: string;
};

const activitiesApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [ACTIVITIES_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      getActivities: build.query<ActivitiesResponse, GetActivitiesParams>({
        query: ({ page = 1, limit = 20, type, category, companyId }) => {
          const params = new URLSearchParams();
          params.append("page", page.toString());
          params.append("limit", limit.toString());

          if (type?.length) {
            type.forEach((t: string) => params.append("type", t));
          }

          if (category?.length) {
            category.forEach((c: string) => params.append("category", c));
          }

          return {
            url: `/v1/activities${companyId ? "?company=" + companyId : ""}&${params.toString()}`,
            method: "GET",
          };
        },
        providesTags: [ACTIVITIES_TAG],
      }),

      getActivitiesWithFilters: build.query<ActivitiesResponse, GetActivitiesParams>({
        query: ({ page = 1, limit = 20, type, category, companyId }) => {
          const params = new URLSearchParams();
          params.append("page", page.toString());
          params.append("limit", limit.toString());

          if (type?.length) {
            type.forEach((t: string) => params.append("type", t));
          }

          if (category?.length) {
            category.forEach((c: string) => params.append("category", c));
          }

          return {
            url: `/v1/activities${companyId ? "?company=" + companyId : ""}?${params.toString()}`,
            method: "GET",
          };
        },
        providesTags: [ACTIVITIES_TAG],
      }),
    }),
  });

export const {
  useGetActivitiesQuery,
  useGetActivitiesWithFiltersQuery,
  useLazyGetActivitiesQuery,
  useLazyGetActivitiesWithFiltersQuery,
} = activitiesApi;

export default activitiesApi;
