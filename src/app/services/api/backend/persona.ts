import backendApi from "@/app/store/api/backend";
import { PersonaCreationPayload } from "@/types/persona-filters";

// API Response Types
export interface PersonaFilterParameter {
  key: string;
  value: unknown;
}

export interface PersonaICPFilter {
  id: string;
  title: string;
  description: string;
  widget_type: string;
  group: "organization_filter" | "person_filter" | "basic_info";
  widget_parameters: Record<string, unknown>;
  parameters_type: Array<{
    key: string;
    type: "int" | "float" | "string" | "list" | "boolean" | "str" | "bool" | "list[str]" | "date";
    options: unknown;
    hint: string;
    is_required: boolean | null;
  }>;
  required: boolean;
  readonly: boolean;
}

export interface PersonaFilter {
  id: string;
  group: string;
  key: string;
  title: string;
  description: string;
  widget_type: string;
  widget_parameters: Record<string, unknown>;
  parameters: PersonaFilterParameter[];
}

export interface Persona {
  id?: string;
  name: string;
  avatar_seed: string;
  description?: string;
  filters: PersonaFilter[];
  created_at?: string;
  updated_at?: string;
  leads_count?: number;
  status?: "active" | "draft" | "paused";
}

type FetchPersonasResponse = {
  message: string;
  data: Persona[];
  metadata?: unknown;
};

type CreatePersonaResponse = {
  message: string;
  data: Persona;
  metadata?: unknown;
};

type DeletePersonaResponse = {
  message: string;
  data: unknown;
};

type UpdatePersonaResponse = {
  message: string;
  data: Persona;
  metadata?: unknown;
};

const personaApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    // Fetch all personas
    fetchPersonas: build.query<Persona[], { companyId: string }>({
      query: ({ companyId }) => `/v1/persona${companyId ? `?company=${companyId}` : ""}`,
      transformResponse: (response: FetchPersonasResponse) => response.data,
    }),

    // Create a new persona
    createPersona: build.mutation<Persona, { companyId: string; payload: PersonaCreationPayload }>({
      query: ({ companyId, payload }) => ({
        url: `/v1/persona${companyId ? `?company=${companyId}` : ""}`,
        method: "POST",
        body: payload,
      }),
      transformResponse: (response: CreatePersonaResponse) => response.data,
      onQueryStarted: async ({ companyId }, { queryFulfilled, dispatch }) => {
        try {
          const { data: draftResponse } = await queryFulfilled;
          if (!companyId) return;
          dispatch(
            personaApi.util.updateQueryData("fetchPersonas", { companyId }, (draft: Persona[]) => {
              if (draft) {
                draft.push(draftResponse);
              }
              return draft;
            })
          );
        } catch (error) {
          console.error("Error creating persona:", error);
        }
      },
    }),

    // Update an existing persona
    updatePersona: build.mutation<Persona, { id: string; payload: Partial<PersonaCreationPayload>; companyId: string }>(
      {
        query: ({ id, payload, companyId }) => ({
          url: `/v1/persona/${id}${companyId ? `?company=${companyId}` : ""}`,
          method: "PUT",
          body: payload,
        }),
        transformResponse: (response: UpdatePersonaResponse) => response.data,
        onQueryStarted: async ({ companyId }, { queryFulfilled, dispatch }) => {
          try {
            const { data: draftResponse } = await queryFulfilled;
            if (!companyId) return;
            dispatch(
              personaApi.util.updateQueryData("fetchPersonas", { companyId }, (draft: Persona[]) => {
                if (draft) {
                  const personaIndex = draft.findIndex((persona: Persona) => persona.id === draftResponse.id);
                  if (personaIndex !== -1) {
                    draft[personaIndex] = draftResponse;
                  }
                }
                return draft;
              })
            );
          } catch (error) {
            console.error("Error updating persona:", error);
          }
        },
      }
    ),

    // Delete a persona
    deletePersona: build.mutation<void, { companyId: string; personaId: string }>({
      query: ({ companyId, personaId }) => ({
        url: `/v1/persona/${personaId}${companyId ? `?company=${companyId}` : ""}`,
        method: "DELETE",
      }),
      transformResponse: (response: DeletePersonaResponse) => response.data,
      onQueryStarted: async ({ companyId, personaId }, { queryFulfilled, dispatch }) => {
        const patchResult = dispatch(
          personaApi.util.updateQueryData("fetchPersonas", { companyId }, (draft: Persona[]) => {
            if (draft) {
              draft = draft.filter((persona: Persona) => persona.id !== personaId);
            }
            return draft;
          })
        );
        try {
          await queryFulfilled;
        } catch (_error) {
          patchResult?.undo();
          console.error("Error deleting persona:", error);
        }
      },
    }),
  }),
});

export const { useFetchPersonasQuery, useCreatePersonaMutation, useDeletePersonaMutation, useUpdatePersonaMutation } =
  personaApi;
