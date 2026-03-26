import backendApi from "@app/store/api/backend";
import { BlocklistAccount } from "@app/types";

type BlocklistAccountResponse = {
  data: Omit<BlocklistAccount, "is_active">[];
  message: string;
};

type BlocklistAccountAddResponse = {
  data: string;
  message: string;
  metadata: string;
};

const blocklistAccountsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: ["BlocklistAccounts"],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      getBlocklistAccounts: build.query<BlocklistAccount[], { companyId: string }>({
        query: ({ companyId }) => `/v1/company/blocked-account${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: BlocklistAccountResponse) => {
          const blocklistAccounts: BlocklistAccount[] = response.data.map((account) => ({
            ...account,
            is_active: true,
          }));
          return blocklistAccounts;
        },
        providesTags: ["BlocklistAccounts"],
      }),

      addBlocklistAccount: build.mutation<
        BlocklistAccountAddResponse,
        {
          blocklistAccounts: BlocklistAccount[];
          companyId: string;
        }
      >({
        queryFn: async ({ blocklistAccounts, companyId }, _, __, fetchBQ) => {
          const activeBlocklistAccounts = blocklistAccounts.filter((account) => account.is_active);
          const inactiveBlocklistAccounts = blocklistAccounts.filter((account) => !account.is_active);

          // Send active accounts one by one
          let lastResponse: { data: BlocklistAccountAddResponse } | null = null;
          for (const account of activeBlocklistAccounts) {
            lastResponse = (await fetchBQ({
              url: `/v1/company/blocked-account${companyId ? `?company=${companyId}` : ""}`,
              method: "POST",
              body: account,
            })) as { data: BlocklistAccountAddResponse };
          }

          // for the inactive blocklist accounts, send them one by one
          for (const account of inactiveBlocklistAccounts) {
            await fetchBQ({
              url: `/v1/company/blocked-account${companyId ? `?company=${companyId}` : ""}`,
              method: "POST",
              body: account,
            });
          }

          return (
            lastResponse || ({ data: { data: "", message: "", metadata: "" } } as { data: BlocklistAccountAddResponse })
          );
        },
        invalidatesTags: ["BlocklistAccounts"],
      }),
    }),
  });

export const { useGetBlocklistAccountsQuery, useAddBlocklistAccountMutation } = blocklistAccountsApi;
