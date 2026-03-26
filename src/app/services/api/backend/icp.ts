import backendApi from "@app/store/api/backend";
import { ICPProfile, ICPStats, ICP, ICPPaginationMetadata } from "@app/types";
import { updateICP } from "@app/store/slices/icp";
import { ICPSTATS_TAG } from "@utils/constants/api-tags";
import { AppState } from "@store";
import { parseQueryString } from "../utils";
import { ActionCreators } from "redux-undo";

type ICPProfileResponse = {
  data: Omit<ICPProfile, "is_active">[];
  message: string;
};

type ICPStatsResponse = {
  data: ICPStats;
  message: string;
};

type ICPBatch = {
  data: ICP[];
  page: number;
  metadata: ICPPaginationMetadata;
};

type ICPBatchResponse = {
  data: ICP[];
  message: string;
  metadata: ICPPaginationMetadata;
};

type ICPFetchParams = {
  companyId: string | null;
  page?: number;
  limit?: number;
  isSaved?: boolean;
};

type ICPAddProfile = {
  data: string;
  message: string;
  metadata: string;
};

const icpApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [ICPSTATS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      getIcpStats: build.query<ICPStats, { companyId: string }>({
        query: ({ companyId }) => `/v1/icp/stats${companyId ? "?company=" + companyId : ""}`,
        transformResponse: (response: ICPStatsResponse) => {
          return response.data;
        },
      }),

      getIcp: build.query<ICPBatch, ICPFetchParams>({
        query: ({ companyId, page, isSaved }) =>
          `/v1/icp/activity?company=${companyId}&page=${page}${isSaved ? `&is_saved=${isSaved}` : ""}`,
        transformResponse: (response: ICPBatchResponse, _, args) => {
          return {
            data: response.data,
            page: args.page ?? 1,
            metadata: response.metadata,
          };
        },
        keepUnusedDataFor: 180,
      }),

      updateIcpSaved: build.mutation<
        void,
        {
          icpId: string;
          isSaved: boolean;
          companyId: string | undefined;
          page?: number;
        }
      >({
        query: ({ icpId, isSaved }) => ({
          url: `/v1/icp/activity/${icpId}`,
          method: "PATCH",
          body: { is_saved: isSaved },
        }),
        onQueryStarted: async ({ icpId, isSaved, companyId }, { queryFulfilled, dispatch, getState }) => {
          const state = getState() as AppState;
          const allQueries = state[icpApi.reducerPath]?.queries || {};
          const icpCacheKeys = Object.keys(allQueries);
          const fetchIcpCacheArgs = parseQueryString<{
            companyId: string | null;
            page?: number;
            isSaved?: boolean;
          }>(icpCacheKeys, "getIcp");

          let savedIcp: ICP | null = null;

          const patchSaved = fetchIcpCacheArgs.filter((cachedArg) => {
            return cachedArg.companyId === companyId && cachedArg.isSaved === true;
          });

          const patchUnsaved = fetchIcpCacheArgs.filter((cachedArg) => {
            return cachedArg.companyId === companyId && cachedArg.isSaved === false;
          });

          let patchSavedIcpResult = [];
          let patchUnsavedIcpResult = [];
          if (isSaved) {
            patchUnsavedIcpResult = patchUnsaved.map((cachedArg) => {
              return dispatch(
                icpApi.util.updateQueryData("getIcp", cachedArg, (draft) => {
                  const index = draft.data.findIndex((l) => l.id === icpId);

                  if (index !== -1) {
                    savedIcp = JSON.parse(JSON.stringify(draft.data[index]));
                    draft.data[index].is_saved = isSaved;
                    return draft;
                  }
                })
              );
            });

            patchSavedIcpResult = patchSaved.map((cachedArg) => {
              return dispatch(
                icpApi.util.updateQueryData("getIcp", cachedArg, (draft) => {
                  const index = draft.data.findIndex((l) => l.id === icpId);
                  if (index === -1) {
                    const updatedIcp = {
                      ...savedIcp,
                      is_saved: isSaved,
                    } as ICP;

                    draft.data.unshift(updatedIcp);
                    return draft;
                  }
                })
              );
            });
          } else {
            patchUnsavedIcpResult = patchUnsaved.map((cachedArg) => {
              return dispatch(
                icpApi.util.updateQueryData("getIcp", cachedArg, (draft) => {
                  const index = draft.data.findIndex((l) => l.id === icpId);
                  if (index !== -1) {
                    savedIcp = JSON.parse(JSON.stringify(draft.data[index]));
                    draft.data[index].is_saved = isSaved;
                    return draft;
                  }
                })
              );
            });

            patchSavedIcpResult = patchSaved.map((cachedArg) => {
              return dispatch(
                icpApi.util.updateQueryData("getIcp", cachedArg, (draft) => {
                  const index = draft.data.findIndex((l) => l.id === icpId);
                  if (index !== -1) {
                    draft.data.splice(index, 1);
                    return draft;
                  }
                })
              );
            });
          }

          dispatch(
            updateICP({
              id: icpId,
              is_saved: isSaved,
            })
          );

          try {
            await queryFulfilled;
          } catch (error) {
            console.error(JSON.stringify(error));
            patchSavedIcpResult.forEach((result) => result?.undo());
            patchUnsavedIcpResult.forEach((result) => result?.undo());
            dispatch(ActionCreators.undo());
          }
        },
      }),

      getIcpProfile: build.query<ICPProfile[], { companyId: string }>({
        query: ({ companyId }) => `/v1/icp${companyId ? "?company=" + companyId : ""}`,
        transformResponse: (response: ICPProfileResponse) => {
          const icpProfile: ICPProfile[] = response.data.map((icp) => ({
            ...icp,
            is_active: true,
          }));
          return icpProfile;
        },
      }),

      addIcp: build.mutation<
        ICPAddProfile,
        {
          icp: ICPProfile[];
          currentProfile: number;
          companyId: string;
        }
      >({
        queryFn: async ({ icp }, _, __, fetchBQ) => {
          const activeIcp = icp.filter((icp) => icp.is_active);
          const inactiveIcp = icp.filter((icp) => !icp.is_active);
          const response = (await fetchBQ({
            url: `/v1/icp/add?overwrite=true`,
            method: "POST",
            body: activeIcp,
          })) as { data: ICPAddProfile };

          // for the incative icp and pass 1000 icp at a time
          for (let i = 0; i < inactiveIcp.length; i += 1000) {
            setTimeout(async () => {
              await fetchBQ({
                url: `/v1/icp/add`,
                method: "POST",
                body: inactiveIcp.slice(i, i + 1000),
              });
            }, 5000);
          }

          return response;
        },
        onQueryStarted: async ({ currentProfile, icp, companyId }, { queryFulfilled, dispatch }) => {
          const pacthResult = dispatch(
            icpApi.util.updateQueryData("getIcpStats", { companyId: companyId }, (draft) => {
              draft.profile.current_profile = currentProfile;
            })
          );
          const activeIcp = icp.filter((icp) => icp.is_active);
          const cachedActiveICP: ICPProfile[] = activeIcp.map((icp) => ({
            ...icp,
            photo_url: null,
          }));
          try {
            await queryFulfilled;
            dispatch(
              icpApi.util.upsertQueryEntries([
                {
                  endpointName: "getIcpProfile",
                  arg: { companyId: companyId },
                  value: cachedActiveICP,
                },
              ])
            );
          } catch (error) {
            pacthResult.undo();
            console.error(JSON.stringify(error));
          }
        },
      }),
    }),
  });

export const {
  useGetIcpQuery,
  useLazyGetIcpQuery,
  useGetIcpStatsQuery,
  useGetIcpProfileQuery,
  useAddIcpMutation,
  useUpdateIcpSavedMutation,
} = icpApi;
