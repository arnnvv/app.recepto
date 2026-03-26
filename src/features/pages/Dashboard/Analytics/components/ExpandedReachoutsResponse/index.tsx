import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import { ArrowLeft, ChevronRight, Search, ChevronDown, ChevronUp, Info } from "lucide-react";
import { useGetReachoutsResponseAnalyticsQuery } from "@services/api/backend/analytics";
import { useCompanyId } from "@hooks/use-company-id";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import Tooltip from "@components/Tooltip";
import Styles from "./index.module.scss";

type SortKey = "name" | "totalReachouts" | "totalResponses" | "responseRate" | `date-${number}`;
type SortDirection = "asc" | "desc";

const DATE_SORT_PREFIX = "date-";
const parseDateSortIndex = (key: string): number | null => {
  if (!key.startsWith(DATE_SORT_PREFIX)) return null;
  const index = parseInt(key.slice(DATE_SORT_PREFIX.length), 10);
  return Number.isNaN(index) ? null : index;
};

interface PlayStats {
  id: string;
  name: string;
  color: string;
  totalReachouts: number;
  totalResponses: number;
  responseRate: number;
  timeSeriesReachouts: number[];
  timeSeriesResponses: number[];
}

type SummaryTone = "blue" | "green" | "purple" | "orange";

interface SummaryMetric {
  id: string;
  label: string;
  tooltipHeader: string;
  tooltipDescription: string;
  value: string;
  footnote: string;
  icon: string;
  tone: SummaryTone;
}

const ExpandedReachoutsResponse: React.FC = () => {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState<string>("weekly");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("totalReachouts");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [tableMetricView, setTableMetricView] = useState<"reachouts" | "responses">("reachouts");
  const [tableHeaderOffset, setTableHeaderOffset] = useState<number>(72);
  const tableHeaderRef = useRef<HTMLDivElement | null>(null);
  const tableHeaderScrollRef = useRef<HTMLDivElement | null>(null);
  const tableBodyScrollRef = useRef<HTMLDivElement | null>(null);
  const isSyncingScrollRef = useRef<boolean>(false);

  const companyId = useCompanyId();

  useLayoutEffect(() => {
    const headerElement = tableHeaderRef.current;
    if (!headerElement) return;

    const updateHeaderOffset = () => {
      setTableHeaderOffset(Math.ceil(headerElement.getBoundingClientRect().height));
    };

    updateHeaderOffset();

    if (typeof ResizeObserver === "undefined") return;

    const resizeObserver = new ResizeObserver(() => {
      updateHeaderOffset();
    });

    resizeObserver.observe(headerElement);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  const { data: plays = [] } = useGetCompanyPlaysQuery({ companyId: companyId || "" }, { skip: !companyId });

  const allPlayInstanceIds = useMemo(() => {
    return plays
      .flatMap((play) => play.instances || [])
      .filter((inst) => inst.is_active === true)
      .map((inst) => inst.id);
  }, [plays]);

  const {
    data: analyticsData,
    isLoading,
    isFetching,
  } = useGetReachoutsResponseAnalyticsQuery(
    {
      companyId: companyId!,
      duration: timeRange,
      playIds: allPlayInstanceIds.length > 0 ? allPlayInstanceIds : undefined,
    },
    { skip: !companyId || allPlayInstanceIds.length === 0 }
  );

  const timeRangeOptions = [
    { label: "Daily", value: "daily" },
    { label: "Weekly", value: "weekly" },
    { label: "Monthly", value: "monthly" },
  ];

  const getPlayName = (playId: string): string => {
    const instance = plays.flatMap((play) => play.instances).find((instance) => instance.id === playId);
    return instance?.title || `Play ${playId.slice(0, 8)}`;
  };

  const playStats = useMemo((): PlayStats[] => {
    if (allPlayInstanceIds.length === 0) return [];

    const mainSeries = analyticsData?.time_series ?? [];
    const byPlay = analyticsData?.by_play;

    const stats: PlayStats[] = [];

    for (const playId of allPlayInstanceIds) {
      const playData = byPlay?.[playId];
      const timeSeries = playData?.time_series || [];

      const totalReachouts =
        playData?.total_reachouts ?? timeSeries.reduce((acc, curr) => acc + (curr.reachouts || 0), 0);
      const totalResponses =
        playData?.total_responses ?? timeSeries.reduce((acc, curr) => acc + (curr.responses || 0), 0);

      const responseRate =
        playData?.response_rate ?? (totalReachouts > 0 ? (totalResponses / totalReachouts) * 100 : 0);

      const timeSeriesReachouts = mainSeries.map((mainPoint) => {
        const playPoint = timeSeries.find((p) => p.date === mainPoint.date);
        return playPoint?.reachouts || 0;
      });
      const timeSeriesResponses = mainSeries.map((mainPoint) => {
        const playPoint = timeSeries.find((p) => p.date === mainPoint.date);
        return playPoint?.responses || 0;
      });

      stats.push({
        id: playId,
        name: getPlayName(playId),
        color: getPlayColorScheme(playId).primary,
        totalReachouts,
        totalResponses,
        responseRate,
        timeSeriesReachouts,
        timeSeriesResponses,
      });
    }

    return stats;
  }, [analyticsData, plays, allPlayInstanceIds]);

  const filteredAndSortedPlays = useMemo(() => {
    let result = [...playStats];
    if (searchQuery) {
      result = result.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    const dateIndex = parseDateSortIndex(sortKey);
    if (dateIndex !== null) {
      result.sort((a, b) => {
        const periodValuesA =
          tableMetricView === "reachouts" ? [...a.timeSeriesReachouts].reverse() : [...a.timeSeriesResponses].reverse();
        const periodValuesB =
          tableMetricView === "reachouts" ? [...b.timeSeriesReachouts].reverse() : [...b.timeSeriesResponses].reverse();
        const aVal = periodValuesA[dateIndex] ?? 0;
        const bVal = periodValuesB[dateIndex] ?? 0;
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
      });
    } else {
      result.sort((a, b) => {
        const aVal = a[sortKey as keyof PlayStats];
        const bVal = b[sortKey as keyof PlayStats];
        if (typeof aVal === "string" && typeof bVal === "string") {
          return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }
        return sortDirection === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      });
    }

    return result;
  }, [playStats, searchQuery, sortKey, sortDirection, tableMetricView]);

  const dateLabels = useMemo(() => {
    if (!analyticsData?.time_series) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return analyticsData.time_series.map((item, index) => {
      const date = new Date(item.date);
      if (timeRange === "daily") return `${date.getDate()} ${date.toLocaleDateString("en-US", { month: "short" })}`;
      if (timeRange === "weekly") {
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const isLastItem = index === analyticsData.time_series.length - 1;
        const endDate = isLastItem
          ? today
          : (() => {
              const weekEndDate = new Date(startDate);
              weekEndDate.setDate(weekEndDate.getDate() + 6);
              return weekEndDate;
            })();
        const startMonth = startDate.toLocaleDateString("en-GB", { month: "short" });
        const startStr = startDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        const endStr = endDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

        return startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear()
          ? `${startDate.getDate()}-${endDate.getDate()} ${startMonth}`
          : `${startStr} - ${endStr}`;
      }
      return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    });
  }, [analyticsData, timeRange]);

  const dateLabelsDesc = useMemo(() => [...dateLabels].reverse(), [dateLabels]);
  const tableFirstColumnWidth = 520;
  const tableTotalColumnWidth = 180;
  const tableRateColumnWidth = 160;
  const tableDateColumnWidth = 100;
  const tableWidth =
    tableFirstColumnWidth + tableTotalColumnWidth + tableRateColumnWidth + dateLabelsDesc.length * tableDateColumnWidth;
  const tableSectionStyle: React.CSSProperties & {
    "--performance-toolbar-sticky-offset": string;
    "--performance-table-width": string;
  } = {
    "--performance-toolbar-sticky-offset": `${tableHeaderOffset}px`,
    "--performance-table-width": `${tableWidth}px`,
  };
  const renderTableColGroup = () => (
    <colgroup>
      <col style={{ width: `${tableFirstColumnWidth}px` }} />
      <col style={{ width: `${tableTotalColumnWidth}px` }} />
      <col style={{ width: `${tableRateColumnWidth}px` }} />
      {dateLabelsDesc.map((_, index) => (
        <col key={index} style={{ width: `${tableDateColumnWidth}px` }} />
      ))}
    </colgroup>
  );

  const handleHorizontalScroll = (source: "header" | "body") => {
    const sourceElement = source === "header" ? tableHeaderScrollRef.current : tableBodyScrollRef.current;
    const targetElement = source === "header" ? tableBodyScrollRef.current : tableHeaderScrollRef.current;

    if (!sourceElement || !targetElement || isSyncingScrollRef.current) return;

    isSyncingScrollRef.current = true;
    targetElement.scrollLeft = sourceElement.scrollLeft;

    window.requestAnimationFrame(() => {
      isSyncingScrollRef.current = false;
    });
  };

  const renderTableHeaderCells = () => (
    <>
      <th onClick={() => handleSort("name")} className={Styles.stickyCol}>
        <div className={`${Styles.thContent} ${Styles.thContentPlayName}`}>
          <span className={Styles.thTitleRow}>
            Play Name <SortIcon columnKey="name" />
          </span>
          <span className={Styles.thMetricLabel}>{activeBarMetric.label}</span>
        </div>
      </th>
      <th onClick={() => handleSort(tableMetricView === "reachouts" ? "totalReachouts" : "totalResponses")}>
        <div className={`${Styles.thContent} ${Styles.thContentTotal}`}>
          <span className={Styles.thTitleRow}>
            {tableMetricView === "reachouts" ? "Total Messages Sent" : "Total Responses"}
            <SortIcon columnKey={tableMetricView === "reachouts" ? "totalReachouts" : "totalResponses"} />
          </span>
          {dateRangeLabel && <span className={Styles.thDateRange}>{dateRangeLabel}</span>}
        </div>
      </th>
      <th onClick={() => handleSort("responseRate")}>
        <div className={Styles.thContent}>
          Response Rate <SortIcon columnKey="responseRate" />
        </div>
      </th>
      {dateLabelsDesc.map((label, i) => {
        const dateSortKey = `date-${i}` as SortKey;
        return (
          <th key={i} onClick={() => handleSort(dateSortKey)}>
            <div className={Styles.thContent}>
              {label} <SortIcon columnKey={dateSortKey} />
            </div>
          </th>
        );
      })}
    </>
  );

  const dateRangeLabel = useMemo(() => {
    const series = analyticsData?.time_series;
    if (!series || series.length === 0) return null;
    const first = new Date(series[0].date);
    const last = new Date(series[series.length - 1].date);
    if (timeRange === "daily") {
      const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      return first.getTime() === last.getTime() ? fmt(first) : `${fmt(first)} – ${fmt(last)}`;
    }
    if (timeRange === "weekly") {
      const fmt = (d: Date) => `Week of ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
      return first.getTime() === last.getTime() ? fmt(first) : `${fmt(first)} – ${fmt(last)}`;
    }
    const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return first.getTime() === last.getTime() ? fmt(first) : `${fmt(first)} – ${fmt(last)}`;
  }, [analyticsData?.time_series, timeRange]);

  const normalizeDate = (dateStr: string) => new Date(dateStr).toISOString().split("T")[0];

  const summaryStatsForPeriod = useMemo(() => {
    const series = analyticsData?.time_series;
    const byPlay = analyticsData?.by_play;
    if (!series?.length || !byPlay) {
      return { totalReachouts: 0, totalResponses: 0, avgRate: 0, playCount: 0 };
    }
    const activeIdsSet = new Set(allPlayInstanceIds);
    const lastDateNorm = normalizeDate(series[series.length - 1].date);
    let totalReachouts = 0,
      totalResponses = 0,
      playsWithActivity = 0;

    Object.keys(byPlay).forEach((playId) => {
      if (!activeIdsSet.has(playId)) return;
      const playTs = byPlay[playId]?.time_series || [];
      const point = playTs.find((p) => normalizeDate(p.date) === lastDateNorm);
      const reachouts = point?.reachouts ?? 0;
      const responses = point?.responses ?? 0;
      totalReachouts += reachouts;
      totalResponses += responses;
      if (reachouts > 0 || responses > 0) playsWithActivity += 1;
    });

    return {
      totalReachouts,
      totalResponses,
      avgRate: totalReachouts > 0 ? (totalResponses / totalReachouts) * 100 : 0,
      playCount: playsWithActivity,
    };
  }, [analyticsData, allPlayInstanceIds]);

  const columnMaxes = useMemo(() => {
    let maxTotal = 0;
    const maxDates: number[] = [];

    filteredAndSortedPlays.forEach((play) => {
      const totalValue = tableMetricView === "reachouts" ? play.totalReachouts : play.totalResponses;
      if (totalValue > maxTotal) maxTotal = totalValue;

      const periodValues =
        tableMetricView === "reachouts"
          ? [...play.timeSeriesReachouts].reverse()
          : [...play.timeSeriesResponses].reverse();

      periodValues.forEach((val, i) => {
        if (maxDates[i] === undefined) maxDates[i] = 0;
        if (val > maxDates[i]) maxDates[i] = val;
      });
    });

    return { maxTotal, maxDates };
  }, [filteredAndSortedPlays, tableMetricView]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDirection("desc");
    }
  };

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    const isActive = sortKey === columnKey;
    const isAsc = sortDirection === "asc";
    return (
      <span className={`${Styles.sortIcon} ${isActive ? Styles.active : ""}`}>
        {isActive && isAsc ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </span>
    );
  };

  const getValueWrapperClassName = ({
    isZero,
    isHigh,
    isHighest,
    isTotal = false,
  }: {
    isZero: boolean;
    isHigh: boolean;
    isHighest: boolean;
    isTotal?: boolean;
  }) => {
    return [
      Styles.valueWrapper,
      isTotal ? Styles.totalColMode : "",
      isZero ? Styles.zero : "",
      !isZero && !isHigh && !isHighest ? Styles.normal : "",
      isHigh ? Styles.high : "",
      isHighest ? Styles.highest : "",
    ]
      .filter(Boolean)
      .join(" ");
  };

  const activeBarMetric = useMemo(() => {
    const dateIndex = parseDateSortIndex(sortKey);

    if (dateIndex !== null) {
      const metricLabel = dateLabelsDesc[dateIndex] ?? `Period ${dateIndex + 1}`;
      const getMetricValue = (play: PlayStats) => {
        const periodValues =
          tableMetricView === "reachouts"
            ? [...play.timeSeriesReachouts].reverse()
            : [...play.timeSeriesResponses].reverse();
        return periodValues[dateIndex] ?? 0;
      };
      const maxValue = filteredAndSortedPlays.reduce((max, play) => Math.max(max, getMetricValue(play)), 0);

      return {
        label: metricLabel,
        maxValue,
        getMetricValue,
        formatValue: (value: number) => value.toLocaleString(),
      };
    }

    if (sortKey === "responseRate") {
      const maxValue = filteredAndSortedPlays.reduce((max, play) => Math.max(max, play.responseRate), 0);
      return {
        label: "Response Rate",
        maxValue,
        getMetricValue: (play: PlayStats) => play.responseRate,
        formatValue: (value: number) => `${value.toFixed(1)}%`,
      };
    }

    if (sortKey === "totalResponses") {
      const maxValue = filteredAndSortedPlays.reduce((max, play) => Math.max(max, play.totalResponses), 0);
      return {
        label: "Responses",
        maxValue,
        getMetricValue: (play: PlayStats) => play.totalResponses,
        formatValue: (value: number) => value.toLocaleString(),
      };
    }

    const useResponsesMetric = tableMetricView === "responses" && sortKey !== "name";
    const defaultLabel = useResponsesMetric ? "Responses" : "Messages Sent";
    const maxValue = filteredAndSortedPlays.reduce((max, play) => {
      const metricValue = useResponsesMetric ? play.totalResponses : play.totalReachouts;
      return Math.max(max, metricValue);
    }, 0);

    return {
      label: defaultLabel,
      maxValue,
      getMetricValue: (play: PlayStats) => (useResponsesMetric ? play.totalResponses : play.totalReachouts),
      formatValue: (value: number) => value.toLocaleString(),
    };
  }, [dateLabelsDesc, filteredAndSortedPlays, sortKey, tableMetricView]);

  const getRateColorClass = (rate: number) => {
    if (rate === 0) return Styles.zero;
    if (rate >= 10) return Styles.high;
    if (rate >= 4) return Styles.medium;
    if (rate >= 2) return Styles.mid;
    if (rate >= 1) return Styles.low;
    return Styles.veryLow;
  };

  const timeRangeDisplayLabel = useMemo(() => {
    if (timeRange === "daily") return "Daily";
    if (timeRange === "monthly") return "Monthly";
    return "Weekly";
  }, [timeRange]);

  const summaryMetrics = useMemo<SummaryMetric[]>(
    () => [
      {
        id: "total-reachouts",
        label: "Total Messages Sent",
        tooltipHeader: "Total Messages Sent",
        tooltipDescription: "Total outreach messages sent",
        value: summaryStatsForPeriod.totalReachouts.toLocaleString(),
        footnote:
          summaryStatsForPeriod.playCount > 0
            ? `${summaryStatsForPeriod.playCount} active sequences contributed in this ${timeRangeDisplayLabel.toLowerCase()} snapshot`
            : `No active sequences contributed in this ${timeRangeDisplayLabel.toLowerCase()} snapshot`,
        icon: "mdi:send-circle",
        tone: "blue",
      },
      {
        id: "total-responses",
        label: "Total Responses",
        tooltipHeader: "Total Responses",
        tooltipDescription: "Replies received across channels",
        value: summaryStatsForPeriod.totalResponses.toLocaleString(),
        footnote:
          summaryStatsForPeriod.totalReachouts > 0
            ? `${((summaryStatsForPeriod.totalResponses / summaryStatsForPeriod.totalReachouts) * 100).toFixed(1)}% of sent outreach received replies`
            : "No replies in this range yet",
        icon: "mdi:message-text",
        tone: "green",
      },
      {
        id: "response-rate",
        label: "Response Rate",
        tooltipHeader: "Response Rate",
        tooltipDescription: "Percentage of reachouts replied to",
        value: `${summaryStatsForPeriod.avgRate.toFixed(1)}%`,
        footnote:
          summaryStatsForPeriod.playCount > 0
            ? `Average reply efficiency across ${summaryStatsForPeriod.playCount} active sequences`
            : "No active sequence activity in this range",
        icon: "mdi:chart-line",
        tone: "purple",
      },
      {
        id: "active-sequences",
        label: "Active Sequences",
        tooltipHeader: "Active Sequences",
        tooltipDescription: "Sequences active in period",
        value: summaryStatsForPeriod.playCount.toLocaleString(),
        footnote:
          summaryStatsForPeriod.playCount > 0
            ? `${(summaryStatsForPeriod.totalReachouts / summaryStatsForPeriod.playCount).toFixed(1)} avg reachouts per active sequence`
            : "No active sequence activity in this range",
        icon: "mdi:playlist-play",
        tone: "orange",
      },
    ],
    [summaryStatsForPeriod, timeRangeDisplayLabel]
  );

  return (
    <div className={Styles.expandedReachoutsResponse}>
      {(isLoading || isFetching) && (
        <div className={Styles.loadingOverlay}>
          <div className={Styles.loadingCard} role="status" aria-live="polite">
            <div className={Styles.spinner} />
            <div className={Styles.loadingCopy}>
              <span className={Styles.loadingTitle}>Refreshing analytics</span>
              <span className={Styles.loadingDescription}>
                Updating KPIs and play performance for your selected cadence.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className={Styles.expandedReachoutsResponseNav}>
        <button className={Styles.expandedReachoutsResponseNavBackBtn} onClick={() => navigate("/dashboard/analytics")}>
          <ArrowLeft size={16} />
        </button>
        <div className={Styles.expandedReachoutsResponseNavBreadcrumb}>
          <span onClick={() => navigate("/dashboard/analytics")}>Analytics</span>
          <ChevronRight size={14} />
          <span className={Styles.current}>Outreach Analysis</span>
        </div>
      </div>

      {/* Header */}
      <div className={Styles.expandedReachoutsResponseHeader}>
        <div className={Styles.expandedReachoutsResponseHeaderTitle}>
          <h1>Outreach Analysis</h1>
          <p>Track outreach effectiveness and response rates across your plays</p>
          {dateRangeLabel && (
            <span className={Styles.summaryPeriodTag}>
              <span className={Styles.summaryPeriodDate}>{dateRangeLabel}</span>
            </span>
          )}
        </div>
        <div className={Styles.expandedReachoutsResponseHeaderControls}>
          <div className={Styles.expandedReachoutsResponseHeaderControlCard}>
            <span className={Styles.expandedReachoutsResponseHeaderControlLabel}>View</span>
            <div className={Styles.expandedReachoutsResponseTabs}>
              <button
                className={Styles.expandedReachoutsResponseTabsTab}
                onClick={() => navigate("/dashboard/analytics/leads-expanded")}
              >
                <Icon icon="mdi:account-group" width={16} height={16} />
                Prospecting
              </button>
              <button className={`${Styles.expandedReachoutsResponseTabsTab} ${Styles.active}`}>
                <Icon icon="mdi:send-circle" width={16} height={16} />
                Outreach
              </button>
            </div>
          </div>
          <div className={Styles.expandedReachoutsResponseHeaderControlCard}>
            <span className={Styles.expandedReachoutsResponseHeaderControlLabel}>Cadence</span>
            <div className={Styles.expandedReachoutsResponseTimeRange}>
              {timeRangeOptions.map((opt) => (
                <button
                  key={opt.value}
                  className={timeRange === opt.value ? Styles.active : ""}
                  onClick={() => setTimeRange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Panel */}
      <section className={Styles.expandedReachoutsResponseSummaryPanel}>
        <div className={Styles.expandedReachoutsResponseSummaryPanelStats}>
          {summaryMetrics.map((metric) => {
            const summaryStatClassName = [Styles.expandedReachoutsResponseSummaryStat, Styles[metric.tone]].join(" ");
            const summaryStatIconClassName = [
              Styles.expandedReachoutsResponseSummaryStatIcon,
              Styles[metric.tone],
            ].join(" ");

            return (
              <article key={metric.id} className={summaryStatClassName}>
                <div className={Styles.expandedReachoutsResponseSummaryStatHead}>
                  <div className={Styles.expandedReachoutsResponseSummaryStatLabel}>
                    <span>{metric.label}</span>
                    <Tooltip header={metric.tooltipHeader} description={metric.tooltipDescription} placement="top">
                      <Info size={14} />
                    </Tooltip>
                  </div>
                  <div className={summaryStatIconClassName}>
                    <Icon icon={metric.icon} width={18} height={18} />
                  </div>
                </div>

                <div className={Styles.expandedReachoutsResponseSummaryStatValueRow}>
                  <span className={Styles.expandedReachoutsResponseSummaryStatValue}>{metric.value}</span>
                </div>

                <p className={Styles.expandedReachoutsResponseSummaryStatFootnote}>{metric.footnote}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Table Section */}
      <div className={Styles.expandedReachoutsResponseTableSection} style={tableSectionStyle}>
        <div ref={tableHeaderRef} className={Styles.expandedReachoutsResponseTableSectionHeader}>
          <div className={Styles.titleWrapper}>
            <h3>Performance by Play</h3>
            <div className={Styles.expandedReachoutsResponseTabs}>
              <button
                className={`${Styles.expandedReachoutsResponseTabsTab} ${tableMetricView === "reachouts" ? Styles.active : ""}`}
                onClick={() => setTableMetricView("reachouts")}
              >
                Messages Sent
              </button>
              <button
                className={`${Styles.expandedReachoutsResponseTabsTab} ${tableMetricView === "responses" ? Styles.active : ""}`}
                onClick={() => setTableMetricView("responses")}
              >
                Responses
              </button>
            </div>
          </div>
          <div className={Styles.searchBox}>
            <Search size={16} />
            <input
              type="text"
              placeholder="Search plays..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className={Styles.expandedReachoutsResponseTableSectionStickyHeader}>
          <div
            ref={tableHeaderScrollRef}
            className={Styles.expandedReachoutsResponseTableSectionStickyHeaderScroll}
            onScroll={() => handleHorizontalScroll("header")}
          >
            <table className={Styles.headerTable}>
              {renderTableColGroup()}
              <thead>
                <tr>{renderTableHeaderCells()}</tr>
              </thead>
            </table>
          </div>
        </div>

        <div
          ref={tableBodyScrollRef}
          className={Styles.expandedReachoutsResponseTableSectionWrapper}
          onScroll={() => handleHorizontalScroll("body")}
        >
          <table className={Styles.bodyTable}>
            {renderTableColGroup()}
            <tbody>
              {filteredAndSortedPlays.length === 0 ? (
                <tr>
                  <td colSpan={3 + dateLabelsDesc.length} className={Styles.emptyState}>
                    {searchQuery ? "No plays match your search" : "No play data available"}
                  </td>
                </tr>
              ) : (
                filteredAndSortedPlays.map((play) => {
                  const periodValues =
                    tableMetricView === "reachouts"
                      ? [...play.timeSeriesReachouts].reverse()
                      : [...play.timeSeriesResponses].reverse();
                  const totalValue = tableMetricView === "reachouts" ? play.totalReachouts : play.totalResponses;
                  const PlayIconComponent = getIconForPlay(play.name);

                  const isHighestTotal = totalValue === columnMaxes.maxTotal && totalValue > 0;
                  const isHighTotal = totalValue > 0 && totalValue >= columnMaxes.maxTotal * 0.6 && !isHighestTotal;
                  const isZeroTotal = totalValue === 0;
                  const activeMetricValue = activeBarMetric.getMetricValue(play);
                  const activeMetricDisplayValue = activeBarMetric.formatValue(activeMetricValue);
                  const totalSharePercentage =
                    activeBarMetric.maxValue > 0 && activeMetricValue > 0
                      ? Math.max((activeMetricValue / activeBarMetric.maxValue) * 100, 2.5)
                      : 0;
                  const totalValueClassName = getValueWrapperClassName({
                    isZero: isZeroTotal,
                    isHigh: isHighTotal,
                    isHighest: isHighestTotal,
                    isTotal: true,
                  });

                  return (
                    <tr key={play.id}>
                      <td className={Styles.stickyCol}>
                        <div className={Styles.playCell}>
                          <div className={Styles.iconBadge} style={{ backgroundColor: play.color }}>
                            <PlayIconComponent size={14} strokeWidth={2.5} color="white" />
                          </div>
                          <div className={Styles.playCellContent}>
                            <div className={Styles.playCellHeader}>
                              <span className={Styles.name} title={play.name}>
                                {play.name}
                              </span>
                              <span className={Styles.playTotalBadge}>{activeMetricDisplayValue}</span>
                            </div>
                            <div className={Styles.playMetricRail}>
                              <div
                                className={Styles.playMetricFill}
                                style={{ width: `${totalSharePercentage}%`, backgroundColor: play.color }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className={Styles.numberCell}>
                        <span className={totalValueClassName}>{totalValue.toLocaleString()}</span>
                      </td>
                      <td>
                        <span className={`${Styles.rateBadge} ${getRateColorClass(play.responseRate)}`}>
                          {play.responseRate.toFixed(1)}%
                        </span>
                      </td>
                      {periodValues.map((val, i) => {
                        const maxColVal = columnMaxes.maxDates[i];
                        const isHighest = val === maxColVal && val > 0;
                        const isHigh = val > 0 && val >= maxColVal * 0.6 && !isHighest;
                        const isZero = val === 0;
                        const periodValueClassName = getValueWrapperClassName({
                          isZero,
                          isHigh,
                          isHighest,
                        });
                        const periodLabel = dateLabelsDesc[i] ?? `Period ${i + 1}`;

                        return (
                          <td key={i} className={Styles.numberCell}>
                            <span className={periodValueClassName} title={periodLabel}>
                              {val.toLocaleString()}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ExpandedReachoutsResponse;
