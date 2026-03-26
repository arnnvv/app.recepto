import { useMemo, useState } from "react";
// import { useMotionValue, animate } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Search, X, Info, Workflow, ArrowRight, LayoutGrid, List, ChevronDown, Users } from "lucide-react";
import PlayInstanceTable, { type PlayInstanceTableItem } from "./components/PlayInstanceTable";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";
// import HoverToggle from "@app/components/HoverToggle";
import OutreachBotIcon from "@app/assets/images/template_module/outreachbot.png";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useGetCompanyPlaysQuery } from "@services/api";
import { useFetchSmartBuilderStatsQuery } from "@services/api/backend/smartbuilder-summary";
import { useFetchTemplateDripQuery, useGetPlayTemplateDripMappingsQuery } from "@services/api/backend/outreach";
import { useGetCampaignUpdatesQuery } from "@services/api/backend/campaign";
import { useFetchOutreachConfigsQuery } from "@services/api/backend";
import Avatar from "@app/components/Avatar";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import StatCard, { CardData } from "./components/StatCard";
import { getTemplateCardBackground } from "@utils/template-card-backgrounds";
import PlayInstanceCardShimmer from "./components/PlayInstanceCardShimmer";
import CreditIcon from "@assets/icons/new/credit-icon.svg";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import CampaignCreationDialog from "./components/CampaignCreationDialog";
import EmptyRunningCampaignsPlaceholder from "./components/EmptyRunningCampaignsPlaceholder";

// Custom hook for typewriter number effect
// const useTypewriterNumber = (targetValue: number) => {
//   const [displayValue, setDisplayValue] = useState(0);
//   const count = useMotionValue(0);
//   const timeoutRef = useRef<NodeJS.Timeout | null>(null);
//   const animationControlRef = useRef<any>(null);
//   const slowPhaseStartRef = useRef<number>(0);

//   useEffect(() => {
//     // Reset count to 0 when target changes
//     count.set(0);

//     if (targetValue === 0) {
//       setDisplayValue(0);
//       return;
//     }

//     // For values less than 50, complete animation in fast phase only (no slow typewriter)
//     if (targetValue < 50) {
//       const controls = animate(count, targetValue, {
//         duration: 0.8,
//         ease: "easeOut",
//         onUpdate: (latest) => {
//           setDisplayValue(Math.round(latest));
//         },
//       });
//       animationControlRef.current = controls;

//       return () => {
//         controls.stop();
//       };
//     }

//     // For values 50 or greater: two-phase animation with slow typewriter
//     // Randomly select 3-10 numbers for slow phase
//     const slowPhaseCount = Math.floor(Math.random() * 8) + 3; // Random between 3-10

//     // Calculate where slow phase starts (target minus random 3-10 numbers)
//     const slowPhaseStart = Math.max(0, targetValue - slowPhaseCount);
//     slowPhaseStartRef.current = slowPhaseStart;

//     // Two-phase animation: fast with framer-motion, then slow typewriter
//     // Phase 1: Use framer-motion to quickly animate to slowPhaseStart (like CountUp)
//     const fastPhaseDuration = 0.8; // 800ms - very fast
//     const controls = animate(count, slowPhaseStart, {
//       duration: fastPhaseDuration,
//       ease: "easeOut",
//       onUpdate: (latest) => {
//         setDisplayValue(Math.round(latest));
//       },
//       onComplete: () => {
//         // Phase 2: Slow typewriter effect for remaining numbers
//         let current = slowPhaseStart;
//         const remaining = targetValue - slowPhaseStart;
//         const slowPhaseDuration = 10000; // 10 seconds in ms
//         const delay = slowPhaseDuration / remaining;

//         const typewriterAnimate = () => {
//           if (current >= targetValue) {
//             setDisplayValue(targetValue);
//             return;
//           }

//           current += 1;
//           setDisplayValue(current);
//           timeoutRef.current = setTimeout(typewriterAnimate, delay);
//         };

//         timeoutRef.current = setTimeout(typewriterAnimate, delay);
//       },
//     });

//     animationControlRef.current = controls;

//     return () => {
//       controls.stop();
//       if (timeoutRef.current) {
//         clearTimeout(timeoutRef.current);
//         timeoutRef.current = null;
//       }
//     };
//   }, [targetValue, count]);

//   return displayValue;
// };

type PlayInstanceRowProps = {
  playColor: { primary: string; background: string; text: string };
  playTitle: string;
  instanceId: string;
  instanceName: string;
  instanceDescription: string;
  selectedTemplateId: string | null;
  dailyBudgetCredits: number | null;
  leadsCount: number;
  sequenceStartedCount: number;
  emailsSent: number;
  connectionsSent: number;
  emailResponseRate: number;
  linkedinResponseRate: number;
  qualificationEnabled: boolean;
  showBudget?: boolean;
  onOpenOutbox?: () => void;
};

type PlayInstanceViewItem = PlayInstanceTableItem & {
  sequenceStartedCount: number;
  emailsSent: number;
  connectionsSent: number;
};

const getStableNumberSeed = (value: string): number => {
  return Array.from(value).reduce((sum, character) => sum + character.charCodeAt(0), 0);
};

// TODO: Replace this with real started-sequence counts once the API exposes per-play step processing.
const getDummySequenceStartedCount = (
  instanceId: string,
  decisionMakersCount: number,
  hasActiveSequence: boolean
): number => {
  if (!hasActiveSequence || decisionMakersCount <= 0) {
    return 0;
  }

  const seed = getStableNumberSeed(instanceId);
  const minRatio = 0.34;
  const maxRatio = 0.82;
  const spread = maxRatio - minRatio;
  const ratio = minRatio + ((seed % 37) / 36) * spread;

  return Math.min(decisionMakersCount, Math.max(1, Math.round(decisionMakersCount * ratio)));
};

// Redesigned PlayInstanceRow to match reference image
const PlayInstanceRow = ({
  playColor,
  playTitle,
  instanceId,
  instanceName,
  instanceDescription,
  selectedTemplateId,
  dailyBudgetCredits,
  leadsCount,
  sequenceStartedCount,
  // emailsSent,
  // connectionsSent,
  emailResponseRate,
  linkedinResponseRate,
  showBudget = true,
}: PlayInstanceRowProps) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: dripTemplates } = useFetchTemplateDripQuery({ companyId: activeCompany?.id || "" });
  const { data: templates } = useGetPlayTemplateDripMappingsQuery({ companyId: activeCompany?.id || "" });
  const selectedTemplate = templates?.find((t) => t?.drip_id === selectedTemplateId);
  const getDripName = (dripId: string | null) => {
    if (!dripId) return "";
    return dripTemplates?.find((t) => t.id === dripId)?.name || "";
  };
  const hasTemplate = selectedTemplateId && selectedTemplateId !== "";
  const navigate = useNavigate();

  // Use typewriter effect for numbers
  // const animatedEmailsSent = useTypewriterNumber(emailsSent);
  // const animatedConnectionsSent = useTypewriterNumber(connectionsSent);

  const handleOpenPlayDetail = () => {
    navigate(`/dashboard/outreach-bot/play/${instanceId}`, {
      state: {
        decisionMakersCount: leadsCount,
        playName: instanceName,
        playDescription: instanceDescription,
      },
    });
  };

  const PlayIcon = getIconForPlay(instanceName);
  const dripName = getDripName(selectedTemplate?.drip_id || null);
  const backgroundImage = hasTemplate && selectedTemplate ? getTemplateCardBackground(dripName) : undefined;
  const startedSequenceProgress = leadsCount > 0 ? Math.min(100, (sequenceStartedCount / leadsCount) * 100) : 0;
  const sequenceStartedLabel = `${sequenceStartedCount.toLocaleString()} of ${leadsCount.toLocaleString()} decision makers started`;

  // Derive "Active Sequence" text if applicable
  const isActive = hasTemplate;

  return (
    <div className={Styles.playCard} onClick={handleOpenPlayDetail}>
      {/* Header Row: Category & Status - only when sequence is added */}
      {isActive && (
        <div className={Styles.playCardHeader}>
          <div className={Styles.headerTitleGroup}>
            <div className={Styles.playIconWrapper}>
              <Workflow className={Styles.playIconSvg} strokeWidth={2.5} color="#98A2B3" />
            </div>
            <div className={Styles.playCategoryText}>{dripName || playTitle}</div>
          </div>
          <div className={Styles.activeBadge}>
            <div className={Styles.activeDot} />
            <div className={Styles.activeText}>Active Sequence</div>
          </div>
        </div>
      )}

      {/* Main Body with Background Image */}
      <div className={Styles.playCardBody} style={{ background: backgroundImage ?? undefined }}>
        {/* Inner Content Block */}
        <div className={Styles.playCardInner}>
          <div className={Styles.innerContentWrapper}>
            <div className={Styles.playCardTopRow}>
              <div className={Styles.playIconLargeWrapper}>
                {/* Large Icon Box - Updated to solid fill style */}
                <div className={Styles.playIconLarge} style={{ backgroundColor: playColor.primary, color: "white" }}>
                  <PlayIcon strokeWidth={2.5} color="white" />
                </div>
              </div>
              {showBudget && dailyBudgetCredits !== null && (
                <div className={Styles.playBudgetPanel}>
                  <span className={Styles.playBudgetPanelLabel}>Daily budget</span>
                  <div className={Styles.playBudgetBadge}>
                    <img src={CreditIcon} alt="Credits" className={Styles.playBudgetBadgeIcon} />
                    <span className={Styles.playBudgetBadgeValue}>{dailyBudgetCredits}</span>
                    <span className={Styles.playBudgetBadgeLabel}>credits/day</span>
                  </div>
                </div>
              )}
            </div>
            <div className={Styles.playInfo}>
              <div className={Styles.playTitle}>{instanceName}</div>
              <div className={Styles.playDecisionMakers}>
                <Users size={13} strokeWidth={2.2} aria-hidden />
                <span>{leadsCount} decision makers</span>
              </div>
              <div className={Styles.playSequenceFunnel} title={sequenceStartedLabel} aria-label={sequenceStartedLabel}>
                <div className={Styles.playSequenceFunnelTrack} aria-hidden="true">
                  <div
                    className={Styles.playSequenceFunnelFill}
                    style={{ width: `${startedSequenceProgress}%`, backgroundColor: playColor.primary }}
                  />
                </div>
                <div className={Styles.playSequenceFunnelMeta}>
                  <span className={Styles.playSequenceFunnelValue}>{sequenceStartedCount}</span>
                  <span className={Styles.playSequenceFunnelLabel}>started</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Footer – 4 stats in one grid: reachouts (Emails, Connections) + response rates (Email %, LinkedIn %) */}
        <div className={Styles.playStats}>
          <div className={Styles.statsGrid}>
            {/* <div className={Styles.statItem}>
              <div className={Styles.statLabel}>Emails Sent</div>
              <div className={Styles.statValue}>{animatedEmailsSent}</div>
            </div>
            <div className={Styles.statItem}>
              <div className={Styles.statLabel}>Connections</div>
              <div className={Styles.statValue}>{animatedConnectionsSent}</div>
            </div> */}
            <div className={Styles.statItem} title="Email response rate">
              <div className={Styles.statLabel}>Email response rate</div>
              <div className={Styles.statValue}>{emailResponseRate.toFixed(1)}%</div>
            </div>
            <div className={Styles.statItem} title="LinkedIn / InMail response rate">
              <div className={Styles.statLabel}>LinkedIn response rate</div>
              <div className={Styles.statValue}>{linkedinResponseRate.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Hover CTA */}
      <div className={Styles.playCardCta}>
        {isActive ? "Review Outreach" : "Setup Outreach"}
        <ArrowRight size={14} strokeWidth={2.5} className={Styles.ctaIcon} />
      </div>
    </div>
  );
};

const OutreachBot = () => {
  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: plays, isLoading: isPlaysLoading } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id },
    { skip: !activeCompany?.id }
  );

  const { data: playTemplateMappings, isLoading: isPlayTemplateMappingsLoading } = useGetPlayTemplateDripMappingsQuery(
    {
      companyId: activeCompany?.id || "",
    },
    { skip: !activeCompany?.id }
  );

  const { data: dripTemplates } = useFetchTemplateDripQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );

  const { isLoading: isStatsLoading } = useFetchSmartBuilderStatsQuery(
    { companyId: activeCompany?.id ?? "" },
    { skip: !activeCompany?.id }
  );

  const { data: campaignUpdates, isLoading: isCampaignUpdatesLoading } = useGetCampaignUpdatesQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );
  const { data: outreachConfigs = [], isLoading: isSenderAccountsLoading } = useFetchOutreachConfigsQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );

  // Combined loading state for plays list - show shimmer if any required data is loading
  const isPlaysListLoading = isPlaysLoading || isPlayTemplateMappingsLoading || isPlayTemplateMappingsLoading;

  // State declarations - must be before useMemo hooks that use them
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedTimePeriod, setSelectedTimePeriod] = useState<number>(3); // Default to 3 days
  const [sectionsOpen, setSectionsOpen] = useState({
    running: true,
    autoQualifying: false,
    manual: false,
  });
  const toggleSection = (key: keyof typeof sectionsOpen) => setSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  const [isMultiPlaySetupOpen, setIsMultiPlaySetupOpen] = useState(false);
  const senderAccountsPath = "/settings/outreach-accounts";

  const timePeriodOptions = [
    { label: "1 day", value: 1 },
    { label: "3 days", value: 3 },
    { label: "7 days", value: 7 },
    { label: "30 days", value: 30 },
  ];

  const emailCardData = useMemo<CardData>(() => {
    const emailsSent = campaignUpdates?.emails_sent.total || 0;
    const emailReplies = campaignUpdates?.email_replies.total || 0;
    const maxValue = Math.max(emailsSent, emailReplies, 1);

    return {
      title: "Email Outreach",
      channelIcon: IconMail,
      segments: [
        {
          id: "mail-sent",
          label: "Mails sent",
          value: emailsSent.toLocaleString(),
          forecast: campaignUpdates?.emails_sent.change.value || 0,
          barColor: "email-primary",
          fillPercentage: maxValue > 0 ? (emailsSent / maxValue) * 100 : 0,
        },
        {
          id: "mail-reply",
          label: "Replies received",
          value: emailReplies.toLocaleString(),
          forecast: campaignUpdates?.email_replies.change.value || 0,
          barColor: "email-secondary",
          fillPercentage: maxValue > 0 ? (emailReplies / maxValue) * 100 : 0,
        },
      ],
    };
  }, [selectedTimePeriod, campaignUpdates]);

  const senderAccountsSummary = useMemo(() => {
    const totalProfiles = outreachConfigs.length;
    const totalEmailAccounts = outreachConfigs.reduce((sum, config) => sum + (config.unipile_email_count ?? 0), 0);
    const totalLinkedinAccounts = outreachConfigs.reduce((sum, config) => sum + (config.linkedin_connected ? 1 : 0), 0);
    const connectedProfiles = outreachConfigs.filter(
      (config) => (config.unipile_email_count ?? 0) > 0 || config.linkedin_connected
    ).length;
    const profilePreview = outreachConfigs.slice(0, 4).map((config) => ({
      id: config.id,
      name: config.name,
      imageUrl: config.linkedin_profile_picture_url_large ?? undefined,
    }));

    return {
      totalProfiles,
      totalEmailAccounts,
      totalLinkedinAccounts,
      connectedProfiles,
      profilePreview,
    };
  }, [outreachConfigs]);

  const senderAccountsStats = [
    {
      key: "email",
      label: "Email",
      value: senderAccountsSummary.totalEmailAccounts.toLocaleString(),
      meta: senderAccountsSummary.totalEmailAccounts === 1 ? "mailbox" : "mailboxes",
      icon: <img src={IconMail} alt="" className={Styles.senderAccountsStatSymbol} />,
    },
    {
      key: "linkedin",
      label: "LinkedIn",
      value: senderAccountsSummary.totalLinkedinAccounts.toLocaleString(),
      meta: senderAccountsSummary.totalLinkedinAccounts === 1 ? "account" : "accounts",
      icon: <img src={IconLinkedIn} alt="" className={Styles.senderAccountsStatSymbol} />,
    },
  ];

  const senderAccountsEmptyText = "Add a profile to get started.";
  const senderAccountsStatusBadgeText = isSenderAccountsLoading
    ? "Loading"
    : senderAccountsSummary.connectedProfiles > 0
      ? `${senderAccountsSummary.connectedProfiles} ready`
      : "Not set up";

  const linkedInCardData = useMemo<CardData>(() => {
    const linkedinConnectionsSent = campaignUpdates?.linkedin_connection_sent.total || 0;
    const linkedinMessagesSent = campaignUpdates?.linkedin_message_sent.total || 0;
    const linkedinReplies = campaignUpdates?.linkedin_replies.total || 0;
    const maxValue = Math.max(linkedinConnectionsSent, linkedinMessagesSent, linkedinReplies, 1);

    return {
      title: "LinkedIn Outreach",
      channelIcon: IconLinkedIn,
      segments: [
        {
          id: "li-conn",
          label: "Connections sent",
          value: linkedinConnectionsSent.toLocaleString(),
          forecast: campaignUpdates?.linkedin_connection_sent.change.value || 0,
          barColor: "linkedin-primary",
          fillPercentage: maxValue > 0 ? (linkedinConnectionsSent / maxValue) * 100 : 0,
        },
        {
          id: "li-msg",
          label: "Messages sent",
          value: linkedinMessagesSent.toLocaleString(),
          forecast: campaignUpdates?.linkedin_message_sent.change.value || 0,
          barColor: "linkedin-secondary",
          fillPercentage: maxValue > 0 ? (linkedinMessagesSent / maxValue) * 100 : 0,
        },
        {
          id: "li-reply",
          label: "Replies received",
          value: linkedinReplies.toLocaleString(),
          forecast: campaignUpdates?.linkedin_replies.change.value || 0,
          barColor: "linkedin-tertiary",
          fillPercentage: maxValue > 0 ? (linkedinReplies / maxValue) * 100 : 0,
        },
      ],
    };
  }, [selectedTimePeriod, campaignUpdates]);

  // Create mapping from play ID to template ID from play-template-mappings API
  const instanceTemplateMap = useMemo(() => {
    if (!playTemplateMappings) return {};
    const templateMap: Record<string, string> = {};
    playTemplateMappings.forEach((mapping) => {
      if (mapping.play?.id && mapping.drip_id) {
        templateMap[mapping.play.id] = mapping.drip_id;
      }
    });
    return templateMap;
  }, [playTemplateMappings]);

  const playTemplateMappingsStatsMap = useMemo(() => {
    if (!playTemplateMappings) return {};
    type StatsEntry = {
      decision_makers: number;
      emails_sent: number;
      linkedins_sent: number;
      email_response_rate: number;
      linkedin_response_rate: number;
    };
    const statsMap: Record<string, StatsEntry> = {};
    playTemplateMappings.forEach((mapping) => {
      if (!mapping.play?.id) return;
      const s = mapping.stats?.channels;
      const emailsSent = s?.email?.sent?.total ?? mapping.emails_sent ?? 0;
      const linkedinTotal =
        s != null
          ? (s.linkedin?.connections_sent?.total ?? 0) +
            (s.linkedin?.messages_sent?.total ?? 0) +
            (s.linkedin?.inmails_sent?.total ?? 0)
          : (mapping.linkedins_sent ?? 0);
      statsMap[mapping.play.id] = {
        decision_makers: mapping.decision_makers ?? 0,
        emails_sent: emailsSent,
        linkedins_sent: linkedinTotal,
        email_response_rate: s?.email?.response_rate?.total ?? 0,
        linkedin_response_rate: s?.linkedin?.response_rate?.total ?? 0,
      };
    });
    return statsMap;
  }, [playTemplateMappings]);

  // Flatten plays and instances into a single list
  const playInstancesSorted = useMemo<PlayInstanceViewItem[]>(() => {
    if (!plays) return [];
    let filteredInstances = plays.flatMap((p) => p.instances.filter((i) => i.is_active));

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filteredInstances = filteredInstances.filter((i) => (i.title || "").toLowerCase().includes(query));
    }

    // Sort instances by order
    filteredInstances.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const instances: PlayInstanceViewItem[] = [];

    filteredInstances.forEach((instance) => {
      // Find the parent play for this instance to get the play color
      const parentPlay = plays.find((play) => play.instances.some((inst) => inst.id === instance.id));
      const playColor = getPlayColorScheme(instance.id);

      // Get stats from play-drip-mappings API (single call; no per-play reachout-replies)
      const stats = playTemplateMappingsStatsMap[instance.id] || {
        decision_makers: 0,
        emails_sent: 0,
        linkedins_sent: 0,
        email_response_rate: 0,
        linkedin_response_rate: 0,
      };

      const templateId = instanceTemplateMap[instance.id];
      const selectedTemplate = playTemplateMappings?.find((t) => t?.drip_id === templateId);
      const dripName = dripTemplates?.find((t) => t.id === selectedTemplate?.drip_id)?.name;
      const sequenceName = dripName || "-";

      let statusType: "active" | "auto-qualify" | "manual" = "manual";
      let statusLabel = "Setup Required";

      if (templateId) {
        statusType = "active";
        statusLabel = "Active Sequence";
      } else if (instance.qualifications_enabled) {
        statusType = "auto-qualify";
        statusLabel = "Auto-Qualify";
      } else {
        statusType = "manual";
        statusLabel = "Manual";
      }

      const dailyBudgetCredits =
        instance.daily_unlock_count != null && instance.daily_unlock_count > 0 ? instance.daily_unlock_count : null;

      instances.push({
        id: instance.id,
        playColor,
        playTitle: parentPlay?.title || "",
        instanceId: instance.id,
        instanceName: instance.title || `Instance ${instance.id.slice(0, 8)}`,
        instanceDescription: instance.description || "",
        selectedTemplateId: templateId || null,
        dailyBudgetCredits,
        leadsCount: stats.decision_makers,
        sequenceStartedCount: getDummySequenceStartedCount(instance.id, stats.decision_makers, Boolean(templateId)),
        emailsSent: stats.emails_sent,
        connectionsSent: stats.linkedins_sent,
        emailResponseRate: stats.email_response_rate,
        linkedinResponseRate: stats.linkedin_response_rate,
        qualificationEnabled: instance.qualifications_enabled,
        statusType,
        statusLabel,
        sequenceName,
      });
    });

    return instances;
  }, [plays, searchQuery, instanceTemplateMap, playTemplateMappingsStatsMap, playTemplateMappings, dripTemplates]);

  // Categorize plays - Only needed for Grid View now, but kept if viewMode is grid
  const { enabledPlays, autoQualifyingPlays, disabledPlays } = useMemo(() => {
    const enabled: typeof playInstancesSorted = [];
    const autoQual: typeof playInstancesSorted = [];
    const disabled: typeof playInstancesSorted = [];

    playInstancesSorted.forEach((instance) => {
      if (instance.selectedTemplateId) {
        enabled.push(instance);
      } else if (instance.qualificationEnabled) {
        autoQual.push(instance);
      } else {
        disabled.push(instance);
      }
    });

    return { enabledPlays: enabled, autoQualifyingPlays: autoQual, disabledPlays: disabled };
  }, [playInstancesSorted]);

  const renderGrid = (instances: typeof playInstancesSorted, options?: { showBudget?: boolean }) => (
    <div className={Styles.playsGrid}>
      {instances.map((instance) => (
        <PlayInstanceRow
          key={instance.instanceId}
          playColor={instance.playColor}
          playTitle={instance.playTitle}
          instanceId={instance.instanceId}
          instanceName={instance.instanceName}
          instanceDescription={instance.instanceDescription}
          selectedTemplateId={instance.selectedTemplateId}
          dailyBudgetCredits={instance.dailyBudgetCredits}
          leadsCount={instance.leadsCount}
          sequenceStartedCount={instance.sequenceStartedCount}
          emailsSent={instance.emailsSent}
          connectionsSent={instance.connectionsSent}
          emailResponseRate={instance.emailResponseRate}
          linkedinResponseRate={instance.linkedinResponseRate}
          qualificationEnabled={instance.qualificationEnabled}
          showBudget={options?.showBudget ?? true}
          onOpenOutbox={() =>
            navigate(`/dashboard/outreach-bot/play/${instance.instanceId}`, {
              state: {
                decisionMakersCount: instance.leadsCount,
                playName: instance.instanceName,
                playDescription: instance.instanceDescription,
              },
            })
          }
        />
      ))}
    </div>
  );

  return (
    <div className={Styles.pageWrapper}>
      <div className={Styles.pageContainer}>
        <div className={Styles.pageBody}>
          <div className={Styles.mainColumn}>
            <div className={Styles.statsContainer}>
              <div className={Styles.statsAndConnectLayout}>
                <div className={Styles.statCardsGrid}>
                  <StatCard
                    data={emailCardData}
                    selectedTimePeriod={selectedTimePeriod}
                    setSelectedTimePeriod={setSelectedTimePeriod}
                    timePeriodOptions={timePeriodOptions}
                    isDigitsLoading={isStatsLoading || isCampaignUpdatesLoading}
                  />
                  <StatCard
                    data={linkedInCardData}
                    selectedTimePeriod={selectedTimePeriod}
                    setSelectedTimePeriod={setSelectedTimePeriod}
                    timePeriodOptions={timePeriodOptions}
                    isDigitsLoading={isStatsLoading || isCampaignUpdatesLoading}
                  />
                </div>

                <section className={Styles.connectCardsColumn}>
                  <div className={Styles.senderAccountsPanel}>
                    <div className={Styles.senderAccountsPanelHeader}>
                      <div className={Styles.senderAccountsPanelTitleRow}>
                        <h3 className={Styles.senderAccountsPanelTitle}>Sender Accounts</h3>
                        <span className={Styles.senderAccountsPanelBadge}>{senderAccountsStatusBadgeText}</span>
                      </div>
                      <p className={Styles.senderAccountsPanelDescription}>Profiles, email, and LinkedIn.</p>
                    </div>

                    <div className={Styles.senderAccountsStatsGrid}>
                      {senderAccountsStats.map((stat) => (
                        <div key={stat.key} className={Styles.senderAccountsStatCard}>
                          <div className={Styles.senderAccountsStatIcon}>{stat.icon}</div>
                          <span className={Styles.senderAccountsStatLabel}>{stat.label}</span>
                          <div className={Styles.senderAccountsStatMetric}>
                            <strong className={Styles.senderAccountsStatValue}>{stat.value}</strong>
                            <span className={Styles.senderAccountsStatMeta}>{stat.meta}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className={Styles.senderAccountsPanelFooter}>
                      {senderAccountsSummary.profilePreview.length > 0 ? (
                        <div className={Styles.senderAccountsProfileRow} aria-label="Connected sender profiles">
                          <div className={Styles.senderAccountsAvatarStack}>
                            {senderAccountsSummary.profilePreview.map((profile) => (
                              <div key={profile.id} className={Styles.senderAccountsAvatar}>
                                <Avatar name={profile.name} size="sm" src={profile.imageUrl} />
                              </div>
                            ))}
                            {senderAccountsSummary.totalProfiles > senderAccountsSummary.profilePreview.length && (
                              <span className={Styles.senderAccountsAvatarCount}>
                                +{senderAccountsSummary.totalProfiles - senderAccountsSummary.profilePreview.length}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className={Styles.senderAccountsPanelButton}
                            onClick={() => navigate(senderAccountsPath)}
                          >
                            Manage
                            <ArrowRight size={14} strokeWidth={2.1} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className={Styles.senderAccountsEmptyText}>{senderAccountsEmptyText}</p>

                          <button
                            type="button"
                            className={Styles.senderAccountsPanelButton}
                            onClick={() => navigate(senderAccountsPath)}
                          >
                            Manage
                            <ArrowRight size={14} strokeWidth={2.1} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div className={Styles.mainContentLayout}>
              <section className={Styles.card}>
                <div className={Styles.cardHeader}>
                  <div className={Styles.headerLeft}>
                    <div className={Styles.headerIconContainer}>
                      <img className={Styles.headerIcon} src={OutreachBotIcon} alt="Scout mascot" />
                    </div>
                    <div className={Styles.headerText}>
                      <h2 className={Styles.headerTitle}>
                        AI-Powered Outreach <span className={Styles.headerTag}>Triggered by Intent Signals</span>
                      </h2>
                      <p className={Styles.headerSubtitle}>
                        Assign templates to your plays to start automated AI outreach.
                      </p>
                    </div>
                  </div>

                  {!isPlaysLoading && plays && plays.length > 0 && (
                    <div className={Styles.cardHeaderActions}>
                      <div className={Styles.headerFiltersContainer}>
                        <div className={Styles.searchBar}>
                          <button type="button" onClick={() => {}} className={Styles.searchBarIconButton}>
                            <Search size={16} color="currentColor" />
                          </button>
                          <input
                            type="text"
                            className={Styles.searchBarInput}
                            placeholder="Search plays..."
                            aria-label="Search plays"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              onClick={() => setSearchQuery("")}
                              className={Styles.searchBarClearButton}
                            >
                              <X size={14} color="currentColor" strokeWidth={2} />
                            </button>
                          )}
                        </div>
                        <div className={Styles.viewToggle}>
                          <button
                            className={`${Styles.viewToggleButton} ${
                              viewMode === "grid" ? Styles.viewToggleButtonActive : ""
                            }`}
                            onClick={() => setViewMode("grid")}
                          >
                            <LayoutGrid size={18} strokeWidth={2} />
                          </button>
                          <button
                            className={`${Styles.viewToggleButton} ${
                              viewMode === "table" ? Styles.viewToggleButtonActive : ""
                            }`}
                            onClick={() => setViewMode("table")}
                          >
                            <List size={18} strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className={Styles.cardBody}>
                  {isPlaysListLoading ? (
                    <div className={Styles.playsGrid}>
                      {Array.from({ length: 6 }).map((_, index) => (
                        <PlayInstanceCardShimmer key={index} />
                      ))}
                    </div>
                  ) : !plays || plays.length === 0 ? (
                    <div className={Styles.emptyState}>
                      <p className={Styles.emptyStateTitle}>No plays found</p>
                      <p className={Styles.emptyStateText}>Create a play to start automating qualification</p>
                    </div>
                  ) : (
                    <>
                      {viewMode === "table" ? (
                        <PlayInstanceTable
                          data={playInstancesSorted}
                          handleRowClick={(item) =>
                            navigate(`/dashboard/outreach-bot/play/${item.instanceId}`, {
                              state: {
                                decisionMakersCount: item.leadsCount,
                                playName: item.instanceName,
                                playDescription: item.instanceDescription,
                              },
                            })
                          }
                        />
                      ) : (
                        <>
                          {/* Section 1: Running Play Campaigns */}
                          {plays && plays.length > 0 && (
                            <div
                              className={`${Styles.playsSection} ${Styles.sectionRunning}`}
                              data-state={sectionsOpen.running ? "open" : "closed"}
                            >
                              <button
                                type="button"
                                className={Styles.playsSectionHeader}
                                onClick={() => toggleSection("running")}
                                aria-expanded={sectionsOpen.running}
                              >
                                <div className={Styles.playsSectionHeaderContent}>
                                  <Icon
                                    icon="mage:megaphone-a-fill"
                                    width={28}
                                    height={28}
                                    className={Styles.playsSectionIcon}
                                  />
                                  <div className={Styles.playsSectionTitleGroup}>
                                    <h3 className={Styles.playsSectionTitle}>Running Play Campaigns</h3>
                                    <span className={Styles.playsSectionSubtitle}>
                                      Active campaigns currently sending emails or linkedin messages or tasks setup.
                                    </span>
                                  </div>
                                </div>
                                <div className={Styles.playsSectionHeaderRight}>
                                  <span className={Styles.playsSectionCount}>{enabledPlays.length}</span>
                                  <ChevronDown
                                    className={Styles.playsSectionChevron}
                                    size={20}
                                    style={{ transform: sectionsOpen.running ? "rotate(180deg)" : undefined }}
                                  />
                                </div>
                              </button>
                              {sectionsOpen.running && (
                                <div className={Styles.playsSectionBody}>
                                  {enabledPlays.length > 0 ? (
                                    renderGrid(enabledPlays, { showBudget: false })
                                  ) : (
                                    <EmptyRunningCampaignsPlaceholder
                                      onSelectTemplates={() => setIsMultiPlaySetupOpen(true)}
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Section 2: Auto-Qualifying Plays */}
                          {autoQualifyingPlays.length > 0 && (
                            <div
                              className={`${Styles.playsSection} ${Styles.sectionWarning}`}
                              data-state={sectionsOpen.autoQualifying ? "open" : "closed"}
                            >
                              <button
                                type="button"
                                className={Styles.playsSectionHeader}
                                onClick={() => toggleSection("autoQualifying")}
                                aria-expanded={sectionsOpen.autoQualifying}
                              >
                                <div className={Styles.playsSectionHeaderContent}>
                                  <Info className={Styles.playsSectionIcon} size={28} />
                                  <div className={Styles.playsSectionTitleGroup}>
                                    <h3 className={Styles.playsSectionTitle}>Auto-Qualifying Plays</h3>
                                    <span className={Styles.playsSectionSubtitle}>
                                      Leads getting auto qualified as per the defined budget but no action being taken.
                                    </span>
                                  </div>
                                </div>
                                <div className={Styles.playsSectionHeaderRight}>
                                  {sectionsOpen.autoQualifying ? (
                                    <span className={Styles.playsSectionCount}>{autoQualifyingPlays.length}</span>
                                  ) : (
                                    <div className={Styles.autoQualifyingGraphic}>
                                      <div className={Styles.autoQualifyingGraphicIcons}>
                                        {autoQualifyingPlays.slice(0, 4).map((play) => {
                                          const PlayIcon = getIconForPlay(play.playTitle);
                                          return (
                                            <div
                                              key={play.instanceId}
                                              className={Styles.autoQualifyingGraphicIconBox}
                                              style={{ backgroundColor: play.playColor.primary }}
                                            >
                                              <PlayIcon size={12} strokeWidth={2.5} color="white" />
                                            </div>
                                          );
                                        })}
                                      </div>
                                      <span className={Styles.autoQualifyingGraphicCount}>
                                        {autoQualifyingPlays.length}
                                      </span>
                                    </div>
                                  )}
                                  <ChevronDown
                                    className={Styles.playsSectionChevron}
                                    size={20}
                                    style={{ transform: sectionsOpen.autoQualifying ? "rotate(180deg)" : undefined }}
                                  />
                                </div>
                              </button>
                              {sectionsOpen.autoQualifying && (
                                <div className={Styles.playsSectionBody}>
                                  <div className={Styles.playsSectionDesc}>
                                    These qualified leads could waste credits without outreach—qualification on this
                                    play strongly recommends assigning a template.
                                  </div>
                                  {viewMode === "grid" ? (
                                    renderGrid(autoQualifyingPlays)
                                  ) : (
                                    <PlayInstanceTable
                                      data={autoQualifyingPlays}
                                      handleRowClick={(instance) => {
                                        navigate(`/dashboard/outreach-bot/play/${instance.instanceId}`, {
                                          state: {
                                            decisionMakersCount: instance.leadsCount,
                                            playName: instance.instanceName,
                                            playDescription: instance.instanceDescription,
                                          },
                                        });
                                      }}
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Section 3: Manual Qualification Plays */}
                          {disabledPlays.length > 0 && (
                            <div
                              className={`${Styles.playsSection} ${Styles.sectionNeutral}`}
                              data-state={sectionsOpen.manual ? "open" : "closed"}
                            >
                              <button
                                type="button"
                                className={Styles.playsSectionHeader}
                                onClick={() => toggleSection("manual")}
                                aria-expanded={sectionsOpen.manual}
                              >
                                <div className={Styles.playsSectionHeaderContent}>
                                  <Icon
                                    icon="streamline:sleep-solid"
                                    width={28}
                                    height={28}
                                    className={Styles.playsSectionIcon}
                                  />
                                  <div className={Styles.playsSectionTitleGroup}>
                                    <h3 className={Styles.playsSectionTitle}>Manual Qualification Plays</h3>
                                    <span className={Styles.playsSectionSubtitle}>
                                      Searching for leads but Manually qualifying them for outreach.
                                    </span>
                                  </div>
                                </div>
                                <div className={Styles.playsSectionHeaderRight}>
                                  <span className={Styles.playsSectionCount}>{disabledPlays.length}</span>
                                  <ChevronDown
                                    className={Styles.playsSectionChevron}
                                    size={20}
                                    style={{ transform: sectionsOpen.manual ? "rotate(180deg)" : undefined }}
                                  />
                                </div>
                              </button>
                              {sectionsOpen.manual && (
                                <div className={Styles.playsSectionBody}>
                                  {viewMode === "grid" ? (
                                    renderGrid(disabledPlays)
                                  ) : (
                                    <PlayInstanceTable
                                      data={disabledPlays}
                                      handleRowClick={(instance) => {
                                        navigate(`/dashboard/outreach-bot/play/${instance.instanceId}`, {
                                          state: {
                                            decisionMakersCount: instance.leadsCount,
                                            playName: instance.instanceName,
                                            playDescription: instance.instanceDescription,
                                          },
                                        });
                                      }}
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Empty Search State */}
                          {playInstancesSorted.length === 0 && (
                            <div className={Styles.emptySearch}>
                              <p>No plays match your search</p>
                            </div>
                          )}
                        </>
                      )}
                    </>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
      <CampaignCreationDialog
        isOpen={isMultiPlaySetupOpen}
        onClose={() => setIsMultiPlaySetupOpen(false)}
        mode="create"
        selectedCompanyId={activeCompany?.id}
        enablePlaySelection
      />
    </div>
  );
};

export default OutreachBot;
