import backendApi from "@store/api/backend";

import { PLAN_TAG } from "@utils/constants/api-tags";

// Base interfaces
interface Company {
  id: string;
  collection: string;
}

interface PlanTemplate {
  id: string;
  collection: string;
}

interface Feature {
  type: string;
  enabled: boolean;
  limit: number;
  addon_price: number;
}

interface AddOn {
  feature: string;
  cost_per_unit: number;
  amount: number;
  taxes: number | null;
  discount: null;
  total_amount: number;
  currency: string;
  extra_limit: number;
  status: "purchased" | "free" | "expired";
  purchased_at: string;
  expiry_date: string | null;
}

interface PurchaseTransaction {
  id: string;
  collection: string;
}

// New interfaces for plan options
interface PlanCostDetails {
  total: number;
  price: number;
  tax: number;
}

interface PlanCostByCurrency {
  [currency: string]: PlanCostDetails;
}

interface PlanFeature {
  type: string;
  enabled: boolean;
  limit: number;
  addon_price: number;
}

interface PlanOption {
  plan: "starter" | "growth" | "professional" | "enterprise";
  billing_cycle: "monthly" | "quarterly" | "yearly";
  features: PlanFeature[];
  cost: PlanCostByCurrency;
}

type PlanOptionsResponse = {
  message: string;
  data: PlanOption[];
  metadata: null;
};

interface PlanData {
  id: string;
  company: Company;
  type: string;
  plan: PlanTemplate;
  mandate?: unknown | null; // Optional field for pilot plans
  features: Feature[];
  add_ons: AddOn[];
  credit_expired: unknown[];
  start_date: string;
  end_date: string | null; // Can be null in pilot trials
  is_trail_plan: boolean;
  is_active: boolean;
  purchase_txns: PurchaseTransaction[];
  created_at: string;
  updated_at: string;
  remaining_credits: number;
  cost: number;
  currency: string;
}

type PlanResponse = {
  message: string;
  data: PlanData;
  metadata: null;
};

type FetchPlanQueryParams = {
  companyId?: string;
};

const planApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [PLAN_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      // New endpoint: Get all plan options
      fetchPlanOptions: build.query<PlanOption[], void>({
        query: () => ({
          url: `/v1/plan`,
          method: "GET",
        }),
        providesTags: [PLAN_TAG],
        transformResponse: (res: PlanOptionsResponse) => res.data,
      }),

      // Updated endpoint: Get active plan (changed URL)
      fetchActivePlan: build.query<PlanData, FetchPlanQueryParams>({
        query: ({ companyId }) => ({
          url: `/v1/plan/active${companyId ? "?company=" + companyId : ""}`,
          method: "GET",
        }),
        providesTags: [PLAN_TAG],
        transformResponse: (res: PlanResponse) => res.data,
      }),
    }),
  });

export const {
  useFetchPlanOptionsQuery,
  useLazyFetchPlanOptionsQuery,
  useFetchActivePlanQuery,
  useLazyFetchActivePlanQuery,
} = planApi;

export default planApi;

// Export types for use in other components
export type {
  PlanData,
  Feature,
  AddOn,
  Company,
  PlanTemplate,
  PurchaseTransaction,
  PlanOption,
  PlanCostDetails,
  PlanCostByCurrency,
  PlanFeature,
};
