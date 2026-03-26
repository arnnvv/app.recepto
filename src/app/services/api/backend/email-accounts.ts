import backendApi from "@app/store/api/backend";

export interface EmailAccount {
  id: number;
  created_at: string;
  updated_at: string;
  user_id: number;
  from_name: string;
  from_email: string;
  minTimeToWaitInMins: number | null;
  user_name: string;
  password: string;
  smtp_host: string;
  smtp_port: number;
  smtp_port_type: string;
  max_email_per_day: number;
  different_reply_to_address: string | null;
  is_different_imap_account: boolean;
  imap_username: string | null;
  imap_password: string | null;
  imap_host: string;
  imap_port: number;
  imap_port_type: string;
  signature: string;
  custom_tracking_url: string;
  bcc: string;
  is_smtp_success: boolean;
  is_imap_success: boolean;
  smtp_failure_error: string | null;
  imap_failure_error: string | null;
  type: string;
  daily_sent_count: number;
  client_id: number;
  campaign_count: number;
  warmup_enabled: boolean;
  total_warmup_per_day: number | null;
  daily_rampup: number | null;
  reply_rate_percentage: number | null;
  warmup_details: unknown | null;
}

export interface EmailAccountsResponse {
  message: string;
  data: {
    accounts: EmailAccount[];
    total_count: number;
  };
  metadata: unknown | null;
}

export interface UpdateEmailAccountPayload {
  // Warmup fields
  warmup_enabled?: boolean;
  total_warmup_per_day?: number;
  daily_rampup?: number;
  reply_rate_percentage?: number;

  // Full account editable fields (all optional for PATCH)
  from_name?: string;
  from_email?: string;
  user_name?: string;
  password?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_port_type?: EncryptionType;
  max_email_per_day?: number;
  minTimeToWaitInMins?: number;
  is_different_imap_account?: boolean;
  imap_host?: string;
  imap_port?: number;
  imap_port_type?: EncryptionType;
  imap_username?: string | null;
  imap_password?: string | null;
}

export type EncryptionType = "SSL" | "TLS" | "None";

export interface CreateEmailAccountPayload {
  from_name: string;
  from_email: string;
  user_name: string;
  password: string;
  smtp_host: string;
  smtp_port: number;
  smtp_port_type: EncryptionType;
  max_email_per_day: number;
  minTimeToWaitInMins?: number;
  is_different_imap_account: boolean;
  imap_host: string;
  imap_port: number;
  imap_port_type: EncryptionType;
  imap_username?: string;
  imap_password?: string;
}

export interface WarmupSettingsPayload {
  warmup_enabled: boolean;
  total_warmup_per_day: number | null;
  daily_rampup: number | null;
  reply_rate_percentage: number | null;
}

export interface EmailConfig {
  only_work_email: boolean;
  cool_down_period: number;
}

export interface EmailConfigResponse {
  message: string;
  data: EmailConfig;
  metadata: unknown | null;
}

const EMAIL_ACCOUNTS_TAG = "EmailAccounts";

const emailAccountsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [EMAIL_ACCOUNTS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchEmailAccounts: build.query<EmailAccount[], { companyId: string }>({
        query: ({ companyId }) => `/v1/outreach/email/accounts?${companyId ? `company=${companyId}` : ""}`,
        transformResponse: (response: EmailAccountsResponse) => response.data.accounts,
        providesTags: [EMAIL_ACCOUNTS_TAG],
      }),
      updateEmailAccount: build.mutation<EmailAccount, { accountId: number; payload: UpdateEmailAccountPayload }>({
        query: ({ accountId, payload }) => ({
          url: `/v1/outreach/email/accounts/${accountId}`,
          method: "PATCH",
          body: payload,
        }),
        invalidatesTags: [EMAIL_ACCOUNTS_TAG],
      }),
      deleteEmailAccount: build.mutation<void, number>({
        query: (accountId) => ({
          url: `/v1/outreach/email/accounts/${accountId}`,
          method: "DELETE",
        }),
        invalidatesTags: [EMAIL_ACCOUNTS_TAG],
      }),
      createEmailAccount: build.mutation<EmailAccount, CreateEmailAccountPayload>({
        query: (payload) => ({
          url: "/v1/outreach/email/accounts",
          method: "POST",
          body: payload,
        }),
        invalidatesTags: [EMAIL_ACCOUNTS_TAG],
      }),
      activateEmailService: build.mutation<void, { companyId?: string }>({
        query: ({ companyId }) => ({
          url: `/v1/outreach/email/activate${companyId ? `?company=${companyId}` : ""}`,
          method: "POST",
        }),
      }),
      updateEmailWarmup: build.mutation<
        void,
        { accountId: number; company?: number | string; payload: WarmupSettingsPayload }
      >({
        query: ({ accountId, company, payload }) => ({
          url: `/v1/outreach/email/accounts/${accountId}/warmup`,
          method: "POST",
          params: { company },
          body: payload,
        }),
        invalidatesTags: [EMAIL_ACCOUNTS_TAG],
      }),
      fetchEmailConfig: build.query<EmailConfig, { companyId?: string }>({
        query: ({ companyId }) => `/v1/outreach/email/config${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: EmailConfigResponse) => response.data,
      }),
      updateEmailConfig: build.mutation<void, { companyId?: string; payload: EmailConfig }>({
        query: ({ companyId, payload }) => ({
          url: `/v1/outreach/email/config${companyId ? `?company=${companyId}` : ""}`,
          method: "POST",
          body: payload,
        }),
      }),
    }),
  });

export const {
  useFetchEmailAccountsQuery,
  useUpdateEmailAccountMutation,
  useDeleteEmailAccountMutation,
  useCreateEmailAccountMutation,
  useActivateEmailServiceMutation,
  useUpdateEmailWarmupMutation,
  useFetchEmailConfigQuery,
  useUpdateEmailConfigMutation,
} = emailAccountsApi;

export default emailAccountsApi;
