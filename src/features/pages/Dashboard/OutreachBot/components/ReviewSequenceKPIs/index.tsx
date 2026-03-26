import React, { useMemo, useState, useRef, useEffect, useId, useCallback } from "react";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import {
  useFetchReachoutRepliesQuery,
  useFetchLeadBreakDownQuery,
  useFetchActivityOverviewQuery,
  useLazyFetchActivityOverviewQuery,
  type ReachoutRepliesResponse,
  type ActivityOverviewResponse,
  type ActivityOverviewSeriesItem,
} from "@services/api/backend/outreach";
import { useFetchOutreachConfigsQuery, type OutreachConfig } from "@services/api/backend";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { Icon } from "@iconify/react";
import { Link2, CheckCircle2, LucideIcon, ChevronDown, Search, X, Info } from "lucide-react";
import Tooltip from "@components/Tooltip";
import Styles from "./index.module.scss";

/** Activity series names shown in the "Activity over time" chart; used for the side filter. */
const ACTIVITY_SERIES_NAMES = [
  "Connections",
  // "InMails", // temporarily disabled: not allowed in outreach nodes
  "Messages", // temporarily disabled: not allowed in outreach nodes
  "Message replies",
  // "InMail replies", // temporarily disabled: not allowed in outreach nodes
  // "Profile views", // temporarily disabled: not allowed in outreach nodes
  // "Post likes", // temporarily disabled: not allowed in outreach nodes
  // "Post comments", // temporarily disabled: not allowed in outreach nodes
  "Email sent",
  "Email replies",
] as const;

type ActivitySeriesName = (typeof ACTIVITY_SERIES_NAMES)[number];

/** Unified palette with clear LinkedIn (blue) vs Email (teal/green) hue families. */
const REVIEW_PAGE_PALETTE = {
  // LinkedIn hue family (blues)
  linkedIn: "#0a66c2",
  linkedInLight: "#2563eb",
  linkedInLighter: "#3b82f6",
  linkedInDark: "#1d4ed8",
  linkedInViolet: "#5b21b6",
  linkedInIndigo: "#4338ca",
  // Email hue family (teals / greens)
  email: "#0d9488",
  emailLight: "#14b8a6",
  emailEmerald: "#059669",
  // Shared / neutral
  primary: "#2563eb",
  primaryLight: "#3b82f6",
  indigo: "#4f46e5",
  violet: "#6d28d9",
  teal: "#0d9488",
  emerald: "#059669",
  amber: "#d97706",
  cyan: "#0891b2",
  rose: "#be185d",
} as const;

/** Brighter colors for the lead breakdown donut (same hues, higher lightness). */
const LEAD_BREAKDOWN_DONUT_COLORS = [
  "#3b82f6", // primary – blue
  "#10b981", // emerald – green
  "#f59e0b", // amber
  "#7c3aed", // violet
] as const;

/** Activity chart: LinkedIn series = blue family, Email series = teal/green family. */
const ACTIVITY_SERIES_COLORS: Record<string, string> = {
  Connections: REVIEW_PAGE_PALETTE.linkedInLight,
  InMails: REVIEW_PAGE_PALETTE.linkedInViolet,
  Messages: REVIEW_PAGE_PALETTE.linkedInLighter,
  "Message replies": REVIEW_PAGE_PALETTE.linkedInIndigo,
  "InMail replies": REVIEW_PAGE_PALETTE.linkedInDark,
  "Profile views": REVIEW_PAGE_PALETTE.cyan,
  "Post likes": REVIEW_PAGE_PALETTE.amber,
  "Post comments": REVIEW_PAGE_PALETTE.rose,
  "Email sent": REVIEW_PAGE_PALETTE.email,
  "Email replies": REVIEW_PAGE_PALETTE.emailEmerald,
};

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface RepliesDonutChartProps {
  data: DonutSegment[];
}

const DONUT_SIZE = 100;
const DONUT_STROKE = 12;
/** Gap between segments (in same units as circumference) for clear separation */
const DONUT_SEGMENT_GAP = 3;

const formatChartTooltip = (label: string, value: number, pct: number): string =>
  `${label}: ${value.toLocaleString()} (${pct.toFixed(1)}%)`;

const RepliesDonutChart: React.FC<RepliesDonutChartProps> = ({ data }) => {
  const donutTooltipId = useId();
  const { segments, total } = useMemo(() => {
    const totalValue = data.reduce((acc, item) => acc + item.value, 0);
    const circumference = 2 * Math.PI * ((DONUT_SIZE - DONUT_STROKE) / 2);
    const totalGaps = data.length * DONUT_SEGMENT_GAP;
    const drawableLength = Math.max(0, circumference - totalGaps);
    let offset = -90;
    const segments = data.map((item) => {
      const pct = totalValue > 0 ? item.value / totalValue : 0;
      const segmentLength = pct * drawableLength;
      const dash = `${segmentLength} ${circumference}`;
      const angle = offset;
      offset += (segmentLength / circumference) * 360 + (DONUT_SEGMENT_GAP / circumference) * 360;
      return { ...item, strokeDasharray: dash, rotation: angle, pct: pct * 100 };
    });
    return { segments, total: totalValue };
  }, [data]);

  const center = DONUT_SIZE / 2;
  const radius = (DONUT_SIZE - DONUT_STROKE) / 2;

  return (
    <>
      <svg
        className={Styles.repliesDonutSvg}
        width={DONUT_SIZE}
        height={DONUT_SIZE}
        viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`}
        aria-hidden
      >
        {total === 0 ? (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="#e2e8f0"
            strokeWidth={DONUT_STROKE}
            strokeDasharray={`${2 * Math.PI * radius} ${2 * Math.PI * radius}`}
          />
        ) : (
          segments.map((seg) => (
            <circle
              key={seg.label}
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke={seg.color}
              strokeWidth={DONUT_STROKE}
              strokeDasharray={seg.strokeDasharray}
              strokeLinecap="round"
              transform={`rotate(${seg.rotation} ${center} ${center})`}
              style={{ transition: "stroke-dasharray 0.5s ease" }}
              data-tooltip-id={donutTooltipId}
              data-tooltip-content={formatChartTooltip(seg.label, seg.value, seg.pct)}
              className={Styles.chartSegmentInteractive}
            />
          ))
        )}
      </svg>
      <ReactTooltip id={donutTooltipId} place="top" className={Styles.chartTooltip} offset={8} />
    </>
  );
};

interface LeadBreakdownStage {
  label: string;
  pct: number;
  value: number;
  icon: LucideIcon;
  color: string;
}

interface LeadBreakdownFunnelProps {
  stages: LeadBreakdownStage[];
}

const LEAD_DONUT_SIZE = 160;
const LEAD_DONUT_STROKE = 18;
const LEAD_DONUT_SEGMENT_GAP = 3;

/** Anchor position for segment-based tooltip: midpoint of segment on the donut ring, in px (same as viewBox). */
const getSegmentAnchor = (
  center: number,
  outerRadius: number,
  rotationDeg: number,
  spanDeg: number
): { x: number; y: number } => {
  const midAngleDeg = rotationDeg + spanDeg / 2;
  const rad = (midAngleDeg * Math.PI) / 180;
  return {
    x: center + outerRadius * Math.cos(rad),
    y: center + outerRadius * Math.sin(rad),
  };
};

/** Segment with geometry for anchor-based tooltip. */
interface LeadBreakdownSegment extends LeadBreakdownStage {
  strokeDasharray: string;
  rotation: number;
  spanDeg: number;
  pct: number;
}

/** Donut chart for decision makers breakdown: center label + total, colored segments, legend below. */
const LeadBreakdownFunnel: React.FC<LeadBreakdownFunnelProps> = ({ stages }) => {
  const [hoveredSegment, setHoveredSegment] = useState<LeadBreakdownSegment | null>(null);

  const { segments, total, center, outerRadius } = useMemo(() => {
    const totalValue = stages.reduce((acc, s) => acc + s.value, 0);
    const circumference = 2 * Math.PI * ((LEAD_DONUT_SIZE - LEAD_DONUT_STROKE) / 2);
    const totalGaps = stages.length * LEAD_DONUT_SEGMENT_GAP;
    const drawableLength = Math.max(0, circumference - totalGaps);
    const center = LEAD_DONUT_SIZE / 2;
    const radius = (LEAD_DONUT_SIZE - LEAD_DONUT_STROKE) / 2;
    const outerRadius = radius + LEAD_DONUT_STROKE / 2;
    let offset = -90;
    const segs: LeadBreakdownSegment[] = stages.map((stage) => {
      const pct = totalValue > 0 ? stage.value / totalValue : 0;
      const segmentLength = pct * drawableLength;
      const spanDeg = (segmentLength / circumference) * 360;
      const dash = `${segmentLength} ${circumference}`;
      const angle = offset;
      offset += spanDeg + (LEAD_DONUT_SEGMENT_GAP / circumference) * 360;
      return {
        ...stage,
        strokeDasharray: dash,
        rotation: angle,
        spanDeg,
        pct: pct * 100,
      };
    });
    return { segments: segs, total: totalValue, center, outerRadius };
  }, [stages]);

  const radius = (LEAD_DONUT_SIZE - LEAD_DONUT_STROKE) / 2;
  const tooltipAnchor = hoveredSegment
    ? getSegmentAnchor(center, outerRadius, hoveredSegment.rotation, hoveredSegment.spanDeg)
    : null;
  const tooltipOffsetPx = 14;
  const tooltipPosition =
    tooltipAnchor && hoveredSegment
      ? {
          x: tooltipAnchor.x + (tooltipAnchor.x - center) * (tooltipOffsetPx / outerRadius),
          y: tooltipAnchor.y + (tooltipAnchor.y - center) * (tooltipOffsetPx / outerRadius),
        }
      : null;

  const rootClassName = Styles.leadBreakdownFunnel;
  const centerLabelClassName = Styles.leadBreakdownFunnelCenterLabel;
  const centerValueClassName = Styles.leadBreakdownFunnelCenterValue;

  return (
    <div className={rootClassName} role="figure" aria-label="Decision makers breakdown">
      <div className={Styles.leadBreakdownFunnelDonutWrap}>
        <svg
          className={Styles.leadBreakdownFunnelDonutSvg}
          width={LEAD_DONUT_SIZE}
          height={LEAD_DONUT_SIZE}
          viewBox={`0 0 ${LEAD_DONUT_SIZE} ${LEAD_DONUT_SIZE}`}
          aria-hidden
        >
          {total === 0 ? (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="#e5e7eb"
              strokeWidth={LEAD_DONUT_STROKE}
              strokeDasharray={`${2 * Math.PI * radius} ${2 * Math.PI * radius}`}
              strokeDashoffset={0}
            />
          ) : (
            <>
              {segments.map((seg) => (
                <circle
                  key={seg.label}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={LEAD_DONUT_STROKE}
                  strokeDasharray={seg.strokeDasharray}
                  strokeLinecap="round"
                  transform={`rotate(${seg.rotation} ${center} ${center})`}
                  style={{ transition: "stroke-dasharray 0.35s ease" }}
                  className={Styles.chartSegmentInteractive}
                  onMouseEnter={() => setHoveredSegment(seg)}
                  onMouseLeave={() => setHoveredSegment(null)}
                />
              ))}
              <circle
                cx={center}
                cy={center}
                r={radius - LEAD_DONUT_STROKE}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth={0.5}
                strokeDasharray="2 2"
                opacity={0.5}
                aria-hidden
              />
            </>
          )}
        </svg>
        {hoveredSegment && tooltipPosition && (
          <div
            className={Styles.leadBreakdownDonutTooltip}
            role="tooltip"
            style={{
              left: tooltipPosition.x,
              top: tooltipPosition.y,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className={Styles.leadBreakdownDonutTooltipRow}>
              <span className={Styles.leadBreakdownDonutTooltipDot} style={{ background: hoveredSegment.color }} />
              <span className={Styles.leadBreakdownDonutTooltipMetric}>{hoveredSegment.label}</span>
              <span className={Styles.leadBreakdownDonutTooltipValue}>
                {hoveredSegment.value.toLocaleString()} ({hoveredSegment.pct.toFixed(1)}%)
              </span>
            </div>
          </div>
        )}
        <div className={Styles.leadBreakdownFunnelCenter}>
          <span className={centerLabelClassName}>Decision makers</span>
          <span className={centerValueClassName}>{total.toLocaleString()}</span>
        </div>
      </div>
      <div className={Styles.leadBreakdownFunnelLegend}>
        {stages.map((stage) => (
          <div key={stage.label} className={Styles.leadBreakdownFunnelLegendItem}>
            <span className={Styles.leadBreakdownFunnelLegendSwatch} style={{ background: stage.color }} />
            <span className={Styles.leadBreakdownFunnelLegendText}>
              {stage.value} {stage.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface PlayTemplateMappingSummary {
  decision_makers: number;
  emails_sent: number;
  linkedins_sent: number;
}

type ActivityDuration = "daily" | "weekly" | "monthly";

interface ReviewSequenceKPIsProps {
  playId: string;
  activityDuration?: ActivityDuration;
  templateMapping: PlayTemplateMappingSummary | null;
}

const ReviewSequenceKPIs: React.FC<ReviewSequenceKPIsProps> = ({
  playId,
  activityDuration = "weekly",
  templateMapping,
}) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id ?? "";

  const [selectedOutreachConfigId, setSelectedOutreachConfigId] = useState<string | null>(null);
  const [isActivityProfileDropdownOpen, setIsActivityProfileDropdownOpen] = useState(false);
  const activityProfileDropdownRef = useRef<HTMLDivElement>(null);
  const funnelTooltipId = useId();

  const [activitySeriesSearch, setActivitySeriesSearch] = useState("");
  /** Series the user has selected to show in the chart. Empty = show all. Non-empty = show only these. */
  const [selectedActivitySeries, setSelectedActivitySeries] = useState<Set<ActivitySeriesName>>(() => new Set());
  const [activityLegendScrollState, setActivityLegendScrollState] = useState({
    showTopFade: false,
    showBottomFade: false,
  });
  const activityPlaysListRef = useRef<HTMLDivElement>(null);

  const handleActivityLegendScroll = useCallback(() => {
    const container = activityPlaysListRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const hasScroll = scrollHeight > clientHeight;
    setActivityLegendScrollState({
      showTopFade: hasScroll && scrollTop > 0,
      showBottomFade: hasScroll && scrollTop < scrollHeight - clientHeight - 1,
    });
  }, []);

  const toggleActivitySeriesSelection = (name: ActivitySeriesName) => {
    setSelectedActivitySeries((prev) => {
      if (prev.size === 0) {
        // Nothing selected (show-all): clicking selects only this one
        return new Set([name]);
      }
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      // If none left selected, back to "show all" (empty = no filter)
      return next.size === 0 ? new Set() : next;
    });
  };

  const filteredActivitySeriesForLegend = useMemo(() => {
    const q = activitySeriesSearch.trim().toLowerCase();
    const list = q ? ACTIVITY_SERIES_NAMES.filter((n) => n.toLowerCase().includes(q)) : [...ACTIVITY_SERIES_NAMES];
    return list;
  }, [activitySeriesSearch]);

  useEffect(() => {
    const timer = setTimeout(handleActivityLegendScroll, 100);
    return () => clearTimeout(timer);
  }, [filteredActivitySeriesForLegend, handleActivityLegendScroll]);

  const { data: profiles = [] } = useFetchOutreachConfigsQuery(
    { companyId: activeCompany?.id },
    { skip: !activeCompany?.id }
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activityProfileDropdownRef.current && !activityProfileDropdownRef.current.contains(event.target as Node)) {
        setIsActivityProfileDropdownOpen(false);
      }
    };
    if (isActivityProfileDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isActivityProfileDropdownOpen]);

  const { data: repliesData, isLoading: isRepliesLoading } = useFetchReachoutRepliesQuery({
    play_id: playId,
    duration: activityDuration,
    companyId: companyId || undefined,
  });

  const { data: leadBreakdownData } = useFetchLeadBreakDownQuery({
    play_id: playId,
    duration: activityDuration,
    companyId: companyId || undefined,
  });

  /** Metric names to show in chart: when user has selected some, only those; otherwise all. */
  const visibleActivityMetrics: string[] = useMemo(() => {
    if (selectedActivitySeries.size === 0) return [...ACTIVITY_SERIES_NAMES].sort();
    return [...selectedActivitySeries].sort();
  }, [selectedActivitySeries]);

  /** Always request full activity data; filtering to visible series is client-side only so stats and chart stay in sync when toggling the filter. */
  const activityOverviewQueryArgs = useMemo(
    () => ({
      play_id: playId,
      duration: activityDuration,
      companyId: companyId || undefined,
      outreach_config_id: selectedOutreachConfigId ?? undefined,
    }),
    [playId, activityDuration, companyId, selectedOutreachConfigId]
  );

  /** True when chart is filtered to a subset (only selected series shown). */
  const hasActivitySeriesFilter = selectedActivitySeries.size > 0;

  const { data: activityOverviewData, isFetching: isActivityOverviewFetching } = useFetchActivityOverviewQuery(
    activityOverviewQueryArgs,
    { refetchOnMountOrArgChange: true }
  );

  /** Per-metric totals from activity API (sum across all dates); used for legend tags. */
  const activityMetricTotals = useMemo((): Record<string, number> => {
    const raw = activityOverviewData as ActivityOverviewResponse | { data?: ActivityOverviewResponse } | undefined;
    const payload = raw && "data" in raw && raw.data ? raw.data : (raw as ActivityOverviewResponse | undefined);
    const seriesList = payload?.series ?? [];
    if (seriesList.length === 0) {
      return ACTIVITY_SERIES_NAMES.reduce((acc, name) => ({ ...acc, [name]: 0 }), {} as Record<string, number>);
    }
    const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
    return {
      Connections: sum(seriesList.map((s) => s.linkedin?.connections ?? 0)),
      InMails: sum(seriesList.map((s) => s.linkedin?.inmails ?? 0)),
      Messages: sum(seriesList.map((s) => s.linkedin?.messages ?? 0)),
      "Message replies": sum(seriesList.map((s) => s.linkedin?.message_replies ?? 0)),
      "InMail replies": sum(seriesList.map((s) => s.linkedin?.inmail_replies ?? 0)),
      "Profile views": sum(seriesList.map((s) => s.linkedin?.profile_views ?? 0)),
      "Post likes": sum(seriesList.map((s) => s.linkedin?.post_likes ?? 0)),
      "Post comments": sum(seriesList.map((s) => s.linkedin?.post_comments ?? 0)),
      "Email sent": sum(seriesList.map((s) => s.email?.sent ?? 0)),
      "Email replies": sum(seriesList.map((s) => s.email?.replies ?? 0)),
    };
  }, [activityOverviewData]);

  const [fetchActivityOverviewTrigger] = useLazyFetchActivityOverviewQuery();

  const handleActivitySenderChange = useCallback(
    (outreachConfigId: string | null) => {
      setSelectedOutreachConfigId(outreachConfigId);
      setIsActivityProfileDropdownOpen(false);
      fetchActivityOverviewTrigger({
        play_id: playId,
        duration: activityDuration,
        companyId: companyId || undefined,
        outreach_config_id: outreachConfigId ?? undefined,
      });
    },
    [playId, activityDuration, companyId, fetchActivityOverviewTrigger]
  );

  const playReachouts = useMemo(() => {
    const payload = repliesData;
    const channels =
      payload && "channels" in payload && payload.channels
        ? payload.channels
        : (payload as { data?: ReachoutRepliesResponse })?.data?.channels;
    if (!channels) return null;
    const totalChannel = channels.total;
    const emailChannel = channels.email;
    const linkedinChannel = channels.linkedin;
    const totalSent = totalChannel?.sent?.total ?? 0;
    const totalReplied = totalChannel?.replied?.total ?? 0;
    const responseRate = totalChannel?.response_rate?.total ?? 0;
    const emailReplied = emailChannel?.replied?.total ?? 0;
    const linkedinReplied =
      (linkedinChannel?.messages_replied?.total ?? 0) + (linkedinChannel?.inmails_replied?.total ?? 0);
    const emailsSentTotal = emailChannel?.sent?.total ?? 0;
    const linkedinMessagesSentTotal = linkedinChannel?.messages_sent?.total ?? 0;
    const connectionsSentTotal = linkedinChannel?.connections_sent?.total ?? 0;
    const inmailsSentTotal = linkedinChannel?.inmails_sent?.total ?? 0;
    return {
      total_reachouts: totalSent,
      total_responses: totalReplied,
      response_rate: responseRate,
      time_series: [] as { date: string; reachouts: number; responses: number }[],
      email_replied: emailReplied,
      linkedin_replied: linkedinReplied,
      emails_sent: emailsSentTotal,
      linkedin_messages_sent: linkedinMessagesSentTotal,
      connections_sent: connectionsSentTotal,
      inmails_sent: inmailsSentTotal,
    };
  }, [repliesData]);

  const emailsSent = playReachouts?.emails_sent ?? templateMapping?.emails_sent ?? 0;
  const linkedinsSent = playReachouts?.linkedin_messages_sent ?? templateMapping?.linkedins_sent ?? 0;
  const reachoutsSent = playReachouts?.total_reachouts ?? 0;
  const repliesCount = playReachouts?.total_responses ?? 0;
  const totalForReplies = reachoutsSent || 1;
  const emailRepliesEstimate =
    playReachouts?.email_replied != null
      ? playReachouts.email_replied
      : reachoutsSent > 0
        ? Math.round((repliesCount * emailsSent) / totalForReplies)
        : 0;
  const linkedinRepliesEstimate =
    playReachouts?.linkedin_replied != null ? playReachouts.linkedin_replied : repliesCount - emailRepliesEstimate;

  const linkedInResponseRateRaw = repliesData?.channels?.linkedin?.response_rate?.total ?? 0;
  const emailResponseRateRaw = repliesData?.channels?.email?.response_rate?.total ?? 0;

  /** Bar scale: 3% response rate = 100% bar fill (so small rates are visible) */
  const RESPONSE_RATE_BAR_MAX_PCT = 3;
  const linkedInBarPct = Math.min(100, (linkedInResponseRateRaw / RESPONSE_RATE_BAR_MAX_PCT) * 100);
  const emailBarPct = Math.min(100, (emailResponseRateRaw / RESPONSE_RATE_BAR_MAX_PCT) * 100);

  const getResponseRateFeedback = (ratePct: number): { emoji: string; text: string; colorClass: string } => {
    if (ratePct < 0.5) return { emoji: "😢", text: "Needs work", colorClass: Styles.feedbackNeedsWork };
    if (ratePct <= 1) return { emoji: "🙂", text: "Average", colorClass: Styles.feedbackAverage };
    if (ratePct < 3) return { emoji: "😄", text: "Better than avg", colorClass: Styles.feedbackGood };
    return { emoji: "🎉", text: "Too Good", colorClass: Styles.feedbackExcellent };
  };

  const linkedInFeedback = getResponseRateFeedback(linkedInResponseRateRaw);
  const emailFeedback = getResponseRateFeedback(emailResponseRateRaw);

  const formatDonutValue = (num: number): string => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return Math.round(num).toLocaleString();
  };

  const repliesDonutData = useMemo(() => {
    const total = repliesCount || 0;
    if (total === 0) {
      return [
        { label: "Email", value: 0, color: REVIEW_PAGE_PALETTE.email },
        { label: "LinkedIn", value: 0, color: REVIEW_PAGE_PALETTE.linkedIn },
      ];
    }
    return [
      { label: "Email", value: emailRepliesEstimate, color: REVIEW_PAGE_PALETTE.email },
      { label: "LinkedIn", value: linkedinRepliesEstimate, color: REVIEW_PAGE_PALETTE.linkedIn },
    ];
  }, [repliesCount, emailRepliesEstimate, linkedinRepliesEstimate]);

  const leadBreakdown = useMemo(() => {
    if (leadBreakdownData) {
      const inSequence = leadBreakdownData.in_sequence ?? 0;
      const notStarted = leadBreakdownData.not_started ?? 0;
      const completed = leadBreakdownData.completed ?? 0;
      const skippedTotal = leadBreakdownData.skipped?.total ?? 0;
      const totalLeads = leadBreakdownData.total_leads ?? 0;
      return {
        inSequence,
        notStarted,
        totalLeads,
        finished: completed,
        skipped: skippedTotal,
        fromApi: true,
      };
    }
    const totalLeads = templateMapping?.decision_makers ?? (reachoutsSent || 55);
    const finished = totalLeads > 0 ? (playReachouts != null ? repliesCount : 7) : 0;
    const inSequence = Math.max(0, totalLeads - finished);
    return {
      totalLeads,
      inSequence,
      notStarted: 0,
      finished,
      skipped: 0,
      fromApi: false,
    };
  }, [leadBreakdownData, templateMapping?.decision_makers, reachoutsSent, repliesCount, playReachouts != null]);

  const leadBreakdownFunnelStages = useMemo(() => {
    const { inSequence, finished, skipped, notStarted, totalLeads } = leadBreakdown;
    const total = totalLeads || inSequence + finished + skipped + notStarted || 1;
    const inSequencePct = total > 0 ? (inSequence / total) * 100 : 0;
    const notStartedPct = total > 0 ? (notStarted / total) * 100 : 0;
    const finishedPct = total > 0 ? (finished / total) * 100 : 0;
    const skippedPct = total > 0 ? (skipped / total) * 100 : 0;
    const colors = [
      LEAD_BREAKDOWN_DONUT_COLORS[0],
      LEAD_BREAKDOWN_DONUT_COLORS[1],
      LEAD_BREAKDOWN_DONUT_COLORS[2],
      LEAD_BREAKDOWN_DONUT_COLORS[3],
    ] as const;
    if (inSequence > 0 || finished > 0 || skipped > 0 || notStarted > 0) {
      return [
        { label: "In sequence", pct: inSequencePct, value: inSequence, icon: Link2, color: colors[0]! },
        { label: "Not started", pct: notStartedPct, value: notStarted, icon: Link2, color: colors[3]! },
        { label: "Skipped", pct: skippedPct, value: skipped, icon: Link2, color: colors[2]! },
        { label: "Finished", pct: finishedPct, value: finished, icon: CheckCircle2, color: colors[1]! },
      ];
    }
    return [
      { label: "In sequence", pct: inSequencePct, value: inSequence, icon: Link2, color: colors[0]! },
      { label: "Finished", pct: finishedPct, value: finished, icon: CheckCircle2, color: colors[1]! },
    ];
  }, [leadBreakdown]);

  const connectionsAndInmails = (playReachouts?.connections_sent ?? 0) + (playReachouts?.inmails_sent ?? 0);
  const reachoutsFunnelTotal = emailsSent + linkedinsSent + connectionsAndInmails;
  const funnelMailsPct = reachoutsFunnelTotal > 0 ? (emailsSent / reachoutsFunnelTotal) * 100 : 33.33;
  const funnelLinkedInMessagesPct = reachoutsFunnelTotal > 0 ? (linkedinsSent / reachoutsFunnelTotal) * 100 : 33.33;
  const funnelConnectionsInmailsPct =
    reachoutsFunnelTotal > 0 ? (connectionsAndInmails / reachoutsFunnelTotal) * 100 : 33.34;

  const buildReachoutSegmentTooltipHtml = (label: string, value: number, pct: number, color: string): string => {
    const row =
      `<div class="activity-tooltip-modern__row">` +
      `<span class="activity-tooltip-modern__dot" style="background:${color}"></span>` +
      `<span class="activity-tooltip-modern__metric">${label}</span>` +
      `<span class="activity-tooltip-modern__value">${value.toLocaleString()} (${pct.toFixed(1)}%)</span>` +
      `</div>`;
    return (
      `<div class="activity-tooltip-modern activity-tooltip-modern--opaque">` +
      `<div class="activity-tooltip-modern__body">` +
      `<div class="activity-tooltip-modern__section">` +
      row +
      `</div></div></div>`
    );
  };

  const reachoutsMailsTooltipHtml = buildReachoutSegmentTooltipHtml(
    "Mails",
    emailsSent,
    funnelMailsPct,
    REVIEW_PAGE_PALETTE.email
  );
  const reachoutsLinkedInTooltipHtml = buildReachoutSegmentTooltipHtml(
    "LinkedIn messages",
    linkedinsSent,
    funnelLinkedInMessagesPct,
    REVIEW_PAGE_PALETTE.linkedIn
  );
  const reachoutsConnectionsInmailsTooltipHtml = buildReachoutSegmentTooltipHtml(
    "Connections",
    connectionsAndInmails,
    funnelConnectionsInmailsPct,
    REVIEW_PAGE_PALETTE.linkedInDark
  );

  const activityChartOptions = useMemo((): Highcharts.Options => {
    const raw = activityOverviewData as ActivityOverviewResponse | { data?: ActivityOverviewResponse } | undefined;
    const payload = raw && "data" in raw && raw.data ? raw.data : (raw as ActivityOverviewResponse | undefined);
    const series: ActivityOverviewSeriesItem[] = payload?.series ?? [];
    const hasRealData = series.length > 0;
    const dates = hasRealData
      ? series.map((s) => s.date)
      : (() => {
          const d: string[] = [];
          for (let i = 11; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            d.push(date.toISOString().slice(0, 10));
          }
          return d;
        })();

    const connections = hasRealData ? series.map((s) => s.linkedin?.connections ?? 0) : [];
    const inmails = hasRealData ? series.map((s) => s.linkedin?.inmails ?? 0) : [];
    const messages = hasRealData ? series.map((s) => s.linkedin?.messages ?? 0) : [];
    const messageReplies = hasRealData ? series.map((s) => s.linkedin?.message_replies ?? 0) : [];
    const inmailReplies = hasRealData ? series.map((s) => s.linkedin?.inmail_replies ?? 0) : [];
    const profileViews = hasRealData ? series.map((s) => s.linkedin?.profile_views ?? 0) : [];
    const postLikes = hasRealData ? series.map((s) => s.linkedin?.post_likes ?? 0) : [];
    const postComments = hasRealData ? series.map((s) => s.linkedin?.post_comments ?? 0) : [];
    const emailSent = hasRealData ? series.map((s) => s.email?.sent ?? 0) : [];
    const emailRepliesData = hasRealData ? series.map((s) => s.email?.replies ?? 0) : [];

    const fallback = <T,>(arr: T[], def: T[]) => (hasRealData ? arr : def);
    const def12 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const connectionsSent = fallback(connections, def12);
    const inmailsSent = fallback(inmails, def12);
    const linkedinMessagesSent = fallback(messages, def12);
    const linkedinMessageReplies = fallback(messageReplies, def12);
    const linkedinInmailReplies = fallback(inmailReplies, def12);
    const profileViewsSent = fallback(profileViews, def12);
    const postLikesSent = fallback(postLikes, def12);
    const postCommentsSent = fallback(postComments, def12);
    const emailsSent = fallback(emailSent, def12);
    const emailReplies = fallback(emailRepliesData, def12);

    return {
      chart: {
        type: "area",
        backgroundColor: "transparent",
        height: 280,
        style: { fontFamily: "inherit" },
        animation: hasRealData,
      },
      title: { text: undefined },
      xAxis: {
        categories: dates.map((d) => {
          const date = new Date(d);
          return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
        }),
        crosshair: {
          width: 1,
          color: "#d1d5db",
          zIndex: 4,
        },
        lineColor: "transparent",
        tickColor: "transparent",
        labels: {
          step: activityDuration === "daily" ? 2 : 1,
          style: { color: "var(--chart-axis-label-color, #6B7280)", fontSize: "14px", fontWeight: "500" },
        },
      },
      yAxis: {
        title: { text: undefined },
        min: 0,
        max: (() => {
          const allVisibleZero = visibleActivityMetrics.every((m) => (activityMetricTotals[m] ?? 0) === 0);
          return allVisibleZero ? 1 : undefined;
        })(),
        gridLineColor: "#f3f4f6",
        lineColor: "transparent",
        tickColor: "transparent",
        labels: {
          style: { color: "var(--chart-axis-label-color, #6B7280)", fontSize: "14px", fontWeight: "500" },
          formatter: function (this: Highcharts.AxisLabelsFormatterContextObject) {
            const v = typeof this.value === "number" ? this.value : Number(this.value);
            if (v >= 1000) return `${v / 1000}K`;
            return String(this.value);
          },
        },
      },
      tooltip: {
        outside: true,
        shared: true,
        useHTML: true,
        shape: "rect",
        className: "activity-chart-tooltip-modern",
        backgroundColor: "transparent",
        borderWidth: 0,
        padding: 0,
        style: { fontFamily: "inherit" },
        formatter: function (this: { x?: number }) {
          const idx = typeof this.x === "number" ? this.x : 0;
          const dateStr = dates[idx]
            ? new Date(dates[idx]).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" })
            : "";
          const allRows = [
            {
              seriesName: "Connections",
              label: "LinkedIn connections",
              value: connectionsSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.linkedInLight,
            },
            {
              seriesName: "InMails",
              label: "LinkedIn inmails",
              value: inmailsSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.linkedInViolet,
            },
            {
              seriesName: "Messages",
              label: "LinkedIn messages",
              value: linkedinMessagesSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.linkedInLighter,
            },
            {
              seriesName: "Message replies",
              label: "LinkedIn message replies",
              value: linkedinMessageReplies[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.linkedInIndigo,
            },
            {
              seriesName: "InMail replies",
              label: "LinkedIn inmail replies",
              value: linkedinInmailReplies[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.linkedInDark,
            },
            {
              seriesName: "Profile views",
              label: "Profile views",
              value: profileViewsSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.cyan,
            },
            {
              seriesName: "Post likes",
              label: "Post likes",
              value: postLikesSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.amber,
            },
            {
              seriesName: "Post comments",
              label: "Post comments",
              value: postCommentsSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.rose,
            },
            {
              seriesName: "Email sent",
              label: "Email sent",
              value: emailsSent[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.email,
            },
            {
              seriesName: "Email replies",
              label: "Email replies",
              value: emailReplies[idx] ?? 0,
              color: REVIEW_PAGE_PALETTE.emailEmerald,
            },
          ];
          const rows = allRows.filter((r) => visibleActivityMetrics.includes(r.seriesName));
          const total = rows.reduce((sum, r) => sum + r.value, 0);
          const rowsHtml = rows
            .map(
              (r) =>
                `<div class="activity-tooltip-modern__row">` +
                `<span class="activity-tooltip-modern__dot" style="background:${r.color}"></span>` +
                `<span class="activity-tooltip-modern__metric">${r.label}</span>` +
                `<span class="activity-tooltip-modern__value">${r.value.toLocaleString()}</span>` +
                `</div>`
            )
            .join("");
          return (
            `<div class="activity-tooltip-modern">` +
            `<div class="activity-tooltip-modern__header">` +
            `<span class="activity-tooltip-modern__label">Date</span>` +
            `<div class="activity-tooltip-modern__date-row">` +
            `<span class="activity-tooltip-modern__date">${dateStr}</span>` +
            `<span class="activity-tooltip-modern__total">${total.toLocaleString()} total</span>` +
            `</div></div>` +
            `<div class="activity-tooltip-modern__body">` +
            `<div class="activity-tooltip-modern__section">` +
            `<span class="activity-tooltip-modern__section-title">Activity</span>` +
            rowsHtml +
            `</div></div></div>`
          );
        },
      },
      plotOptions: {
        area: {
          animation: hasRealData ? { duration: 400 } : false,
          stacking: undefined,
          lineWidth: 2,
          marker: {
            radius: 0,
            symbol: "circle",
            states: {
              hover: {
                radius: 5,
                lineWidth: 0,
              },
            },
          },
          fillOpacity: 0.18,
          states: {
            hover: {
              lineWidth: 2,
            },
          },
        },
      },
      legend: { enabled: false },
      credits: { enabled: false },
      series: (() => {
        const palette = [
          REVIEW_PAGE_PALETTE.linkedInLight,
          REVIEW_PAGE_PALETTE.linkedInViolet,
          REVIEW_PAGE_PALETTE.linkedInLighter,
          REVIEW_PAGE_PALETTE.linkedInIndigo,
          REVIEW_PAGE_PALETTE.linkedInDark,
          REVIEW_PAGE_PALETTE.cyan,
          REVIEW_PAGE_PALETTE.amber,
          REVIEW_PAGE_PALETTE.rose,
          REVIEW_PAGE_PALETTE.email,
          REVIEW_PAGE_PALETTE.emailEmerald,
        ];
        const allSeries = [
          {
            name: "Connections",
            data: connectionsSent,
            type: "area" as const,
            color: palette[0],
            marker: { states: { hover: { fillColor: palette[0], lineColor: palette[0] } } },
          },
          {
            name: "InMails",
            data: inmailsSent,
            type: "area" as const,
            color: palette[1],
            marker: { states: { hover: { fillColor: palette[1], lineColor: palette[1] } } },
          },
          {
            name: "Messages",
            data: linkedinMessagesSent,
            type: "area" as const,
            color: palette[2],
            marker: { states: { hover: { fillColor: palette[2], lineColor: palette[2] } } },
          },
          {
            name: "Message replies",
            data: linkedinMessageReplies,
            type: "area" as const,
            color: palette[3],
            marker: { states: { hover: { fillColor: palette[3], lineColor: palette[3] } } },
          },
          {
            name: "InMail replies",
            data: linkedinInmailReplies,
            type: "area" as const,
            color: palette[4],
            marker: { states: { hover: { fillColor: palette[4], lineColor: palette[4] } } },
          },
          {
            name: "Profile views",
            data: profileViewsSent,
            type: "area" as const,
            color: palette[5],
            marker: { states: { hover: { fillColor: palette[5], lineColor: palette[5] } } },
          },
          {
            name: "Post likes",
            data: postLikesSent,
            type: "area" as const,
            color: palette[6],
            marker: { states: { hover: { fillColor: palette[6], lineColor: palette[6] } } },
          },
          {
            name: "Post comments",
            data: postCommentsSent,
            type: "area" as const,
            color: palette[7],
            marker: { states: { hover: { fillColor: palette[7], lineColor: palette[7] } } },
          },
          {
            name: "Email sent",
            data: emailsSent,
            type: "area" as const,
            color: palette[8],
            marker: { states: { hover: { fillColor: palette[8], lineColor: palette[8] } } },
          },
          {
            name: "Email replies",
            data: emailReplies,
            type: "area" as const,
            color: palette[9],
            marker: { states: { hover: { fillColor: palette[9], lineColor: palette[9] } } },
          },
        ];
        const withData = allSeries.filter(
          (s) => s.name && visibleActivityMetrics.includes(s.name) && (activityMetricTotals[s.name] ?? 0) > 0
        );
        if (withData.length > 0) return withData;
        const zeroData = dates.map(() => 0);
        const firstVisibleName = visibleActivityMetrics[0];
        const firstColor = firstVisibleName
          ? (ACTIVITY_SERIES_COLORS[firstVisibleName] ?? REVIEW_PAGE_PALETTE.primary)
          : REVIEW_PAGE_PALETTE.primary;
        return [
          {
            name: firstVisibleName ?? "Activity",
            data: zeroData,
            type: "area" as const,
            color: firstColor,
            animation: false,
            marker: { states: { hover: { fillColor: firstColor, lineColor: firstColor } } },
          },
        ];
      })(),
    };
  }, [activityOverviewData, selectedOutreachConfigId, visibleActivityMetrics, activityMetricTotals, activityDuration]);

  if (isRepliesLoading) {
    return (
      <section className={Styles.reviewPage} aria-label="Sequence performance review">
        <div className={Styles.kpiRow}>
          {[1, 2, 3].map((i) => (
            <div key={i} className={Styles.kpiCardSkeleton} />
          ))}
        </div>
      </section>
    );
  }

  const rootClassName = Styles.reviewPage;

  return (
    <section className={rootClassName} aria-label="Sequence performance review">
      <div className={Styles.kpiRow}>
        <div className={Styles.kpiCardInteractive}>
          <div className={Styles.cardHeaderMini}>
            <div className={Styles.cardTitleWithIcon}>
              <Icon
                icon="mdi:send-circle"
                width={18}
                height={18}
                className={Styles.cardTitleIconReachouts}
                aria-hidden
              />
              <h3 className={Styles.cardTitleMini}>Reachouts Sent</h3>
              <Tooltip
                header="Reachouts Sent"
                description="Total number of outreach messages sent in the selected period (emails, LinkedIn messages, connections, and InMails)."
                placement="top"
              >
                <span className={Styles.cardTitleInfoIcon}>
                  <Info size={14} aria-hidden />
                </span>
              </Tooltip>
            </div>
          </div>
          <div className={Styles.cardBodyMini}>
            <span className={Styles.primaryStatValue}>{reachoutsSent}</span>
            <div className={Styles.funnelVisualization}>
              <div className={Styles.attendanceStyleBar} role="presentation">
                <div
                  className={`${Styles.barSegment} ${Styles.barSegmentMails}`}
                  style={{ width: `${funnelMailsPct}%` }}
                  data-tooltip-id={funnelTooltipId}
                  data-tooltip-html={reachoutsMailsTooltipHtml}
                />
                <div
                  className={`${Styles.barSegment} ${Styles.barSegmentLinkedIn}`}
                  style={{ width: `${funnelLinkedInMessagesPct}%` }}
                  data-tooltip-id={funnelTooltipId}
                  data-tooltip-html={reachoutsLinkedInTooltipHtml}
                />
                <div
                  className={`${Styles.barSegment} ${Styles.barSegmentConnectionsInmails}`}
                  style={{ width: `${funnelConnectionsInmailsPct}%` }}
                  data-tooltip-id={funnelTooltipId}
                  data-tooltip-html={reachoutsConnectionsInmailsTooltipHtml}
                />
              </div>
              <ReactTooltip
                id={funnelTooltipId}
                place="top"
                className={`${Styles.chartTooltip} ${Styles.chartTooltipModern}`}
                offset={10}
              />
              <div className={Styles.legendRow}>
                <div className={Styles.legendItem}>
                  <span className={`${Styles.legendDot} ${Styles.legendDotMails}`} />
                  <span className={Styles.legendLabel}>Mails</span>
                  <span className={Styles.legendValue}>{emailsSent.toLocaleString()}</span>
                </div>
                <div className={Styles.legendItem}>
                  <span className={`${Styles.legendDot} ${Styles.legendDotLinkedIn}`} />
                  <span className={Styles.legendLabel}>LinkedIn messages</span>
                  <span className={Styles.legendValue}>{linkedinsSent.toLocaleString()}</span>
                </div>
                <div className={Styles.legendItem}>
                  <span className={`${Styles.legendDot} ${Styles.legendDotConnectionsInmails}`} />
                  <span className={Styles.legendLabel}>Connections</span>
                  <span className={Styles.legendValue}>{connectionsAndInmails.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={Styles.kpiCardInteractive}>
          <div className={Styles.cardHeaderMini}>
            <div className={Styles.cardTitleWithIcon}>
              <Icon
                icon="mdi:message-text"
                width={18}
                height={18}
                className={Styles.cardTitleIconReplies}
                aria-hidden
              />
              <h3 className={Styles.cardTitleMini}>Replies</h3>
              <Tooltip
                header="Replies"
                description="Total responses received: breakdown by Email and LinkedIn in the selected period."
                placement="top"
              >
                <span className={Styles.cardTitleInfoIcon}>
                  <Info size={14} aria-hidden />
                </span>
              </Tooltip>
            </div>
          </div>
          <div className={Styles.cardContentDonut}>
            <div className={Styles.donutChartWrap}>
              <RepliesDonutChart data={repliesDonutData} />
            </div>
            <div className={Styles.legendContainer}>
              {repliesDonutData.map((item, index) => (
                <div key={index} className={Styles.legendRowItem}>
                  <div className={Styles.legendLabelGroup}>
                    <span className={Styles.legendDot} style={{ background: item.color }} />
                    <span className={Styles.legendLabelText}>{item.label}</span>
                  </div>
                  <span className={Styles.legendValueText}>{formatDonutValue(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className={Styles.kpiCardInteractive}>
          <div className={Styles.cardHeaderMini}>
            <div className={Styles.cardTitleWithIcon}>
              <Icon icon="mdi:linkedin" width={18} height={18} className={Styles.cardTitleIconLinkedIn} aria-hidden />
              <h3 className={Styles.cardTitleMini}>LinkedIn</h3>
              <Tooltip
                header="LinkedIn Response Rate"
                description="Percentage of LinkedIn messages and InMails that received a reply in the selected period."
                placement="top"
              >
                <span className={Styles.cardTitleInfoIcon}>
                  <Info size={14} aria-hidden />
                </span>
              </Tooltip>
            </div>
            <div className={Styles.rrFeedbackWrap}>
              <span className={Styles.rrEmojiEnd} aria-hidden>
                {linkedInFeedback.emoji}
              </span>
              <span className={`${Styles.rrFeedbackText} ${linkedInFeedback.colorClass}`}>{linkedInFeedback.text}</span>
            </div>
          </div>
          <div className={Styles.channelStatsCompact}>
            <div className={Styles.primaryStatRow}>
              <span className={Styles.primaryStatValue}>{`${linkedInResponseRateRaw}%`}</span>
              <span className={Styles.statLabelInline}>Response Rate</span>
            </div>
            <div className={Styles.rrGaugeBlock}>
              <div className={Styles.rrVisualRow}>
                <div className={Styles.rrProgressBarWrap}>
                  <div className={Styles.rrProgressBar}>
                    <div className={Styles.rrProgressFill} style={{ width: `${linkedInBarPct}%` }} />
                    <div className={Styles.rrValueBadge} style={{ left: `${linkedInBarPct}%` }}>
                      {`${linkedInResponseRateRaw}%`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={Styles.kpiCardInteractive}>
          <div className={Styles.cardHeaderMini}>
            <div className={Styles.cardTitleWithIcon}>
              <Icon icon="mdi:email" width={18} height={18} className={Styles.cardTitleIconEmail} aria-hidden />
              <h3 className={Styles.cardTitleMini}>Email</h3>
              <Tooltip
                header="Email Response Rate"
                description="Percentage of emails sent that received a reply in the selected period."
                placement="top"
              >
                <span className={Styles.cardTitleInfoIcon}>
                  <Info size={14} aria-hidden />
                </span>
              </Tooltip>
            </div>
            <div className={Styles.rrFeedbackWrap}>
              <span className={Styles.rrEmojiEnd} aria-hidden>
                {emailFeedback.emoji}
              </span>
              <span className={`${Styles.rrFeedbackText} ${emailFeedback.colorClass}`}>{emailFeedback.text}</span>
            </div>
          </div>
          <div className={Styles.channelStatsCompact}>
            <div className={Styles.primaryStatRow}>
              <span className={Styles.primaryStatValue}>{`${emailResponseRateRaw}%`}</span>
              <span className={Styles.statLabelInline}>Response Rate</span>
            </div>
            <div className={Styles.rrGaugeBlock}>
              <div className={Styles.rrVisualRow}>
                <div className={Styles.rrProgressBarWrap}>
                  <div className={Styles.rrProgressBar}>
                    <div className={Styles.rrProgressFill} style={{ width: `${emailBarPct}%` }} />
                    <div className={Styles.rrValueBadge} style={{ left: `${emailBarPct}%` }}>
                      {`${emailResponseRateRaw}%`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={Styles.twoColRow}>
        <div className={Styles.card}>
          <div className={Styles.cardTitleWithIcon}>
            <Icon
              icon="mdi:account-group"
              width={20}
              height={20}
              className={Styles.cardTitleIconDecisionMakers}
              aria-hidden
            />
            <h3 className={Styles.cardTitle}>Decision makers breakdown</h3>
            <Tooltip
              header="Decision makers breakdown"
              description="Status of leads in this sequence: In sequence (active), Not started, Skipped, or Finished (replied)."
              placement="top"
            >
              <span className={Styles.cardTitleInfoIcon}>
                <Info size={14} aria-hidden />
              </span>
            </Tooltip>
          </div>
          <LeadBreakdownFunnel stages={leadBreakdownFunnelStages} />
        </div>
        <div className={Styles.card}>
          <div className={Styles.activityCardHeader}>
            <div className={Styles.cardTitleWithIcon}>
              <Icon icon="mdi:chart-line" width={20} height={20} className={Styles.cardTitleIconActivity} aria-hidden />
              <h3 className={Styles.cardTitle}>Activity over time</h3>
              <Tooltip
                header="Activity over time"
                description="LinkedIn and email activity (connections, messages, replies, profile views, etc.) for the selected period. Filter by sender profile or toggle metrics in the legend."
                placement="top"
              >
                <span className={Styles.cardTitleInfoIcon}>
                  <Info size={14} aria-hidden />
                </span>
              </Tooltip>
            </div>
            <div className={Styles.activityProfileDropdownWrap}>
              <span className={Styles.activityProfileDropdownLabel}>Sender:</span>
              <div
                className={Styles.activityProfileDropdown}
                ref={activityProfileDropdownRef}
                role="combobox"
                aria-expanded={isActivityProfileDropdownOpen}
                aria-haspopup="listbox"
                aria-label="Select sender profile"
              >
                <button
                  type="button"
                  className={Styles.activityProfileDropdownButton}
                  onClick={() => setIsActivityProfileDropdownOpen(!isActivityProfileDropdownOpen)}
                  aria-label="Select sender profile for activity chart"
                >
                  <span className={Styles.activityProfileDropdownButtonText}>
                    {selectedOutreachConfigId
                      ? (profiles.find((p: OutreachConfig) => p.id === selectedOutreachConfigId)?.name ??
                        "Select outreach profile")
                      : "All Sender Accounts"}
                  </span>
                  <ChevronDown
                    size={18}
                    className={
                      isActivityProfileDropdownOpen
                        ? Styles.activityProfileDropdownButtonIconOpen
                        : Styles.activityProfileDropdownButtonIcon
                    }
                  />
                </button>
                {isActivityProfileDropdownOpen && (
                  <ul className={Styles.activityProfileDropdownList} role="listbox" aria-label="Sender profile options">
                    <li
                      className={Styles.activityProfileDropdownItem}
                      role="option"
                      aria-selected={selectedOutreachConfigId === null}
                    >
                      <button
                        type="button"
                        className={Styles.activityProfileDropdownItemButton}
                        onClick={() => handleActivitySenderChange(null)}
                      >
                        All Sender Accounts
                      </button>
                    </li>
                    {profiles.map((profile: OutreachConfig) => (
                      <li
                        key={profile.id}
                        className={Styles.activityProfileDropdownItem}
                        role="option"
                        aria-selected={selectedOutreachConfigId === profile.id}
                      >
                        <button
                          type="button"
                          className={Styles.activityProfileDropdownItemButton}
                          onClick={() => handleActivitySenderChange(profile.id)}
                        >
                          {profile.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
          <div className={Styles.activityCardBody}>
            <div className={Styles.activityChartWrap}>
              {isActivityOverviewFetching && (
                <div className={Styles.activityChartLoading} aria-live="polite">
                  Loading…
                </div>
              )}
              <HighchartsReact
                key={selectedOutreachConfigId ?? "all"}
                highcharts={Highcharts}
                options={activityChartOptions}
              />
            </div>
            <div className={Styles.chartSideLegend}>
              <div className={Styles.chartSideLegendHeader}>
                <div className={Styles.playSearchInput}>
                  <Search size={14} aria-hidden />
                  <input
                    type="text"
                    placeholder="Search metrics"
                    aria-label="Search or filter activity metrics"
                    value={activitySeriesSearch}
                    onChange={(e) => setActivitySeriesSearch(e.target.value)}
                  />
                </div>
                {hasActivitySeriesFilter && (
                  <button
                    type="button"
                    className={Styles.chartSideLegendClearFilters}
                    onClick={() => setSelectedActivitySeries(new Set())}
                    aria-label={`Clear filters (show all ${ACTIVITY_SERIES_NAMES.length} metrics)`}
                  >
                    <X size={12} aria-hidden />
                    <span>Clear all</span>
                  </button>
                )}
              </div>
              <div className={Styles.playsListWrapper}>
                {activityLegendScrollState.showTopFade && (
                  <div className={`${Styles.fadeOverlay} ${Styles.fadeTop}`} aria-hidden />
                )}
                <div className={Styles.playsList} ref={activityPlaysListRef} onScroll={handleActivityLegendScroll}>
                  {(() => {
                    if (filteredActivitySeriesForLegend.length === 0) {
                      return (
                        <div className={Styles.noPlaysMessage}>
                          {activitySeriesSearch.trim() ? "No metrics match search" : "No metrics available"}
                        </div>
                      );
                    }
                    return filteredActivitySeriesForLegend.map((name) => {
                      const isSelected = selectedActivitySeries.has(name);
                      const color = ACTIVITY_SERIES_COLORS[name] ?? "#6b7280";
                      const playItemClassName = [Styles.playItem, isSelected ? Styles.playItemSelected : ""]
                        .filter(Boolean)
                        .join(" ");
                      return (
                        <div
                          key={name}
                          className={playItemClassName}
                          onClick={() => toggleActivitySeriesSelection(name)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              toggleActivitySeriesSelection(name);
                            }
                          }}
                          aria-pressed={isSelected}
                          title={isSelected ? "Shown in chart (click to deselect)" : "Click to show only this in chart"}
                        >
                          <div
                            className={Styles.checkboxCustom}
                            style={{
                              borderColor: isSelected ? color : "#E5E7EB",
                              backgroundColor: isSelected ? color : "transparent",
                            }}
                          >
                            {isSelected && (
                              <svg
                                width="10"
                                height="8"
                                viewBox="0 0 10 8"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                aria-hidden
                              >
                                <path
                                  d="M9 1L3.5 6.5L1 4"
                                  stroke="white"
                                  strokeWidth="1.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </div>
                          <span className={Styles.playName} title={name}>
                            {name}
                          </span>
                          <span
                            className={Styles.playItemCountTag}
                            style={{ ["--tag-color" as string]: color }}
                            aria-label={`${name}: ${(activityMetricTotals[name] ?? 0).toLocaleString()} results`}
                          >
                            {(activityMetricTotals[name] ?? 0).toLocaleString()}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
                {/* {activityLegendScrollState.showBottomFade && (
                  <div className={`${Styles.fadeOverlay} ${Styles.fadeBottom}`} aria-hidden />
                )} */}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewSequenceKPIs;
