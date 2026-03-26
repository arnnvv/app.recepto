import backendApi from "@/app/store/api/backend";
import { FilterField } from "@/types/persona-filters";

type PersonaFiltersResponse = {
  message: string;
  data: FilterField[];
  metadata: null | unknown;
};

const personaFiltersApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    // Fetch persona filter fields
    fetchPersonaFilters: build.query<FilterField[], void>({
      query: () => "/v1/persona/filters",
      transformResponse: (response: PersonaFiltersResponse) => response.data || [],
    }),
  }),
});

export const { useFetchPersonaFiltersQuery } = personaFiltersApi;
export default personaFiltersApi;
