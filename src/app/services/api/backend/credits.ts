import backendApi from "@store/api/backend";
import { PLAN_TAG } from "@utils/constants/api-tags";
import { CREDITS_TAG, PAYMENT_METHODS_TAG } from "@utils/constants/api-tags";
// import companyApi from "./company";
import planApi from "./plan";
import { CreditEntry, CreditHistory } from "@app/types";
import { VALIDITY_ENUM } from "@utils/constants/enums";

type AddCreditsResponse = {
  message: string;
  data: { total_balance: number };
};

type CreditHistoryResponse = {
  message: string;
  data: CreditHistory[];
};

type ActiveCredits = {
  credit_entries: CreditEntry[];
  total_balance: number;
};

type ActiveCreditsResponse = {
  message: string;
  data: ActiveCredits;
};

type CreditsCost = {
  credits: number;
  currency: string;
  rate: number;
  amount: number;
  gst: number;
  total_amount: number;
  cost_per_credit: number;
};

type CreditsCostResponse = {
  message: string;
  data: CreditsCost;
};

type BuyPlanParams = {
  plan: string;
  currency: string;
};

type BuyPlanData = {
  order_id: string;
  customer_id: string;
  amount: number;
  gst: number;
};

type BuyPlanResponse = {
  message: string;
  data: BuyPlanData;
};

// Payment Methods Types
type PaymentMethod = {
  id: string;
  entity: string;
  name: string;
  last4: string;
  network: string;
  type: string;
  issuer: string;
  international: boolean;
  expiry_month: string;
  expiry_year: string;
  is_default: boolean;
  used_at: string;
  created_at: string;
  expired_at: string;
  mandate_id?: string; // Optional field for mandate support
  mandate_status?: "active" | "pending" | "failed" | "cancelled" | "expired"; // Optional mandate status
};

type PaymentMethodsResponse = {
  message: string;
  data: PaymentMethod[];
  metadata: null;
};

type AddPaymentMethodResponse = {
  message: string;
  data: {
    order_id: string;
    customer_id: string;
    amount: string;
  };
  metadata: null;
};

type FetchCreditsCostQueryParams = {
  credits: number;
  currency: string;
  days?: VALIDITY_ENUM;
};

const creditsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [CREDITS_TAG, PAYMENT_METHODS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      updateCredits: build.mutation<void, { credits: number }>({
        query: ({ credits }) => ({
          url: "/v1/credits/request",
          method: "POST",
          body: {
            credits,
          },
        }),
      }),
      fetchCreditHistory: build.query<CreditHistory[], { companyId?: string }>({
        query: ({ companyId }) => ({
          url: `/v1/credits/history${companyId ? "?company=" + companyId : ""}`,
          method: "GET",
        }),

        transformResponse: (res: CreditHistoryResponse) => res.data,
      }),
      fetchActiveCredits: build.query<ActiveCredits, { companyId: string | undefined }>({
        query: ({ companyId }) => ({
          url: `/v1/credits/active${companyId ? "?company=" + companyId : ""}`,
          method: "GET",
        }),

        transformResponse: (res: ActiveCreditsResponse) => res.data,
      }),
      addCredits: build.mutation<{ total_balance: number }, { credits: number; companyId: string; validity?: number }>({
        query: ({ credits, validity, companyId }) => ({
          url: `/v1/credits/free-credits?credits=${credits}&company=${companyId}${validity ? `&days=${validity}` : ""}`,
        }),
        transformResponse: (res: AddCreditsResponse) => res.data,

        onQueryStarted: async ({ companyId }, { dispatch, queryFulfilled }) => {
          try {
            await queryFulfilled;
            // Invalidate plan cache instead of updating company credits
            dispatch(planApi.util.invalidateTags([{ type: PLAN_TAG, id: companyId }]));

            // Also trigger a refetch of the active plan
            dispatch(planApi.endpoints.fetchActivePlan.initiate({ companyId }, { forceRefetch: true }));
          } catch (error) {
            console.error("Error updating plan data", JSON.stringify(error));
          }
        },
      }),
      fetchCreditsCost: build.query<CreditsCost, FetchCreditsCostQueryParams>({
        query: ({ credits, currency, days = 60 }) => ({
          url: "/v1/credits/cost" + `?credits=${credits}&currency=${currency}&days=${days}`,
          method: "GET",
        }),

        transformResponse: (res: CreditsCostResponse) => res.data,
      }),
      buyCredits: build.mutation<
        { orderId: string; gst: number; amount: number },
        { credits: number; currency: string; days: VALIDITY_ENUM }
      >({
        query: ({ credits, currency, days }) => ({
          url: "/v1/credits/buy",
          method: "POST",
          body: {
            credits,
            currency,
            days,
          },
        }),

        transformResponse: (res: { message: string; data: { order_id: string; gst: number; amount: number } }) => {
          return {
            orderId: res.data.order_id,
            gst: res.data.gst,
            amount: res.data.amount,
          };
        },
      }),

      buyPlan: build.mutation<BuyPlanData, BuyPlanParams>({
        query: ({ plan: planName, currency }) => ({
          url: "/v1/plan/buy",
          method: "POST",
          body: {
            plan: planName,
            currency,
          },
        }),

        transformResponse: (res: BuyPlanResponse) => {
          return res.data;
        },
      }),

      // Payment Methods endpoints
      fetchPaymentMethods: build.query<PaymentMethod[], void>({
        query: () => "/v1/payment-methods",
        transformResponse: (response: PaymentMethodsResponse) => response.data,
        providesTags: [PAYMENT_METHODS_TAG],
      }),

      addPaymentMethod: build.mutation<AddPaymentMethodResponse["data"], { currency: string }>({
        query: ({ currency }) => ({
          url: "/v1/payment-methods",
          method: "POST",
          body: { currency },
        }),
        transformResponse: (response: AddPaymentMethodResponse) => response.data,
        invalidatesTags: [PAYMENT_METHODS_TAG],
      }),

      deletePaymentMethod: build.mutation<void, { paymentMethodId: string }>({
        query: ({ paymentMethodId }) => ({
          url: "/v1/payment-methods",
          method: "DELETE",
          body: { method_id: paymentMethodId },
        }),
        invalidatesTags: [PAYMENT_METHODS_TAG],
      }),

      setDefaultPaymentMethod: build.mutation<void, { paymentMethodId: string }>({
        query: ({ paymentMethodId }) => ({
          url: "/v1/payment-methods",
          method: "PATCH",
          body: {
            method_id: paymentMethodId,
            is_default: true,
          },
        }),
        invalidatesTags: [PAYMENT_METHODS_TAG],
      }),
    }),
  });

export const {
  useUpdateCreditsMutation,
  useAddCreditsMutation,
  useFetchCreditHistoryQuery,
  useFetchActiveCreditsQuery,
  useLazyFetchActiveCreditsQuery,
  useFetchCreditsCostQuery,
  useLazyFetchCreditsCostQuery,
  useBuyCreditsMutation,
  useBuyPlanMutation,
  useFetchPaymentMethodsQuery,
  useAddPaymentMethodMutation,
  useDeletePaymentMethodMutation,
  useSetDefaultPaymentMethodMutation,
} = creditsApi;

// Export types for external use
export type { PaymentMethod, BuyPlanData };

export default creditsApi;
