import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  PenLine,
  Plus,
  Send,
  ShieldCheck,
} from "lucide-react";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import MailIcon from "@assets/icons/social/mail.png";
import LinkedinIcon from "@assets/icons/social/linkedin.png";
import {
  useFetchOutreachConfigsQuery,
  useFetchOutreachConfigAccountsQuery,
  useFetchEmailAccountStatusQuery,
  useFetchLinkedinStatusQuery,
  EmailAccountStatusApiStatus,
  OutreachConfig,
} from "@app/services/api/backend";
import Button from "@app/components/Button";
import Avatar from "@app/components/Avatar";
import ContentShimmer from "@app/components/ContentShimmer";
import { mergeModuleClasses } from "@utils/classes/className";
import type { OutreachConfigEmailItem } from "@app/services/api/backend/outreach-config";
import { ConnectMailboxModal } from "@features/pages/Settings/EmailAccounts/components";
import AddLinkedinAccountModal from "@features/pages/Settings/LinkedinAccounts/components/AddLinkedinAccountModal";
import EmailSignatureDialog from "@features/pages/LeadSideBar/components/SidebarContent/SenderAccounts/components/EmailSignatureDialog";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useAppSelector } from "@app/store";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import Styles from "./index.module.scss";

type StatusTone = "default" | "success" | "warning" | "error" | "brand" | "premium" | "salesNavigator";
type LinkedinUsageMetricId = "connectionsSent" | "connectionsAccepted" | "linkedinMessagesSent" | "inmailsSent";

interface LinkedinUsageMetricDefinition {
  id: LinkedinUsageMetricId;
  label: string;
  badgeLabel: string;
  usageKeys: string[];
  limitKeys: string[];
  tone: StatusTone;
}

interface LinkedinUsageMetric {
  id: LinkedinUsageMetricId;
  label: string;
  badgeLabel: string;
  usedToday: number | null;
  dailyLimit: number | null;
  tone: StatusTone;
}

const isOutreachConfigEmailItem = (item: string | OutreachConfigEmailItem): item is OutreachConfigEmailItem =>
  typeof item !== "string";

const isNumberRecord = (value: unknown): value is Record<string, number> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getWarmupLabel = (status?: string) => {
  if (!status) {
    return "Warmup not configured";
  }

  return status === "ACTIVE" ? "Warmup active" : "Warmup paused";
};

const getWarmupTone = (status?: string): StatusTone => {
  if (!status) {
    return "default";
  }

  return status === "ACTIVE" ? "success" : "warning";
};

const formatWarmupReputation = (value?: string | number | null) => {
  if (value === undefined || value === null || value === "") {
    return "Not available";
  }

  const reputationText = String(value);
  const numericValue = Number.parseInt(reputationText.replace(/[^0-9]/g, ""), 10);
  return Number.isNaN(numericValue) ? reputationText : `${numericValue}%`;
};

const getLinkedinPlan = (premiumStatus?: string | null) => {
  if (premiumStatus === "sales_navigator") {
    return {
      label: "Sales Navigator",
      tone: "salesNavigator" as const,
    };
  }

  if (premiumStatus === "premium") {
    return {
      label: "Premium",
      tone: "premium" as const,
    };
  }

  return {
    label: "Standard",
    tone: "default" as const,
  };
};

const pluralize = (count: number, singular: string, plural: string) => (count === 1 ? singular : plural);

const normalizeIdentityValue = (value?: string | null) => value?.trim().toLowerCase() ?? "";

const getIdentityLines = (primaryValue?: string | null, secondaryValue?: string | null, fallback = "Unknown") => {
  const primary = primaryValue?.trim();
  const secondary = secondaryValue?.trim();

  if (!primary && !secondary) {
    return { title: fallback, subtitle: null };
  }

  if (!primary) {
    return { title: secondary ?? fallback, subtitle: null };
  }

  if (!secondary || normalizeIdentityValue(primary) === normalizeIdentityValue(secondary)) {
    return { title: primary, subtitle: null };
  }

  return { title: primary, subtitle: secondary };
};

const linkedinUsageMetricDefinitions: LinkedinUsageMetricDefinition[] = [
  {
    id: "connectionsSent",
    label: "Connections sent",
    badgeLabel: "Connections",
    usageKeys: ["connection_request", "connection_requests", "connections_sent", "connection_sent"],
    limitKeys: ["connection_request", "connection_requests", "connections_sent", "connection_sent"],
    tone: "brand",
  },
  {
    id: "connectionsAccepted",
    label: "Connections accepted",
    badgeLabel: "Accepted",
    usageKeys: ["connection_accepted", "connections_accepted", "accepted_connections", "connection_accept"],
    limitKeys: ["connection_accepted", "connections_accepted", "accepted_connections", "connection_accept"],
    tone: "success",
  },
  {
    id: "linkedinMessagesSent",
    label: "LinkedIn messages sent",
    badgeLabel: "Messages",
    usageKeys: [
      "linkedin_message",
      "linkedin_messages",
      "messages_sent",
      "linkedin_message_sent",
      "message_sent",
      "messages",
    ],
    limitKeys: [
      "linkedin_message",
      "linkedin_messages",
      "messages_sent",
      "linkedin_message_sent",
      "message_sent",
      "messages",
    ],
    tone: "salesNavigator",
  },
  {
    id: "inmailsSent",
    label: "InMails sent",
    badgeLabel: "InMails",
    usageKeys: ["linkedin_inmail", "linkedin_inmails", "inmails_sent", "inmail_sent", "inmails", "inmail"],
    limitKeys: ["linkedin_inmail", "linkedin_inmails", "inmails_sent", "inmail_sent", "inmails", "inmail"],
    tone: "premium",
  },
];

const getFirstNumericMetricValue = (
  record: Record<string, unknown> | Record<string, number> | undefined,
  keys: string[]
) => {
  if (!record) {
    return null;
  }

  for (const key of keys) {
    const value = record[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  return null;
};

const formatDailyUsageValue = (usedToday: number | null, dailyLimit: number | null) => {
  if (usedToday !== null && dailyLimit !== null) {
    return `${usedToday}/${dailyLimit}`;
  }

  if (usedToday !== null) {
    return usedToday.toLocaleString();
  }

  if (dailyLimit !== null) {
    return dailyLimit.toLocaleString();
  }

  return "N/A";
};

const getDailyUsageCaption = (usedToday: number | null, dailyLimit: number | null) => {
  if (usedToday !== null && dailyLimit !== null) {
    return "Used today / daily limit";
  }

  if (usedToday !== null) {
    return "Used today";
  }

  if (dailyLimit !== null) {
    return "Daily limit";
  }

  return "Usage data unavailable";
};

const ProfileDetail: React.FC = () => {
  const navigate = useNavigate();
  const { profileSlug } = useParams<{ profileSlug: string }>();
  const profileId = profileSlug;
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [showAddLinkedinModal, setShowAddLinkedinModal] = useState(false);
  const [signatureDialogEmail, setSignatureDialogEmail] = useState<string | null>(null);
  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: outreachConfigs = [], isLoading: isConfigsLoading } = useFetchOutreachConfigsQuery({
    companyId: activeCompany?.id,
  });

  const globalConfig = useMemo(
    () => (profileId ? outreachConfigs.find((config: OutreachConfig) => config.id === profileId) : undefined),
    [profileId, outreachConfigs]
  );

  const {
    data: accountsData,
    isLoading: isAccountsLoading,
    isError: isAccountsError,
  } = useFetchOutreachConfigAccountsQuery(profileId || "", {
    skip: !profileId,
  });

  const { data: emailStatusData, isLoading: isEmailStatusLoading } = useFetchEmailAccountStatusQuery(profileId || "", {
    skip: !profileId,
  });

  const { data: linkedinStatusData, isLoading: isLinkedinStatusLoading } = useFetchLinkedinStatusQuery(
    profileId || "",
    {
      skip: !profileId,
    }
  );

  const signatureByEmail = useMemo(() => {
    const emails = accountsData?.emails ?? [];
    const signatureMap: Record<string, { signature?: string; signature_image?: string }> = {};

    for (const item of emails) {
      if (!isOutreachConfigEmailItem(item)) {
        continue;
      }

      if (item.email && (item.signature || item.signature_image)) {
        signatureMap[item.email] = {
          signature: item.signature ?? "",
          signature_image: item.signature_image,
        };
      }
    }

    return signatureMap;
  }, [accountsData?.emails]);

  const profile = useMemo(() => {
    if (!profileId) {
      return undefined;
    }

    let config = outreachConfigs.find((item: OutreachConfig) => item.id === profileId);

    if (!config && accountsData) {
      config = {
        id: accountsData.outreach_config_id,
        name: "Loading…",
        company_id: "",
        created_at: "",
        updated_at: "",
      };
    }

    if (!config) {
      return undefined;
    }

    const emails = accountsData?.emails || [];
    const linkedinAccounts = accountsData?.linkedin_accounts || [];
    const rawEmailAccounts = emailStatusData?.email_accounts || [];

    const emailAccounts = rawEmailAccounts.map((item) => {
      const status: EmailAccountStatusApiStatus = item.status;
      const sources = status?.sources ?? [];
      const allSourcesOk = sources.length > 0 && sources.every((source) => source.status === "OK");

      return {
        id: status?.id ?? item.email_account_id,
        from_email: item.from_email,
        from_name: status?.name ?? item.from_email,
        type: status?.type ?? "N/A",
        message_per_day: status?.message_per_day ?? 0,
        daily_sent_count: status?.daily_sent_count ?? 0,
        warmup_details: status?.warmup_details,
        is_smtp_success: allSourcesOk,
        is_imap_success: allSourcesOk,
      };
    });

    return {
      outreach_config_id: config.id,
      name: config.name !== "Loading…" ? config.name : "Profile",
      emails,
      linkedinAccounts,
      emailAccounts,
      metrics: {
        emailCount: emails.length,
        linkedinCount: linkedinAccounts.length,
        totalSentToday: emailAccounts.reduce((sum, account) => sum + (account.daily_sent_count || 0), 0),
      },
    };
  }, [accountsData, emailStatusData, outreachConfigs, profileId]);

  const linkedinUsageMetrics = useMemo(() => {
    const limits = globalConfig?.linkedin_daily_limits;
    const usage = globalConfig?.linkedin_usage_today;

    return linkedinUsageMetricDefinitions.map(
      (metric): LinkedinUsageMetric => ({
        id: metric.id,
        label: metric.label,
        badgeLabel: metric.badgeLabel,
        usedToday: isNumberRecord(usage) ? getFirstNumericMetricValue(usage, metric.usageKeys) : null,
        dailyLimit: isNumberRecord(limits) ? getFirstNumericMetricValue(limits, metric.limitKeys) : null,
        tone: metric.tone,
      })
    );
  }, [globalConfig?.linkedin_daily_limits, globalConfig?.linkedin_usage_today]);
  const connectionRequestMetric = linkedinUsageMetrics.find((metric) => metric.id === "connectionsSent") ?? null;
  const linkedinUsageSummary = linkedinUsageMetrics
    .filter((metric) => metric.usedToday !== null || metric.dailyLimit !== null)
    .map((metric) => `${metric.badgeLabel}: ${formatDailyUsageValue(metric.usedToday, metric.dailyLimit)}`)
    .join(" • ");

  const isLoading = isConfigsLoading || isAccountsLoading || isEmailStatusLoading || isLinkedinStatusLoading;

  const loadingMessage = isConfigsLoading
    ? "Loading profile…"
    : isAccountsLoading
      ? "Loading accounts…"
      : isEmailStatusLoading || isLinkedinStatusLoading
        ? "Loading account status…"
        : "Loading profile and accounts…";

  if (isLoading) {
    return (
      <div className={Styles.profileDetail}>
        <div className={Styles.profileDetailLoadingState}>
          <Button
            variant="whiteOutline"
            onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}
            className={Styles.profileDetailBackButton}
          >
            <ArrowLeft size={18} />
          </Button>
          <div
            className={mergeModuleClasses(
              Styles.profileDetailLoadingStateCard,
              Styles.profileDetailLoadingStateShimmer
            )}
          >
            <ContentShimmer variant="account-cards" ariaLabel={loadingMessage} />
          </div>
        </div>
      </div>
    );
  }

  if (!isLoading && !profile && isAccountsError) {
    return (
      <div className={Styles.profileDetail}>
        <div className={Styles.profileDetailLoadingState}>
          <Button
            variant="whiteOutline"
            onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}
            className={Styles.profileDetailBackButton}
          >
            <ArrowLeft size={18} />
          </Button>
          <div className={Styles.profileDetailErrorState}>
            <h2>Profile not found</h2>
            <p>The profile you're looking for doesn't exist.</p>
            <Button onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}>Back to Sender Accounts</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoading && !profile && !isAccountsLoading && !accountsData) {
    return (
      <div className={Styles.profileDetail}>
        <div className={Styles.profileDetailLoadingState}>
          <Button
            variant="whiteOutline"
            onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}
            className={Styles.profileDetailBackButton}
          >
            <ArrowLeft size={18} />
          </Button>
          <div className={Styles.profileDetailErrorState}>
            <h2>Profile not found</h2>
            <p>The profile you're looking for doesn't exist.</p>
            <Button onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}>Back to Sender Accounts</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className={Styles.profileDetail}>
        <div className={Styles.profileDetailLoadingState}>
          <Button
            variant="whiteOutline"
            onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}
            className={Styles.profileDetailBackButton}
          >
            <ArrowLeft size={18} />
          </Button>
          <div
            className={mergeModuleClasses(
              Styles.profileDetailLoadingStateCard,
              Styles.profileDetailLoadingStateShimmer
            )}
          >
            <ContentShimmer variant="account-cards" ariaLabel="Loading profile" />
          </div>
        </div>
      </div>
    );
  }

  const currentProfile = profile;
  const hasLinkedinAccount = currentProfile.linkedinAccounts.length > 0;
  const primaryLinkedinAccount = currentProfile.linkedinAccounts[0];
  const isLinkedinConnected = String(linkedinStatusData?.status ?? "").toLowerCase() === "connected";
  const linkedinPlan = getLinkedinPlan(linkedinStatusData?.premium_status);
  const emailSignatureCount = currentProfile.emailAccounts.filter((account) =>
    Boolean(signatureByEmail[account.from_email])
  ).length;
  const healthyEmailCount = currentProfile.emailAccounts.filter(
    (account) => account.is_smtp_success && account.is_imap_success
  ).length;
  const warmupActiveCount = currentProfile.emailAccounts.filter(
    (account) => account.warmup_details?.status === "ACTIVE"
  ).length;
  const readyEmailCount = currentProfile.emailAccounts.filter(
    (account) => account.is_smtp_success && account.is_imap_success && Boolean(signatureByEmail[account.from_email])
  ).length;
  const readyChannelCount =
    (readyEmailCount > 0 ? 1 : 0) + (currentProfile.linkedinAccounts.length > 0 && isLinkedinConnected ? 1 : 0);
  const issueCount =
    currentProfile.emailAccounts.length -
    healthyEmailCount +
    (currentProfile.emailAccounts.length - emailSignatureCount) +
    (currentProfile.linkedinAccounts.length > 0 && !isLinkedinConnected ? 1 : 0);
  const profileStatusTone: StatusTone = issueCount > 0 ? "warning" : "success";
  const profileStatusLabel = issueCount > 0 ? `${issueCount} setup items need attention` : "Profile healthy";

  const toneClassNames: Record<StatusTone, string> = {
    default: Styles.profileDetailTagDefault,
    success: Styles.profileDetailTagSuccess,
    warning: Styles.profileDetailTagWarning,
    error: Styles.profileDetailTagError,
    brand: Styles.profileDetailTagBrand,
    premium: Styles.profileDetailTagPremium,
    salesNavigator: Styles.profileDetailTagSalesNavigator,
  };

  const statusPillClassNames: Record<StatusTone, string> = {
    default: Styles.profileDetailStatusPillDefault,
    success: Styles.profileDetailStatusPillSuccess,
    warning: Styles.profileDetailStatusPillWarning,
    error: Styles.profileDetailStatusPillError,
    brand: Styles.profileDetailStatusPillBrand,
    premium: Styles.profileDetailStatusPillPremium,
    salesNavigator: Styles.profileDetailStatusPillSalesNavigator,
  };

  const profileStatusClassName = mergeModuleClasses(
    Styles.profileDetailStatusPill,
    statusPillClassNames[profileStatusTone]
  );
  const linkedinChannelTone: StatusTone = hasLinkedinAccount
    ? isLinkedinConnected
      ? "success"
      : "warning"
    : "default";
  const linkedinChannelClassName = mergeModuleClasses(
    Styles.profileDetailStatusPill,
    Styles.profileDetailChannelStatus,
    statusPillClassNames[linkedinChannelTone]
  );
  const healthItems = [
    {
      id: "signatures",
      label: "Signatures configured",
      value: `${emailSignatureCount}/${currentProfile.emailAccounts.length || 0}`,
      detail:
        currentProfile.emailAccounts.length > 0
          ? `${currentProfile.emailAccounts.length - emailSignatureCount} ${pluralize(
              currentProfile.emailAccounts.length - emailSignatureCount,
              "account still needs a signature",
              "accounts still need signatures"
            )}`
          : "No email accounts connected yet",
      tone:
        emailSignatureCount === currentProfile.emailAccounts.length && currentProfile.emailAccounts.length > 0
          ? ("success" as const)
          : currentProfile.emailAccounts.length === 0
            ? ("default" as const)
            : ("warning" as const),
    },
    {
      id: "health",
      label: "Mailbox health",
      value: `${healthyEmailCount}/${currentProfile.emailAccounts.length || 0}`,
      detail:
        currentProfile.emailAccounts.length > 0
          ? `${currentProfile.emailAccounts.length - healthyEmailCount} ${pluralize(
              currentProfile.emailAccounts.length - healthyEmailCount,
              "mailbox has an issue",
              "mailboxes have issues"
            )}`
          : "No mailbox health data yet",
      tone:
        healthyEmailCount === currentProfile.emailAccounts.length && currentProfile.emailAccounts.length > 0
          ? ("success" as const)
          : currentProfile.emailAccounts.length === 0
            ? ("default" as const)
            : ("warning" as const),
    },
    {
      id: "linkedin",
      label: "LinkedIn readiness",
      value:
        currentProfile.linkedinAccounts.length > 0
          ? isLinkedinConnected
            ? "Connected"
            : "Needs attention"
          : "Not connected",
      detail: linkedinUsageSummary || "Daily usage will appear once a LinkedIn account is active",
      tone:
        currentProfile.linkedinAccounts.length === 0
          ? ("default" as const)
          : isLinkedinConnected
            ? ("success" as const)
            : ("warning" as const),
    },
    {
      id: "volume",
      label: "Sending volume today",
      value: String(currentProfile.metrics.totalSentToday),
      detail: `${readyEmailCount} ${pluralize(readyEmailCount, "mailbox is", "mailboxes are")} fully ready to send`,
      tone: readyEmailCount > 0 ? ("brand" as const) : ("default" as const),
    },
  ];

  return (
    <div className={Styles.profileDetail}>
      <div className={Styles.profileDetailPageHeader}>
        <div className={Styles.profileDetailHero}>
          <div className={Styles.profileDetailHeroTop}>
            <div className={Styles.profileDetailHeroLead}>
              <Button
                variant="whiteOutline"
                onClick={() => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}
                className={Styles.profileDetailBackButton}
              >
                <ArrowLeft size={18} />
              </Button>
              <div className={Styles.profileDetailProfileHeader}>
                <Avatar
                  name={currentProfile.name}
                  size="lg"
                  src={globalConfig?.linkedin_profile_picture_url_large ?? undefined}
                />
                <div className={Styles.profileDetailProfileCopy}>
                  <span className={Styles.profileDetailEyebrow}>Sender profile overview</span>
                  <h1 className={Styles.profileDetailProfileName}>{currentProfile.name}</h1>
                  <div className={Styles.profileDetailProfileMeta}>
                    <span>
                      {currentProfile.metrics.emailCount}{" "}
                      {pluralize(currentProfile.metrics.emailCount, "email account", "email accounts")}
                    </span>
                    <span>•</span>
                    <span>{hasLinkedinAccount ? "LinkedIn slot occupied" : "LinkedIn slot available"}</span>
                    <span>•</span>
                    <span>{readyChannelCount}/2 channels ready</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={Styles.profileDetailHeroActions}>
              <span className={profileStatusClassName}>{profileStatusLabel}</span>
              <Button
                onClick={() => setShowConnectModal(true)}
                className={mergeModuleClasses(Styles.profileDetailPrimaryAction, Styles.profileDetailHeroActionButton)}
              >
                <Plus size={18} />
                Add Email Account
              </Button>
              {!hasLinkedinAccount && (
                <Button
                  variant="whiteOutline"
                  onClick={() => setShowAddLinkedinModal(true)}
                  className={mergeModuleClasses(
                    Styles.profileDetailSecondaryAction,
                    Styles.profileDetailHeroActionButton
                  )}
                >
                  <Plus size={18} />
                  Add LinkedIn Account
                </Button>
              )}
            </div>
          </div>

          <div className={Styles.profileDetailOverviewGrid}>
            <div className={Styles.profileDetailOverviewCard}>
              <div className={Styles.profileDetailOverviewCardIcon}>
                <img src={IconMail} alt="" className={Styles.profileDetailSectionSymbol} />
              </div>
              <span className={Styles.profileDetailOverviewCardLabel}>Email accounts</span>
              <strong className={Styles.profileDetailOverviewCardValue}>{currentProfile.metrics.emailCount}</strong>
              <span className={Styles.profileDetailOverviewCardCaption}>
                {emailSignatureCount}/{currentProfile.metrics.emailCount || 0} signatures configured
              </span>
            </div>

            <div className={Styles.profileDetailOverviewCard}>
              <div className={Styles.profileDetailOverviewCardIcon}>
                <img src={IconLinkedIn} alt="" className={Styles.profileDetailSectionSymbol} />
              </div>
              <span className={Styles.profileDetailOverviewCardLabel}>LinkedIn channel</span>
              <strong className={Styles.profileDetailOverviewCardValue}>
                {hasLinkedinAccount ? "Connected" : "Open slot"}
              </strong>
              <span className={Styles.profileDetailOverviewCardCaption}>
                {hasLinkedinAccount
                  ? `${linkedinPlan.label} plan active`
                  : "Only one LinkedIn account can be added per sender profile"}
              </span>
            </div>

            <div className={Styles.profileDetailOverviewCard}>
              <div className={Styles.profileDetailOverviewCardIcon}>
                <ShieldCheck size={18} />
              </div>
              <span className={Styles.profileDetailOverviewCardLabel}>Send-ready accounts</span>
              <strong className={Styles.profileDetailOverviewCardValue}>{readyEmailCount}</strong>
              <span className={Styles.profileDetailOverviewCardCaption}>
                Mailboxes with healthy auth and signatures in place
              </span>
            </div>

            <div className={Styles.profileDetailOverviewCard}>
              <div className={Styles.profileDetailOverviewCardIcon}>
                <CircleAlert size={18} />
              </div>
              <span className={Styles.profileDetailOverviewCardLabel}>Needs attention</span>
              <strong className={Styles.profileDetailOverviewCardValue}>{issueCount}</strong>
              <span className={Styles.profileDetailOverviewCardCaption}>Fix issues here before scaling outreach</span>
            </div>
          </div>
        </div>
      </div>

      <div className={Styles.profileDetailBody}>
        <div className={Styles.profileDetailMain}>
          <section className={mergeModuleClasses(Styles.profileDetailSection, Styles.profileDetailSectionEmail)}>
            <div className={Styles.profileDetailSectionHeader}>
              <div className={Styles.profileDetailSectionHeading}>
                <div className={Styles.profileDetailSectionTitleRow}>
                  <div className={Styles.profileDetailSectionIcon}>
                    <img src={IconMail} alt="" className={Styles.profileDetailSectionSymbol} />
                  </div>
                  <div>
                    <h2 className={Styles.profileDetailSectionTitle}>Email accounts</h2>
                  </div>
                </div>
              </div>
              <Button onClick={() => setShowConnectModal(true)} className={Styles.profileDetailSectionAction}>
                <Plus size={18} />
                Add Email Account
              </Button>
            </div>

            <div className={Styles.profileDetailSectionMetrics}>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Healthy mailboxes</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {healthyEmailCount}/{currentProfile.emailAccounts.length || 0}
                </strong>
              </div>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Signatures added</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {emailSignatureCount}/{currentProfile.emailAccounts.length || 0}
                </strong>
              </div>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Messages sent today</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {currentProfile.metrics.totalSentToday}
                </strong>
              </div>
            </div>

            {currentProfile.emailAccounts.length > 0 ? (
              <div className={Styles.profileDetailAccountList}>
                {currentProfile.emailAccounts.map((account) => {
                  const emailIdentity = getIdentityLines(account.from_name, account.from_email, account.from_email);
                  const signatureExists = Boolean(signatureByEmail[account.from_email]);
                  const healthTone: StatusTone =
                    account.is_smtp_success && account.is_imap_success ? "success" : "warning";
                  const signatureTone: StatusTone = signatureExists ? "success" : "warning";
                  const warmupTone = getWarmupTone(account.warmup_details?.status);
                  const healthTagClassName = mergeModuleClasses(Styles.profileDetailTag, toneClassNames[healthTone]);
                  const signatureTagClassName = mergeModuleClasses(
                    Styles.profileDetailTag,
                    toneClassNames[signatureTone]
                  );
                  const warmupTagClassName = mergeModuleClasses(Styles.profileDetailTag, toneClassNames[warmupTone]);
                  const vendorTagClassName = mergeModuleClasses(Styles.profileDetailTag, toneClassNames.default);
                  const signatureButtonLabel = signatureExists ? "Edit signature" : "Add signature";

                  return (
                    <div key={account.id} className={Styles.profileDetailAccountRow}>
                      <div className={Styles.profileDetailAccountIconSlot}>
                        <img src={MailIcon} className={Styles.profileDetailAccountIcon} alt="Email" />
                      </div>
                      <div className={Styles.profileDetailAccountBody}>
                        <div className={Styles.profileDetailAccountTop}>
                          <div className={Styles.profileDetailAccountIdentity}>
                            <h3 className={Styles.profileDetailAccountName}>{emailIdentity.title}</h3>
                            {emailIdentity.subtitle && (
                              <p className={Styles.profileDetailAccountSubtitle}>{emailIdentity.subtitle}</p>
                            )}
                          </div>
                          <div className={Styles.profileDetailAccountActions}>
                            <button
                              type="button"
                              className={Styles.profileDetailGhostAction}
                              onClick={() => setSignatureDialogEmail(account.from_email)}
                              aria-label={`${signatureButtonLabel} for ${account.from_email}`}
                            >
                              <PenLine size={14} aria-hidden />
                              <span>{signatureButtonLabel}</span>
                            </button>
                          </div>
                        </div>

                        <div className={Styles.profileDetailAccountDetails}>
                          <div className={Styles.profileDetailAccountDetail}>
                            <span className={Styles.profileDetailAccountDetailLabel}>Daily usage</span>
                            <strong className={Styles.profileDetailAccountDetailValue}>
                              {account.daily_sent_count || 0}/{account.message_per_day || 0}
                            </strong>
                          </div>
                          <div className={Styles.profileDetailAccountDetail}>
                            <span className={Styles.profileDetailAccountDetailLabel}>Warmup reputation</span>
                            <strong className={Styles.profileDetailAccountDetailValue}>
                              {formatWarmupReputation(account.warmup_details?.warmup_reputation)}
                            </strong>
                          </div>
                          <div className={Styles.profileDetailAccountDetail}>
                            <span className={Styles.profileDetailAccountDetailLabel}>Delivery health</span>
                            <strong className={Styles.profileDetailAccountDetailValue}>
                              {account.is_smtp_success && account.is_imap_success ? "Healthy" : "Needs attention"}
                            </strong>
                          </div>
                        </div>

                        <div className={Styles.profileDetailAccountActions}>
                          <span className={healthTagClassName}>
                            {account.is_smtp_success && account.is_imap_success ? "Healthy" : "Auth issue"}
                          </span>
                          <span className={signatureTagClassName}>
                            {signatureExists ? "Signature added" : "Signature missing"}
                          </span>
                          <span className={warmupTagClassName}>{getWarmupLabel(account.warmup_details?.status)}</span>
                          <span className={vendorTagClassName}>Vendor: {account.type || "N/A"}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={Styles.profileDetailEmptyState}>
                <img src={IconMail} alt="" className={Styles.profileDetailEmptySymbol} />
                <h3 className={Styles.profileDetailEmptyTitle}>No email accounts connected</h3>
                <p className={Styles.profileDetailEmptyDescription}>
                  Add a mailbox, then configure a signature so this profile is ready for outbound email.
                </p>
                <Button onClick={() => setShowConnectModal(true)} className={Styles.profileDetailPrimaryAction}>
                  <Plus size={18} />
                  Add Email Account
                </Button>
              </div>
            )}
          </section>

          <section className={mergeModuleClasses(Styles.profileDetailSection, Styles.profileDetailSectionLinkedin)}>
            <div className={Styles.profileDetailSectionHeader}>
              <div className={Styles.profileDetailSectionHeading}>
                <div className={Styles.profileDetailSectionTitleRow}>
                  <div className={Styles.profileDetailSectionIcon}>
                    <img src={IconLinkedIn} alt="" className={Styles.profileDetailSectionSymbol} />
                  </div>
                  <div>
                    <h2 className={Styles.profileDetailSectionTitle}>LinkedIn account</h2>
                  </div>
                </div>
              </div>
              {!hasLinkedinAccount && (
                <Button
                  variant="whiteOutline"
                  onClick={() => setShowAddLinkedinModal(true)}
                  className={Styles.profileDetailSectionAction}
                >
                  <Plus size={18} />
                  Add LinkedIn Account
                </Button>
              )}
            </div>

            <div className={Styles.profileDetailSectionMetrics}>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Connection status</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {currentProfile.linkedinAccounts.length > 0
                    ? isLinkedinConnected
                      ? "Connected"
                      : "Needs attention"
                    : "Not connected"}
                </strong>
              </div>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Plan</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {currentProfile.linkedinAccounts.length > 0 ? linkedinPlan.label : "No plan yet"}
                </strong>
              </div>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Connections sent</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {formatDailyUsageValue(
                    connectionRequestMetric?.usedToday ?? null,
                    connectionRequestMetric?.dailyLimit ?? null
                  )}
                </strong>
              </div>
            </div>

            {hasLinkedinAccount && primaryLinkedinAccount ? (
              <div className={Styles.profileDetailLinkedinPanel}>
                {(() => {
                  const linkedinIdentity = getIdentityLines(
                    primaryLinkedinAccount.name,
                    linkedinStatusData?.linkedin_name,
                    "LinkedIn account"
                  );

                  return (
                    <div className={Styles.profileDetailAccountTop}>
                      <div className={Styles.profileDetailLinkedinPanelIdentity}>
                        <div className={Styles.profileDetailAccountIconSlot}>
                          <img src={LinkedinIcon} className={Styles.profileDetailAccountIcon} alt="LinkedIn" />
                        </div>
                        <div className={Styles.profileDetailAccountIdentity}>
                          <h3 className={Styles.profileDetailAccountName}>{linkedinIdentity.title}</h3>
                          {linkedinIdentity.subtitle && (
                            <p className={Styles.profileDetailAccountSubtitle}>{linkedinIdentity.subtitle}</p>
                          )}
                        </div>
                      </div>
                      <div className={Styles.profileDetailAccountActions}>
                        <span className={linkedinChannelClassName}>
                          {isLinkedinConnected ? <CheckCircle2 size={14} /> : <CircleDashed size={14} />}
                          {isLinkedinConnected ? "Connected" : "Needs attention"}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className={Styles.profileDetailAccountDetails}>
                  {linkedinUsageMetrics.map((metric) => (
                    <div key={metric.id} className={Styles.profileDetailAccountDetail}>
                      <span className={Styles.profileDetailAccountDetailLabel}>{metric.label}</span>
                      <strong className={Styles.profileDetailAccountDetailValue}>
                        {formatDailyUsageValue(metric.usedToday, metric.dailyLimit)}
                      </strong>
                      <span className={Styles.profileDetailAccountDetailCaption}>
                        {getDailyUsageCaption(metric.usedToday, metric.dailyLimit)}
                      </span>
                    </div>
                  ))}
                  <div className={Styles.profileDetailAccountDetail}>
                    <span className={Styles.profileDetailAccountDetailLabel}>Plan</span>
                    <strong className={Styles.profileDetailAccountDetailValue}>{linkedinPlan.label}</strong>
                    <span className={Styles.profileDetailAccountDetailCaption}>LinkedIn account tier</span>
                  </div>
                  <div className={Styles.profileDetailAccountDetail}>
                    <span className={Styles.profileDetailAccountDetailLabel}>InMail credits</span>
                    <strong className={Styles.profileDetailAccountDetailValue}>
                      {primaryLinkedinAccount.inmail_credits ?? linkedinStatusData?.inmail_credits ?? "N/A"}
                    </strong>
                    <span className={Styles.profileDetailAccountDetailCaption}>Credits currently available</span>
                  </div>
                </div>

                <div className={Styles.profileDetailAccountActions}>
                  <span className={mergeModuleClasses(Styles.profileDetailTag, toneClassNames[linkedinChannelTone])}>
                    {isLinkedinConnected ? "Channel healthy" : "Reconnect recommended"}
                  </span>
                  <span className={mergeModuleClasses(Styles.profileDetailTag, toneClassNames[linkedinPlan.tone])}>
                    {linkedinPlan.label}
                  </span>
                  {linkedinUsageMetrics
                    .filter((metric) => metric.usedToday !== null || metric.dailyLimit !== null)
                    .map((metric) => (
                      <span
                        key={metric.id}
                        className={mergeModuleClasses(Styles.profileDetailTag, toneClassNames[metric.tone])}
                      >
                        {metric.badgeLabel}: {formatDailyUsageValue(metric.usedToday, metric.dailyLimit)}
                      </span>
                    ))}
                </div>
              </div>
            ) : (
              <div className={Styles.profileDetailEmptyState}>
                <img src={IconLinkedIn} alt="" className={Styles.profileDetailEmptySymbol} />
                <h3 className={Styles.profileDetailEmptyTitle}>No LinkedIn accounts connected</h3>
                <p className={Styles.profileDetailEmptyDescription}>
                  Connect the single LinkedIn slot for this sender profile to manage connection requests, usage, and
                  premium access from one place.
                </p>
                <Button onClick={() => setShowAddLinkedinModal(true)} className={Styles.profileDetailPrimaryAction}>
                  <Plus size={18} />
                  Add LinkedIn Account
                </Button>
              </div>
            )}
          </section>
        </div>

        <aside className={Styles.profileDetailSidebar}>
          <div className={Styles.profileDetailSidebarCard}>
            <div className={Styles.profileDetailSidebarHeader}>
              <div className={Styles.profileDetailSectionIcon}>
                <Activity size={18} />
              </div>
              <div>
                <h2 className={Styles.profileDetailSidebarTitle}>Setup checklist</h2>
                <p className={Styles.profileDetailSidebarDescription}>
                  Use this panel to see what is blocking this profile from full outreach readiness.
                </p>
              </div>
            </div>

            <div className={Styles.profileDetailHealthList}>
              {healthItems.map((item) => {
                const itemValueClassName = mergeModuleClasses(
                  Styles.profileDetailHealthItemValue,
                  toneClassNames[item.tone]
                );

                return (
                  <div key={item.id} className={Styles.profileDetailHealthItem}>
                    <div className={Styles.profileDetailHealthItemCopy}>
                      <span className={Styles.profileDetailHealthItemLabel}>{item.label}</span>
                      <span className={Styles.profileDetailHealthItemDetail}>{item.detail}</span>
                    </div>
                    <span className={itemValueClassName}>{item.value}</span>
                  </div>
                );
              })}
            </div>

            <div className={Styles.profileDetailSectionMetrics}>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Warmup active</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {warmupActiveCount}/{currentProfile.emailAccounts.length || 0}
                </strong>
              </div>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Email sent today</span>
                <strong className={Styles.profileDetailSectionMetricValue}>
                  {currentProfile.metrics.totalSentToday}
                </strong>
              </div>
              <div className={Styles.profileDetailSectionMetric}>
                <span className={Styles.profileDetailSectionMetricLabel}>Channel readiness</span>
                <strong className={Styles.profileDetailSectionMetricValue}>{readyChannelCount}/2</strong>
              </div>
            </div>

            <div className={Styles.profileDetailAccountActions}>
              <span className={mergeModuleClasses(Styles.profileDetailTag, toneClassNames[profileStatusTone])}>
                {profileStatusLabel}
              </span>
              <span className={mergeModuleClasses(Styles.profileDetailTag, toneClassNames.brand)}>
                <Send size={12} />
                Focus on fixing account health before increasing volume
              </span>
            </div>
          </div>
        </aside>
      </div>

      {showConnectModal && (
        <ConnectMailboxModal
          onClose={() => setShowConnectModal(false)}
          onSuccess={() => {
            setShowConnectModal(false);
          }}
          isFirstAccount={currentProfile.emailAccounts.length === 0}
          outreach_config_id={currentProfile.outreach_config_id}
        />
      )}

      {showAddLinkedinModal && (
        <AddLinkedinAccountModal
          onClose={() => setShowAddLinkedinModal(false)}
          onSuccess={() => {
            setShowAddLinkedinModal(false);
          }}
          outreach_config_id={currentProfile.outreach_config_id}
        />
      )}

      {signatureDialogEmail && (
        <EmailSignatureDialog
          open={true}
          onOpenChange={(open) => !open && setSignatureDialogEmail(null)}
          outreachConfigId={currentProfile.outreach_config_id}
          fromEmail={signatureDialogEmail}
          initialSignature={signatureByEmail[signatureDialogEmail]?.signature}
          initialSignatureImage={signatureByEmail[signatureDialogEmail]?.signature_image}
        />
      )}
    </div>
  );
};

export default ProfileDetail;
