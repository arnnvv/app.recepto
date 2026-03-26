import backendApi from "@app/store/api/backend";
import { BILLING_TAG } from "@utils/constants/api-tags";

export interface BillingData {
  name: string;
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  tax_id: string;
  recepient_emails: string[];
  billing_email?: string;
}

export interface BillingResponse {
  data: BillingData;
  message: string;
}

export interface UpdateBillingRequest extends Partial<BillingData> {}

export interface UpdateRecipientEmailsRequest {
  recepient_emails: string[];
  billing_email?: string;
}

const billingApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [BILLING_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchBillingData: build.query<BillingData, void>({
        query: () => "/v1/billing",
        transformResponse: (response: BillingResponse) => response.data,
        providesTags: [BILLING_TAG],
      }),
      updateBillingData: build.mutation<BillingData, UpdateBillingRequest>({
        query: (billingData) => ({
          url: "/v1/billing",
          method: "POST",
          body: billingData,
        }),
        transformResponse: (response: BillingResponse) => response.data,
        invalidatesTags: [BILLING_TAG],
      }),
      updateRecipientEmails: build.mutation<BillingData, UpdateRecipientEmailsRequest>({
        query: (recipientData) => ({
          url: "/v1/billing/recepient",
          method: "POST",
          body: recipientData,
        }),
        transformResponse: (response: BillingResponse) => response.data,
        invalidatesTags: [BILLING_TAG],
      }),
    }),
  });

export const { useFetchBillingDataQuery, useUpdateBillingDataMutation, useUpdateRecipientEmailsMutation } = billingApi;

export default billingApi;
