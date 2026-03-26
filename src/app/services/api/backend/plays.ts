import { Plays, DetailedPlayConfiguration, CompanyPlayVolumeOut } from "@app/types/model";
import backendApi from "@store/api/backend";
import userApi from "./auth";

type PlayConfigurationUpdateBody = {
  company_play_id: string;
  steps: Array<{
    intent_id: string;
    parameters: Record<string, Array<{ key: string; value: unknown }>>;
  }>;
  play_persona_ids: string[];
  title: string;
  description: string;
  daily_unlock_count: number;
  qualifications_enabled: boolean;
  auto_enrich_phone: boolean;
};

type CreatePlayInstanceBody = {
  play_id: string;
  steps: Array<{
    intent_id: string;
    parameters: Record<string, Array<{ key: string; value: unknown }>>;
  }>;
  play_persona_ids: string[];
};

const playsApi = backendApi.enhanceEndpoints({ addTagTypes: ["Plays"] }).injectEndpoints({
  endpoints: (build) => ({
    getPlays: build.query<Plays[], { companyId: string }>({
      query: ({ companyId }) => `/v1/play/all${companyId ? "?company=" + companyId : ""}`,
      transformResponse: (response: { data: Plays[] }) => response.data,
      providesTags: ["Plays"],
    }),

    getCompanyPlays: build.query<Plays[], { companyId?: string; active?: boolean }>({
      query: ({ companyId, active }) => {
        const params = new URLSearchParams();
        if (companyId) params.append("company", companyId);

        if (active !== undefined) {
          params.append("active", active.toString());
        }
        return `/v1/play/company${params.toString() ? `?${params.toString()}` : ""}`;
      },
      transformResponse: (response: { message: string; data: Plays[]; metadata: null }) => response.data,
      providesTags: ["Plays"],
    }),

    // Get detailed play configuration by company play ID (with Intent Engines)
    getPlayConfigurationById: build.query<DetailedPlayConfiguration, { companyPlayId: string; companyId: string }>({
      query: ({ companyPlayId, companyId }) =>
        `/v1/play/company/${companyPlayId}${companyId ? `?company=${companyId}` : ""}`,
      transformResponse: (response: { message: string; data: DetailedPlayConfiguration; metadata: null }) =>
        response.data,
    }),

    // Get company play volume
    getCompanyPlayVolume: build.query<CompanyPlayVolumeOut, { companyPlayId: string; companyId: string }>({
      query: ({ companyPlayId, companyId }) =>
        `/v1/play/company/volume/${companyPlayId}${companyId ? `?company=${companyId}` : ""}`,
      transformResponse: (response: { message: string; data: CompanyPlayVolumeOut; metadata: null }) => response.data,
    }),

    // Get play template configuration (for creating new instances)
    getPlayTemplate: build.query<DetailedPlayConfiguration, string>({
      query: (playId) => `/v1/play/${playId}/configure`,
      transformResponse: (response: { message: string; data: DetailedPlayConfiguration; metadata: null }) =>
        response.data,
    }),

    // Create play instance
    createPlayInstance: build.mutation<
      { message: string; data: DetailedPlayConfiguration },
      {
        data: CreatePlayInstanceBody;
        companyId: string;
      }
    >({
      query: ({ companyId, data }) => ({
        url: `/v1/play/activate${companyId ? `?company=${companyId}` : ""}`,
        method: "POST",
        body: {
          play_id: data.play_id,
          steps: data.steps,
          play_persona_ids: data.play_persona_ids,
        },
      }),

      onQueryStarted: async ({ companyId, data }, { queryFulfilled, dispatch }) => {
        try {
          const { data: createPlayInstanceData } = await queryFulfilled;
          dispatch(
            playsApi.util.updateQueryData("getPlays", { companyId }, (draft: Plays[]) => {
              const playIndex = draft.findIndex((play) => play.id === data.play_id);
              if (playIndex !== -1) {
                draft[playIndex].instances.push({
                  id: createPlayInstanceData.data.id,
                  attached_persona_ids: data.play_persona_ids,
                  is_active: true,
                  title: createPlayInstanceData.data.title,
                  description: createPlayInstanceData.data.description,
                  volume: "",
                  template_mapped: false,
                  hypothesis: "",
                  qualifications_enabled: false,
                  photo_url: "",
                  auto_enrich_phone: false,
                  daily_unlock_count: createPlayInstanceData.data.daily_unlock_count ?? 0,
                  order: draft[playIndex].instances.length,
                });
              }
              return draft;
            })
          );
          const activeStates: [undefined, true] = [undefined, true];
          activeStates.forEach((activeState) =>
            dispatch(
              playsApi.util.updateQueryData("getCompanyPlays", { companyId, active: activeState }, (draft: Plays[]) => {
                const playIndex = draft.findIndex((play) => play.id === data.play_id);
                if (playIndex !== -1) {
                  draft[playIndex].instances.push({
                    id: createPlayInstanceData.data.id,
                    attached_persona_ids: data.play_persona_ids,
                    is_active: true,
                    title: createPlayInstanceData.data.title,
                    description: createPlayInstanceData.data.description,
                    volume: "",
                    hypothesis: createPlayInstanceData.data.hypothesis,
                    qualifications_enabled: false,
                    template_mapped: false,
                    auto_enrich_phone: false,
                    photo_url: "",
                    daily_unlock_count: createPlayInstanceData.data.daily_unlock_count ?? 0,
                    order: draft[playIndex].instances.length,
                  });
                }
                return draft;
              })
            )
          );
        } catch (error) {
          console.error("Error creating play instance:", error);
        }
      },
    }),

    // Update play configuration
    updatePlayConfiguration: build.mutation<void, { companyId: string; data: PlayConfigurationUpdateBody }>({
      query: ({ companyId, data }) => ({
        url: `/v1/play/company${companyId ? `?company=${companyId}` : ""}`,
        method: "PATCH",
        body: data,
      }),
      onQueryStarted: async ({ companyId, data }, { queryFulfilled, dispatch, getState }) => {
        const user = userApi.endpoints.fetchUser.select()(getState());
        const patchCompanyPlayDetails = dispatch(
          playsApi.util.updateQueryData(
            "getPlayConfigurationById",
            { companyPlayId: data.company_play_id, companyId },
            (draft: DetailedPlayConfiguration) => {
              if (draft) {
                draft.attached_persona_ids = data.play_persona_ids;
                if (data.title !== undefined) {
                  draft.title = data.title;
                }
                if (data.description !== undefined) {
                  draft.description = data.description;
                }
                if (data.daily_unlock_count !== undefined) {
                  draft.daily_unlock_count = data.daily_unlock_count;
                }
                data.steps.forEach((step, stepIndex) => {
                  if (draft.steps[stepIndex]) {
                    draft.steps[stepIndex].widgets.forEach((widget) => {
                      const stepParameters = step.parameters[widget.key];
                      if (stepParameters) {
                        widget.parameters.forEach((parameter, paramIndex) => {
                          if (stepParameters[paramIndex]) {
                            parameter.value = stepParameters[paramIndex].value;
                          }
                        });
                      }
                    });
                  }
                });
                const nowIso = new Date().toISOString();
                const updater = {
                  user_id: user.data?.id ?? "",
                  name: user.data?.name ?? "",
                  updated_at: nowIso,
                };
                const prior = draft.updated_by_users ?? [];
                draft.updated_by_users = [updater, ...prior.filter((u) => u.user_id !== updater.user_id)].slice(0, 3);
                draft.updated_at = nowIso;
              }
            }
          )
        );

        const patchAllCompanyPlays = dispatch(
          playsApi.util.updateQueryData("getPlays", { companyId }, (draft: Plays[]) => {
            const playIndex = draft.findIndex((play) =>
              play.instances.some((instance) => instance.id === data.company_play_id)
            );
            if (playIndex !== -1) {
              draft[playIndex].instances.forEach((instance) => {
                if (instance.id === data.company_play_id) {
                  instance.is_active = true;
                  instance.attached_persona_ids = data.play_persona_ids;
                  if (data.title !== undefined) {
                    instance.title = data.title;
                  }
                  if (data.description !== undefined) {
                    instance.description = data.description;
                  }
                  if (data.qualifications_enabled !== undefined) {
                    instance.qualifications_enabled = data.qualifications_enabled;
                  }
                  if (data.auto_enrich_phone !== undefined) {
                    instance.auto_enrich_phone = data.auto_enrich_phone;
                  }
                  if (data.daily_unlock_count !== undefined) {
                    instance.daily_unlock_count = data.daily_unlock_count;
                  }
                }
              });
            }
            return draft;
          })
        );

        const activeStates: [undefined, true] = [undefined, true];
        const patchCompanyPlay = activeStates.map((activeState) =>
          dispatch(
            playsApi.util.updateQueryData("getCompanyPlays", { companyId, active: activeState }, (draft: Plays[]) => {
              const playIndex = draft.findIndex((play) =>
                play.instances.some((instance) => instance.id === data.company_play_id)
              );
              if (playIndex !== -1) {
                draft[playIndex].instances.forEach((instance) => {
                  if (instance.id === data.company_play_id) {
                    instance.attached_persona_ids = data.play_persona_ids;
                    if (data.title !== undefined) {
                      instance.title = data.title;
                    }
                    if (data.description !== undefined) {
                      instance.description = data.description;
                    }
                    if (data.qualifications_enabled !== undefined) {
                      instance.qualifications_enabled = data.qualifications_enabled;
                    }
                    if (data.auto_enrich_phone !== undefined) {
                      (instance as Record<string, unknown>).auto_enrich_phone = data.auto_enrich_phone;
                    }
                    if (data.daily_unlock_count !== undefined) {
                      instance.daily_unlock_count = data.daily_unlock_count;
                    }
                  }
                });
              }
              return draft;
            })
          )
        );

        try {
          await queryFulfilled;
        } catch (_error) {
          // Undo all patch results if the mutation fails
          patchCompanyPlayDetails?.undo();
          patchAllCompanyPlays?.undo();
          patchCompanyPlay?.forEach((patchCompanyPlay) => patchCompanyPlay?.undo());
          console.error("Error updating play configuration:", _error);
        }
      },
    }),

    deactivatePlayInstance: build.mutation<void, { companyId: string; playInstanceId: string }>({
      query: ({ companyId, playInstanceId }) => ({
        url: `/v1/play/company/deactivate/${playInstanceId}${companyId ? `?company=${companyId}` : ""}`,
        method: "POST",
      }),
      onQueryStarted: async ({ companyId, playInstanceId }, { queryFulfilled, dispatch }) => {
        const patchPlays = dispatch(
          playsApi.util.updateQueryData("getPlays", { companyId }, (draft: Plays[]) => {
            const playIndex = draft.findIndex((play) =>
              play.instances.some((instance) => instance.id === playInstanceId)
            );
            if (playIndex !== -1) {
              draft[playIndex].instances.forEach((instance) => {
                if (instance.id === playInstanceId) {
                  instance.is_active = false;
                }
              });
            }
            return draft;
          })
        );

        const activeStates: [undefined, true] = [undefined, true];
        const patchCompanyPlays = activeStates.map((activeState) =>
          dispatch(
            playsApi.util.updateQueryData("getCompanyPlays", { companyId, active: activeState }, (draft: Plays[]) => {
              const playIndex = draft.findIndex((play) =>
                play.instances.some((instance) => instance.id === playInstanceId)
              );
              if (playIndex !== -1) {
                draft[playIndex].instances.forEach((instance) => {
                  if (instance.id === playInstanceId) {
                    instance.is_active = false;
                  }
                });
              }
              return draft;
            })
          )
        );

        try {
          await queryFulfilled;
        } catch (error) {
          patchPlays?.undo();
          patchCompanyPlays?.forEach((patchCompanyPlay) => patchCompanyPlay?.undo());
          console.error("Error deactivating play instance:", error);
        }
      },
    }),

    activatePlayInstance: build.mutation<void, { companyId: string; playInstanceId: string }>({
      query: ({ companyId, playInstanceId }) => ({
        url: `/v1/play/company/activate/${playInstanceId}${companyId ? `?company=${companyId}` : ""}`,
        method: "POST",
      }),
      onQueryStarted: async ({ companyId, playInstanceId }, { queryFulfilled, dispatch }) => {
        const patchPlays = dispatch(
          playsApi.util.updateQueryData("getPlays", { companyId }, (draft: Plays[]) => {
            const playIndex = draft.findIndex((play) =>
              play.instances.some((instance) => instance.id === playInstanceId)
            );
            if (playIndex !== -1) {
              draft[playIndex].instances.forEach((instance) => {
                if (instance.id === playInstanceId) {
                  instance.is_active = true;
                }
              });
            }
            return draft;
          })
        );

        const activeStates: [undefined, true] = [undefined, true];
        const patchCompanyPlays = activeStates.map((activeState) =>
          dispatch(
            playsApi.util.updateQueryData("getCompanyPlays", { companyId, active: activeState }, (draft: Plays[]) => {
              const playIndex = draft.findIndex((play) =>
                play.instances.some((instance) => instance.id === playInstanceId)
              );

              if (playIndex !== -1) {
                draft[playIndex].instances.forEach((instance) => {
                  if (instance.id === playInstanceId) {
                    instance.is_active = true;
                  }
                });
              }

              return draft;
            })
          )
        );

        try {
          await queryFulfilled;
        } catch (error) {
          patchPlays?.undo();
          patchCompanyPlays?.forEach((patchCompanyPlay) => patchCompanyPlay?.undo());
          console.error("Error activating play instance:", error);
        }
      },
    }),

    patchCompanyPlay: build.mutation<
      { message: string; data: unknown },
      {
        companyId: string;
        data: {
          company_play_id: string;
          title?: string;
          description?: string;
          qualifications_enabled?: boolean;
          daily_unlock_count?: number;
          auto_enrich_phone?: boolean;
        };
      }
    >({
      query: ({ companyId, data }) => ({
        url: `/v1/play/company${companyId ? `?company=${companyId}` : ""}`,
        method: "PATCH",
        body: data,
      }),
      onQueryStarted: async ({ companyId, data }, { queryFulfilled, dispatch }) => {
        // optimistic cache update - only update fields that are actually provided
        const patchPlays = dispatch(
          playsApi.util.updateQueryData("getPlays", { companyId }, (draft: Plays[]) => {
            const playIndex = draft.findIndex((p) => p.instances.some((i) => i.id === data.company_play_id));
            if (playIndex !== -1) {
              draft[playIndex].instances.forEach((instance) => {
                if (instance.id === data.company_play_id) {
                  if (data.qualifications_enabled !== undefined) {
                    instance.qualifications_enabled = data.qualifications_enabled;
                  }
                  if (data.title !== undefined) {
                    instance.title = data.title;
                  }
                  if (data.description !== undefined) {
                    instance.description = data.description;
                  }
                  if (data.auto_enrich_phone !== undefined) {
                    instance.auto_enrich_phone = data.auto_enrich_phone;
                  }
                  if (data.qualifications_enabled) {
                    instance.template_mapped = true;
                  }
                  // Preserve template_mapped and other fields - don't modify them
                }
              });
            }
            return draft;
          })
        );
        const activeStates: [undefined, true] = [undefined, true];
        const patchCompanyPlays = activeStates.map((active) =>
          dispatch(
            playsApi.util.updateQueryData("getCompanyPlays", { companyId, active }, (draft: Plays[]) => {
              const playIndex = draft.findIndex((p) => p.instances.some((i) => i.id === data.company_play_id));
              if (playIndex !== -1) {
                draft[playIndex].instances.forEach((i) => {
                  if (i.id === data.company_play_id) {
                    if (data.qualifications_enabled !== undefined) {
                      i.qualifications_enabled = data.qualifications_enabled;
                    }
                    if (data.title !== undefined) {
                      i.title = data.title;
                    }
                    if (data.description !== undefined) {
                      i.description = data.description;
                    }
                    if (data.auto_enrich_phone !== undefined) {
                      i.auto_enrich_phone = data.auto_enrich_phone;
                    }
                    if (data.qualifications_enabled) {
                      i.template_mapped = true;
                    }
                    // Preserve template_mapped and other fields - don't modify them
                  }
                });
              }
              return draft;
            })
          )
        );
        const patchPlayConfigurationById = dispatch(
          playsApi.util.updateQueryData(
            "getPlayConfigurationById",
            { companyPlayId: data.company_play_id, companyId },
            (draft: DetailedPlayConfiguration) => {
              if (draft) {
                if (data.daily_unlock_count !== undefined) {
                  draft.daily_unlock_count = data.daily_unlock_count;
                }
              }
              return draft;
            }
          )
        );
        try {
          await queryFulfilled;
        } catch (_e) {
          patchPlays?.undo();
          patchCompanyPlays?.forEach((p) => p?.undo());
          patchPlayConfigurationById?.undo();
        }
      },
    }),

    reorderCompanyPlay: build.mutation<
      void,
      { companyId: string; data: { company_play_id: string; new_order: number } }
    >({
      query: ({ companyId, data }) => ({
        url: `/v1/play/reorder${companyId ? `?company=${companyId}` : ""}`,
        method: "POST",
        body: data,
      }),
      onQueryStarted: async ({ companyId: _companyId }, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
          // Invalidate all Plays queries to ensure they refetch with new order
          dispatch(playsApi.util.invalidateTags(["Plays"]));
        } catch (error) {
          console.error("Error reordering play:", error);
        }
      },
    }),

    playSearch: build.mutation<Plays[], { companyId: string; query: string }>({
      query: ({ companyId, query }) => ({
        url: `/v1/play/search${companyId ? `?company=${companyId}` : ""}`,
        method: "POST",
        body: { query },
      }),
      transformResponse: (response: { message: string; data: Plays[]; metadata: null }) => response.data,
    }),
  }),
});

export const {
  useGetPlaysQuery,
  useGetCompanyPlaysQuery,
  useGetPlayConfigurationByIdQuery,
  useGetCompanyPlayVolumeQuery,
  useUpdatePlayConfigurationMutation,
  useCreatePlayInstanceMutation,
  useGetPlayTemplateQuery,
  useDeactivatePlayInstanceMutation,
  useActivatePlayInstanceMutation,
  usePatchCompanyPlayMutation,
  useReorderCompanyPlayMutation,
  usePlaySearchMutation,
} = playsApi;

export default playsApi;
