import backendApi from "@store/api/backend";

export interface AnalyticsOverall {
  total_leads_generated: { total: number; change: Change; channels: null };
  total_leads_unlocked: { total: number; change: Change; channels: null };
  channels: {
    linkedin: {
      message_sent: { total: number; change: Change; channels: null };
      reply_received: { total: number; change: Change; channels: null };
      connection_sent: { total: number; change: Change; channels: null };
    };
    email: {
      email_sent: { total: number; change: Change; channels: null };
      email_replied: { total: number; change: Change; channels: null };
    };
  };
}

export interface AccountsAnalytics {
  total_accounts: number;
  accounts: Array<{
    country_code: string;
    accounts: number;
    percentage: number;
  }>;
}

export interface TeamMember {
  name: string;
  photo_url: string | null;
  leads_unlocked: number;
  login_counts: number;
  network_contribution: number;
}

export interface CreditsAnalytics {
  plan: string;
  plan_start: string;
  plan_end: string;
  total_credits: number;
  credits_used: number;
  credits_remaining: number;
  usage: Array<{
    type: string;
    count: number;
    percentage: number;
  }>;
}

export interface LeadsAnalytics {
  total_leads: number;
  average: number;
  leads: Array<{
    date: string;
    count: number;
  }>;
}

export interface CampaignAnalytics {
  total_decision_makers: number;
  conversion: number;
  campaigns: Array<{
    name: string;
    decision_makers: number;
    reachouts: number;
    responses: number;
  }>;
}

export interface Change {
  value: number;
  percentage: number | null;
  is_positive: boolean;
}

export interface UnlocksAnalytics {
  total_unlocks: number;
  change_in_week: Change;
  unlocks: Array<{
    date: string;
    count: {
      total_unlocks: number;
      manual_unlocks: number;
      automated_unlocks: number;
    };
  }>;
}

export interface ReachoutsResponseTimeSeries {
  date: string;
  month?: string;
  week?: string;
  day?: string;
  reachouts: number;
  responses: number;
  response_rate: number;
}

export interface PlayReachoutsData {
  total_reachouts: number;
  total_responses: number;
  response_rate: number;
  time_series: ReachoutsResponseTimeSeries[];
}

export interface ReachoutsResponseAnalytics {
  total_reachouts: number;
  total_responses: number;
  overall_response_rate: number;
  filtered_by_plays: boolean;
  play_count: number;
  time_series: ReachoutsResponseTimeSeries[];
  by_play?: {
    [playId: string]: PlayReachoutsData;
  };
}

export interface LeadsQualificationTimeSeries {
  date: string;
  month?: string;
  week?: string;
  day?: string;
  total_leads: number;
  total_unlocked: number;
  qualification_rate: number;
}

export interface PlayLeadsQualificationData {
  total_leads: number;
  total_unlocked: number;
  qualification_rate: number;
  time_series: LeadsQualificationTimeSeries[];
}

export interface LeadsQualificationAnalytics {
  total_leads: number;
  total_unlocked: number;
  overall_qualification_rate: number;
  filtered_by_plays: boolean;
  play_count: number;
  time_series: LeadsQualificationTimeSeries[];
  by_play?: {
    [playId: string]: PlayLeadsQualificationData;
  };
}

const analyticsApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    getAnalyticsOverall: build.query<AnalyticsOverall, { companyId: string; duration: string }>({
      query: ({ companyId, duration: duration }) => `/v2/analytics/overall?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: AnalyticsOverall }) => response.data,
    }),

    getAccountsAnalytics: build.query<AccountsAnalytics, { companyId: string; duration: string }>({
      query: ({ companyId, duration }) => `/v1/analytics/accounts?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: AccountsAnalytics }) => response.data,
    }),

    getTeamPerformance: build.query<TeamMember[], { companyId: string; duration: string }>({
      query: ({ companyId, duration }) => `/v1/analytics/team?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: TeamMember[] }) => response.data,
    }),

    getCreditsAnalytics: build.query<CreditsAnalytics, { companyId: string; duration: string }>({
      query: ({ companyId, duration }) => `/v1/analytics/credits?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: CreditsAnalytics }) => response.data,
    }),

    getLeadsAnalytics: build.query<LeadsAnalytics, { companyId: string; duration: string }>({
      query: ({ companyId, duration }) => `/v1/analytics/leads?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: LeadsAnalytics }) => response.data,
    }),

    getCampaignAnalytics: build.query<CampaignAnalytics, { companyId: string; duration: string }>({
      query: ({ companyId, duration }) => `/v1/analytics/campaigns?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: CampaignAnalytics }) => response.data,
    }),

    getUnlocksAnalytics: build.query<UnlocksAnalytics, { companyId: string; duration: string }>({
      query: ({ companyId, duration: duration }) => `/v1/analytics/unlocks?company=${companyId}&duration=${duration}`,
      transformResponse: (response: { data: UnlocksAnalytics }) => response.data,
    }),

    getReachoutsResponseAnalytics: build.query<
      ReachoutsResponseAnalytics,
      { companyId: string; duration: string; playIds?: string[] }
    >({
      query: ({ companyId, duration, playIds }) => {
        let url = `/v1/analytics/reachouts-vs-response?company=${companyId}&duration=${duration}`;
        if (playIds && playIds.length > 0) {
          url += `&play_ids=${playIds.join(",")}`;
        }
        return url;
      },
      transformResponse: (response: { data: ReachoutsResponseAnalytics }) => response.data,
    }),

    getLeadsQualificationAnalytics: build.query<
      LeadsQualificationAnalytics,
      { companyId: string; duration: string; playIds?: string[] }
    >({
      query: ({ companyId, duration, playIds }) => {
        let url = `/v1/analytics/leads-vs-qualification?company=${companyId}&duration=${duration}`;
        if (playIds && playIds.length > 0) {
          url += `&play_ids=${playIds.join(",")}`;
        }
        return url;
      },
      transformResponse: (response: { data: LeadsQualificationAnalytics }) => response.data,
    }),
  }),
});

export const {
  useGetAnalyticsOverallQuery,
  useGetAccountsAnalyticsQuery,
  useGetTeamPerformanceQuery,
  useGetCreditsAnalyticsQuery,
  useGetLeadsAnalyticsQuery,
  useGetCampaignAnalyticsQuery,
  useGetUnlocksAnalyticsQuery,
  useGetReachoutsResponseAnalyticsQuery,
  useGetLeadsQualificationAnalyticsQuery,
} = analyticsApi;

export default analyticsApi;
