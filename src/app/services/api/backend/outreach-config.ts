import backendApi from "@app/store/api/backend";
import { OUTREACH_CONFIG_ASSIGN_TO_PLAY_TAG } from "@utils/constants/api-tags";

export interface OutreachConfig {
  id: string;
  name: string;
  company_id: string;
  created_at: string;
  updated_at: string;
  unipile_email_count?: number;
  linkedin_connected?: boolean;
  linkedin_daily_limits?: Record<string, unknown>;
  linkedin_usage_today?: Record<string, number>;
  linkedin_profile_picture_url_large?: string | null;
}

export interface OutreachConfigsResponse {
  message: string;
  data: {
    outreach_config_ids: string[];
    outreach_configs: OutreachConfig[];
  };
  metadata: unknown | null;
}

export interface CreateOutreachConfigPayload {
  name: string;
  companyId?: string;
}

export interface CreateOutreachConfigResponse {
  message: string;
  data: OutreachConfig;
  metadata: unknown | null;
}

export interface ConnectEmailPayload {
  outreach_config_id: string;
  id: string | null;
  from_name: string;
  from_email: string;
  user_name: string;
  password: string;
  smtp_host: string;
  smtp_port: number;
  imap_host: string;
  imap_port: number;
  max_email_per_day: number;
  custom_tracking_url: string;
  bcc: string;
  signature: string;
  warmup_enabled: boolean;
  total_warmup_per_day: number | null;
  daily_rampup: number | null;
  reply_rate_percentage: number | null;
  client_id: number | null;
}

export interface ConnectEmailResponse {
  message: string;
  data: {
    ok: boolean;
    message: string;
    emailAccountId: number;
    warmupKey: string;
  };
  metadata: unknown | null;
}

export interface ConnectEmailUnipilePayload {
  outreach_config_id: string;
  provider: "MAIL";
  imap_user: string;
  smtp_user: string;
  imap_password: string;
  smtp_password: string;
  imap_host: string;
  smtp_host: string;
  imap_port: number;
  smtp_port: number;
  imap_encryption: string;
  signature?: string;
  signature_image?: string;
}

export interface ConnectEmailUnipileResponse {
  message: string;
  data: unknown;
  metadata: unknown | null;
}

export interface UnipileSignaturePayload {
  outreach_config_id: string;
  from_email: string;
  signature: string;
  signature_image?: string;
}

export interface ConnectLinkedinPayload {
  outreach_config_id: string;
  linkedin_username: string;
  linkedin_password: string;
  country_code: string;
  totp_secret: string;
}

export interface ConnectLinkedinCheckpointResponse {
  object: "Checkpoint";
  checkpoint: {
    type: "OTP";
    source: string | null;
  };
  account_id: string;
}

export interface ConnectLinkedinAccountCreatedResponse {
  object: "AccountCreated";
  account_id: string;
}

export type ConnectLinkedinResponse = ConnectLinkedinCheckpointResponse | ConnectLinkedinAccountCreatedResponse;

export interface LinkedinCheckpointPayload {
  outreach_config_id: string;
  code: string;
}

export interface LinkedinAccountInfo {
  id: string;
  name: string;
  inmail_credits?: number | null;
}

export interface OutreachConfigEmailItem {
  email: string;
  signature?: string;
  signature_image?: string;
}

export interface OutreachConfigAccountsResponse {
  message: string;
  data: {
    outreach_config_id: string;
    emails: OutreachConfigEmailItem[];
    linkedin_accounts: LinkedinAccountInfo[];
  };
  metadata: unknown | null;
}

export interface EmailAccountStatus {
  id: number;
  created_at: string;
  updated_at: string;
  user_id: number;
  from_name: string;
  from_email: string;
  username: string;
  smtp_host: string;
  smtp_port: number;
  smtp_port_type: string;
  message_per_day: number;
  different_reply_to_address: string | null;
  is_different_imap_account: boolean;
  imap_username: string | null;
  is_suspended: boolean;
  imap_password: string | null;
  imap_host: string;
  imap_port: number;
  imap_port_type: string;
  signature: string;
  custom_tracking_domain: string;
  bcc_email: string;
  is_smtp_success: boolean;
  is_imap_success: boolean;
  smtp_failure_error: string | null;
  imap_failure_error: string | null;
  type: string;
  daily_sent_count: number;
  client_id: number;
  use_whitelabel_credentials: boolean;
  warmup_details: unknown;
}

/** Shape of each account's status as returned by GET /v1/outreach-config/email/status */
export interface EmailAccountStatusApiStatus {
  id?: string;
  name?: string;
  type?: string;
  sources?: Array<{ id?: string; status?: string }>;
  daily_sent_count?: number;
  message_per_day?: number;
  warmup_details?: EmailAccountStatus["warmup_details"];
}

export interface EmailAccountStatusItem {
  email_account_id: string;
  from_email: string;
  status: EmailAccountStatus | EmailAccountStatusApiStatus;
}

export interface EmailAccountStatusItemFromApi {
  email_account_id: string;
  from_email: string;
  status: EmailAccountStatusApiStatus;
}

export interface EmailAccountStatusResponse {
  message: string;
  data: {
    outreach_config_id: string;
    email_accounts: EmailAccountStatusItemFromApi[];
  };
  metadata: unknown | null;
}

export interface LinkedinStatusResponse {
  message: string;
  data: {
    status: string;
    message: string;
    linkedin_account_id: string;
    linkedin_name: string;
    premium_status: "standard" | "sales_navigator" | "premium";
    inmail_credits?: number | null;
  };
  metadata: unknown | null;
}

const OUTREACH_CONFIG_TAG = "OutreachConfig";
const EMAIL_ACCOUNTS_TAG = "EmailAccounts";
const LINKEDIN_ACCOUNTS_TAG = "LinkedinAccounts";

const outreachConfigApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [OUTREACH_CONFIG_TAG, EMAIL_ACCOUNTS_TAG, LINKEDIN_ACCOUNTS_TAG, OUTREACH_CONFIG_ASSIGN_TO_PLAY_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchOutreachConfigs: build.query<OutreachConfig[], { companyId?: string } | undefined>({
        query: (params) => {
          const companyId = params?.companyId;
          const url = companyId ? `/v1/outreach-config/users?company=${companyId}` : "/v1/outreach-config/users";
          return {
            url,
            method: "GET",
          };
        },
        transformResponse: (response: OutreachConfigsResponse) => response.data.outreach_configs,
        providesTags: [OUTREACH_CONFIG_TAG],
      }),
      createOutreachConfig: build.mutation<OutreachConfig, CreateOutreachConfigPayload>({
        query: (payload) => {
          const { companyId, ...body } = payload;
          const url = companyId ? `/v1/outreach-config/?company=${companyId}` : "/v1/outreach-config/";
          return {
            url,
            method: "POST",
            body,
          };
        },
        transformResponse: (response: CreateOutreachConfigResponse) => response.data,
        invalidatesTags: [OUTREACH_CONFIG_TAG],
      }),
      connectEmailToConfig: build.mutation<ConnectEmailResponse["data"], ConnectEmailPayload>({
        query: (payload) => ({
          url: "/v1/outreach-config/email/connect",
          method: "POST",
          body: payload,
        }),
        transformResponse: (response: ConnectEmailResponse) => response.data,
        invalidatesTags: [OUTREACH_CONFIG_TAG, EMAIL_ACCOUNTS_TAG],
      }),
      connectEmailUnipile: build.mutation<ConnectEmailUnipileResponse["data"], ConnectEmailUnipilePayload>({
        query: (payload) => ({
          url: "/v1/outreach-config/email/connect",
          method: "POST",
          body: payload,
        }),
        transformResponse: (response: ConnectEmailUnipileResponse) => response.data,
        invalidatesTags: [OUTREACH_CONFIG_TAG, EMAIL_ACCOUNTS_TAG],
      }),
      setUnipileSignature: build.mutation<unknown, UnipileSignaturePayload>({
        query: (payload) => ({
          url: "/v1/outreach-config/email/signature",
          method: "PATCH",
          body: payload,
        }),
        invalidatesTags: [OUTREACH_CONFIG_TAG, EMAIL_ACCOUNTS_TAG],
      }),
      connectLinkedinToConfig: build.mutation<ConnectLinkedinResponse, ConnectLinkedinPayload>({
        query: (payload) => ({
          url: "/linkedin/connect",
          method: "POST",
          body: payload,
          timeout: 60_000, // Allow up to 60s — backend may take 30s+ to connect LinkedIn
        }),
        invalidatesTags: [OUTREACH_CONFIG_TAG, LINKEDIN_ACCOUNTS_TAG],
      }),
      // Not used in current flow — OTP verification step removed from UI
      // submitLinkedinCheckpoint: build.mutation<ConnectLinkedinAccountCreatedResponse, LinkedinCheckpointPayload>({
      //   query: (payload) => ({
      //     url: "/linkedin/checkpoint",
      //     method: "POST",
      //     body: payload,
      //   }),
      //   invalidatesTags: [OUTREACH_CONFIG_TAG, LINKEDIN_ACCOUNTS_TAG],
      // }),
      fetchOutreachConfigAccounts: build.query<OutreachConfigAccountsResponse["data"], string>({
        query: (outreachConfigId) => ({
          url: `/v1/outreach-config/accounts/${outreachConfigId}`,
          method: "GET",
        }),
        transformResponse: (response: OutreachConfigAccountsResponse) => {
          const data = response.data;
          const rawEmails = data.emails ?? [];
          const emails: OutreachConfigEmailItem[] = rawEmails.map((item) =>
            typeof item === "string" ? { email: item } : item
          );
          return { ...data, emails };
        },
        providesTags: (_result, _error, outreachConfigId) => [
          { type: OUTREACH_CONFIG_TAG, id: outreachConfigId },
          EMAIL_ACCOUNTS_TAG,
        ],
      }),
      fetchEmailAccountStatus: build.query<EmailAccountStatusResponse["data"], string>({
        query: (outreachConfigId) => ({
          url: `/v1/outreach-config/email/status/${outreachConfigId}`,
          method: "GET",
        }),
        transformResponse: (response: EmailAccountStatusResponse) => response.data,
        providesTags: (_result, _error, outreachConfigId) => [
          { type: OUTREACH_CONFIG_TAG, id: outreachConfigId },
          EMAIL_ACCOUNTS_TAG,
        ],
        keepUnusedDataFor: 300,
      }),
      fetchLinkedinStatus: build.query<LinkedinStatusResponse["data"], string>({
        query: (outreachConfigId) => ({
          url: `/linkedin/check-status/${outreachConfigId}`,
          method: "GET",
        }),
        transformResponse: (response: LinkedinStatusResponse) => response.data,
        providesTags: (_result, _error, outreachConfigId) => [
          { type: OUTREACH_CONFIG_TAG, id: outreachConfigId },
          LINKEDIN_ACCOUNTS_TAG,
        ],
        keepUnusedDataFor: 300,
      }),
      fetchOutreachConfigAssignToPlay: build.query<OutreachConfig[], { companyId?: string; playId: string }>({
        query: ({ companyId, playId }) =>
          `/v1/play-outreach-configs/${playId}${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: {
          message: string;
          data: { outreach_configs: OutreachConfig[] };
          metadata: unknown;
        }) => response.data.outreach_configs,
        providesTags: (_result, _error, { playId }) => [{ type: OUTREACH_CONFIG_ASSIGN_TO_PLAY_TAG, id: playId }],
      }),
    }),
  });

export const {
  useFetchOutreachConfigsQuery,
  useCreateOutreachConfigMutation,
  useConnectEmailToConfigMutation,
  useConnectEmailUnipileMutation,
  useSetUnipileSignatureMutation,
  useConnectLinkedinToConfigMutation,
  // useSubmitLinkedinCheckpointMutation, // Not used — OTP step removed from UI
  useFetchOutreachConfigAccountsQuery,
  useLazyFetchOutreachConfigAccountsQuery,
  useFetchEmailAccountStatusQuery,
  useLazyFetchEmailAccountStatusQuery,
  useFetchLinkedinStatusQuery,
  useLazyFetchLinkedinStatusQuery,
  useFetchOutreachConfigAssignToPlayQuery,
} = outreachConfigApi;

export default outreachConfigApi;
