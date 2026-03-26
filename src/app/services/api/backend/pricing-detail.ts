import cmsApi from "@store/api/cms";

type Point = {
  id: number;
  point: string;
};

type Section = {
  id: number;
  title: string;
  points: Point[];
};

type PricingDetail = {
  id: number;
  documentId: string;
  plan: string;
  price: string;
  billingCycle: string;
  description: string;
  buttonText: string;
  section: Section[];
};

type PricingDetails = PricingDetail[];

type PricingDetailsResponse = {
  data: PricingDetail[];
};

const pricingDetailsApi = cmsApi.injectEndpoints({
  endpoints: (build) => ({
    getPricingDetails: build.query<PricingDetail[], void>({
      query: () => "/api/pricings?populate[section][populate][points]=*",
      transformResponse: (response: PricingDetailsResponse) => response.data,
    }),
  }),
});

export const { useLazyGetPricingDetailsQuery, useGetPricingDetailsQuery } = pricingDetailsApi;
export type { PricingDetail, PricingDetails, Section, Point };
