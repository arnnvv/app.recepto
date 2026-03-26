import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { Icon } from "@iconify/react";
import { Search, Expand, X } from "lucide-react";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { useCompanyId } from "@hooks/use-company-id";
import { useGetLeadsQualificationAnalyticsQuery } from "@services/api/backend/analytics";
import { useFetchUserQuery } from "@services/api/backend/auth";
import "./index.scss";
import { Plays } from "@app/types/model/plays";

type PlayInstanceWithVolume = Omit<Plays["instances"][number], "volume"> & { volume: number };

interface LeadsQualificationChartProps {
  selectedPlays: string[];
  playColors?: { [playId: string]: string };
  plays?: Plays[];
}

const LeadsQualificationChart: React.FC<LeadsQualificationChartProps> = ({
  selectedPlays: _selectedPlays,
  plays = [],
}) => {
  const navigate = useNavigate();
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("weekly");

  // Internal state for managing selected plays from the right-side list
  const [internalSelectedPlays, setInternalSelectedPlays] = useState<string[]>([]);
  const [playSearchQuery, setPlaySearchQuery] = useState<string>("");

  // Scroll state for fade effects
  const [scrollState, setScrollState] = useState({ showTopFade: false, showBottomFade: false });
  const playsListRef = useRef<HTMLDivElement>(null);

  const companyId = useCompanyId();

  // Handle scroll for fade effects
  const handleScroll = useCallback(() => {
    const container = playsListRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const hasScroll = scrollHeight > clientHeight;

    setScrollState({
      showTopFade: hasScroll && scrollTop > 0,
      showBottomFade: hasScroll && scrollTop < scrollHeight - clientHeight - 1,
    });
  }, []);

  // Fetch analytics data based on INTERNAL selection (for chart)
  const {
    data: analyticsData,
    isLoading,
    isFetching,
  } = useGetLeadsQualificationAnalyticsQuery(
    {
      companyId: companyId!,
      duration: selectedTimeRange,
      playIds: internalSelectedPlays.length > 0 ? internalSelectedPlays : undefined,
    },
    {
      skip: !companyId,
    }
  );

  // Fetch unfiltered analytics for sidebar volume badges (by_play has all plays when no playIds)
  const { data: sidebarAnalyticsData } = useGetLeadsQualificationAnalyticsQuery(
    {
      companyId: companyId!,
      duration: selectedTimeRange,
    },
    {
      skip: !companyId,
    }
  );

  // Sorted plays with lead volume (DESC) for sidebar
  const topPlays = useMemo(() => {
    const allInstances = plays.flatMap((p) => p.instances || []).filter((p) => p.is_active === true);
    const byPlay = sidebarAnalyticsData?.by_play ?? {};
    return [...allInstances]
      .map((instance) => ({
        ...instance,
        volume: byPlay[instance.id]?.total_leads ?? 0,
      }))
      .sort((a, b) => (b.volume as number) - (a.volume as number));
  }, [plays, sidebarAnalyticsData?.by_play]);

  useEffect(() => {
    setInternalSelectedPlays([]);
  }, [plays]);

  useEffect(() => {
    const timer = setTimeout(handleScroll, 100);
    return () => clearTimeout(timer);
  }, [topPlays, handleScroll, playSearchQuery]);

  // Toggle play selection
  const togglePlay = (playId: string) => {
    setInternalSelectedPlays((prev) => {
      if (prev.includes(playId)) {
        return prev.filter((id) => id !== playId);
      } else {
        return [...prev, playId];
      }
    });
  };

  // Define custom time options for this component
  const timeOptions = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
  ];

  const dateRangeLabel = useMemo(() => {
    const format = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

    if (analyticsData?.time_series && analyticsData.time_series.length > 0) {
      const dates = analyticsData.time_series.map((item) => new Date(item.date));
      const first = new Date(Math.min(...dates.map((d) => d.getTime())));
      const last = selectedTimeRange === "weekly" ? new Date() : new Date(Math.max(...dates.map((d) => d.getTime())));
      if (first.toDateString() === last.toDateString()) {
        return format(last);
      }
      return `${format(first)} – ${format(last)}`;
    }

    const now = new Date();
    if (selectedTimeRange === "daily") return format(now);
    if (selectedTimeRange === "weekly") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return `${format(start)} – ${format(now)}`;
    }
    const start = new Date(now);
    start.setDate(now.getDate() - 29);
    return `${format(start)} – ${format(now)}`;
  }, [selectedTimeRange, analyticsData?.time_series]);

  // Helper function to get play name by ID
  const getPlayName = (playId: string): string => {
    const instance = plays.flatMap((play) => play.instances).find((instance) => instance.id === playId);
    return instance?.title || "";
  };

  // Helper function to get play primary color
  const getPlayPrimaryColor = (playId: string): string => {
    const instance = plays.flatMap((play) => play.instances).find((instance) => instance.id === playId);
    return getPlayColorScheme(instance?.id || playId || "").primary;
  };

  // Prepare Highcharts options
  const options = useMemo((): Highcharts.Options => {
    if (!analyticsData || !analyticsData.time_series) {
      return {};
    }

    const barWidth =
      selectedTimeRange === "monthly"
        ? { pointWidth: 54, maxPointWidth: 72 }
        : selectedTimeRange === "weekly"
          ? { pointWidth: 48, maxPointWidth: 64 }
          : { pointWidth: 32, maxPointWidth: 40 };

    const categories: string[] = [];
    const leadsData: { [key: string]: number[] } = {};
    const fullOptimizedDates: string[] = []; // Store full date string for tooltip title

    const qualifiedLeadsData: number[] = [];
    const barTopData: number[] = []; // Top of each bar (for label positioning)

    // Determine which plays to show: selected plays or all plays with data
    const playsToShow: string[] =
      internalSelectedPlays.length > 0
        ? internalSelectedPlays
        : analyticsData.by_play
          ? Object.keys(analyticsData.by_play).filter((playId) => {
              // Only include plays that have at least some data
              const playData = analyticsData.by_play![playId];
              return playData && playData.time_series && playData.time_series.length > 0;
            })
          : [];

    // Helper function to normalize dates for comparison (remove time component if present)
    const normalizeDate = (dateStr: string): string => {
      return new Date(dateStr).toISOString().split("T")[0];
    };

    // Initialize play data arrays
    playsToShow.forEach((playId) => {
      leadsData[playId] = [];
    });

    // If no plays to show, initialize default data array
    const useDefaultView = playsToShow.length === 0;
    if (useDefaultView) {
      leadsData["default"] = [];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    analyticsData.time_series.forEach((item, index) => {
      const date = new Date(item.date);
      let period: string;
      let fullDate: string;

      // Format period based on time range
      if (selectedTimeRange === "daily") {
        period = `${date.toLocaleString("default", { month: "short" })} ${date.getDate()}`;
        fullDate = date.toLocaleString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        });
      } else if (selectedTimeRange === "weekly") {
        const startDate = new Date(date);
        startDate.setHours(0, 0, 0, 0);
        const isLastItem = index === analyticsData.time_series.length - 1;
        const endDate = isLastItem
          ? today
          : (() => {
              const end = new Date(startDate);
              end.setDate(end.getDate() + 6);
              return end;
            })();
        const startStr = startDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        const endStr = endDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        period =
          startDate.getMonth() === endDate.getMonth() && startDate.getFullYear() === endDate.getFullYear()
            ? `${startDate.getDate()}–${endDate.getDate()} ${startDate.toLocaleDateString("en-GB", { month: "short" })}`
            : `${startStr} – ${endStr}`;
        fullDate = period;
      } else {
        period = item.month ?? "";
        fullDate = item.month ? `${period} ${date.getFullYear()}` : "";
      }

      categories.push(period);
      fullOptimizedDates.push(fullDate);

      // Populate stacked bar data
      if (useDefaultView) {
        // Default view: show total leads from main time series
        leadsData["default"].push(item.total_leads || 0);
      } else {
        // Show individual plays
        playsToShow.forEach((playId) => {
          const playData = analyticsData.by_play?.[playId];
          // Use normalized date comparison to handle potential time component differences
          const playTimePoint = playData?.time_series?.find(
            (ts) => normalizeDate(ts.date) === normalizeDate(item.date)
          );
          leadsData[playId].push(playTimePoint ? playTimePoint.total_leads : 0);
        });
      }

      // Populate qualified leads data
      let totalQualifiedForPeriod = 0;
      let totalLeadsForPeriod = 0;
      if (useDefaultView) {
        totalQualifiedForPeriod = item.total_unlocked || 0;
        totalLeadsForPeriod = item.total_leads || 0;
      } else {
        playsToShow.forEach((playId) => {
          const playData = analyticsData.by_play?.[playId];
          const playTimePoint = playData?.time_series?.find(
            (ts) => normalizeDate(ts.date) === normalizeDate(item.date)
          );
          totalQualifiedForPeriod += playTimePoint?.total_unlocked || 0;
          totalLeadsForPeriod += playTimePoint?.total_leads || 0;
        });
      }
      qualifiedLeadsData.push(totalQualifiedForPeriod);
      barTopData.push(totalLeadsForPeriod);
    });

    const series: Highcharts.SeriesOptionsType[] = [];

    // Add stacked column series
    if (useDefaultView) {
      // Default view: single series
      series.push({
        type: "column",
        name: "Leads Found",
        data: leadsData["default"],
        color: "#38BDF8",
        stack: "leads",
        borderColor: "var(--background-color, #ffffff)",
        borderWidth: 1,
        borderRadius: 4,
        pointWidth: barWidth.pointWidth,
      });
    } else {
      // Show individual plays as stacked columns
      playsToShow.forEach((playId, index) => {
        const isLastSeries = index === playsToShow.length - 1;
        series.push({
          type: "column",
          name: getPlayName(playId),
          data: leadsData[playId],
          color: getPlayPrimaryColor(playId),
          stack: "leads",
          // Style for stacked segments - only top segment gets rounded corners
          borderColor: "var(--background-color, #ffffff)",
          borderWidth: 1,
          borderRadius: isLastSeries ? 4 : 0,
          pointWidth: barWidth.pointWidth,
        });
      });
    }

    // Phantom column for scatter data labels (not shown in legend)
    series.push({
      type: "column",
      name: "Qualified (per period)",
      data: qualifiedLeadsData.map(() => 0),
      color: "#8B5CF6",
      stack: "leads",
      pointWidth: 0,
      borderWidth: 0,
      showInLegend: false,
      legendIndex: 2,
      enableMouseTracking: false,
    });
    series.push({
      type: "scatter",
      name: "Qualified labels",
      xAxis: 0,
      yAxis: 1,
      data: qualifiedLeadsData.map((value, i) => ({
        x: i,
        y: value,
        qualifiedCount: qualifiedLeadsData[i],
      })),
      marker: { enabled: false },
      showInLegend: false,
      enableMouseTracking: false,
      dataLabels: {
        enabled: true,
        backgroundColor: "rgba(255, 255, 255, 0.96)",
        borderColor: "#E9D5FF",
        borderRadius: 10,
        borderWidth: 1,
        color: "#8B5CF6",
        padding: 3,
        style: { fontSize: "13px", fontWeight: "700", textOutline: "none" },
        verticalAlign: "top",
        y: -14,
        crop: false,
        allowOverlap: true,
        formatter: function () {
          const pt = this as Highcharts.Point & { qualifiedCount?: number };
          const count = pt.qualifiedCount ?? 0;
          return count > 0 ? String(count) : "";
        },
      },
    });

    // Add Qualified Leads Spline Series (color matches KPI Prospecting Funnel: Leads Qualified)
    series.push({
      type: "spline",
      name: "Qualified Leads",
      data: qualifiedLeadsData,
      yAxis: 1, // Use secondary axis
      color: "#8B5CF6",
      lineWidth: 2,
      marker: {
        enabled: true,
        symbol: "circle",
        radius: 5,
        fillColor: "#8B5CF6",
        lineColor: "#ffffff",
        lineWidth: 3, // White stroke width 3
      },
      states: {
        hover: {
          lineWidth: 3,
        },
      },
    });

    return {
      accessibility: { enabled: false },
      chart: {
        type: "column",
        backgroundColor: "transparent",
        style: {
          fontFamily: '"Apercu Pro", "Helvetica Neue", Helvetica, Tahoma, Geneva, Arial, sans-serif',
        },
        height: 320,
        plotBorderWidth: 0,
        spacingTop: 10,
        spacingBottom: 10,
        plotBorderColor: "#cccccc",
      },
      title: {
        text: undefined,
      },
      credits: {
        enabled: false,
      },
      legend: {
        enabled: true,
        align: "left",
        verticalAlign: "top",
        layout: "horizontal",
        floating: false,
        itemStyle: {
          color: "#6B7280",
          fontWeight: "500",
          fontSize: "12px",
          fontFamily: '"Apercu Pro", "Helvetica Neue", Helvetica, Tahoma, Geneva, Arial, sans-serif',
        },
        itemDistance: 12,
        symbolRadius: 3,
        padding: 4,
        margin: 8,
        itemMarginBottom: 4, // Bottom spacing for legend items
        labelFormatter: function (this: Highcharts.Point | Highcharts.Series) {
          const name = "name" in this && typeof this.name === "string" ? this.name : "";
          if (name === "Leads Found" && analyticsData?.total_leads != null) {
            return `${name} (${analyticsData.total_leads.toLocaleString()})`;
          }
          if (name === "Qualified Leads" && analyticsData?.total_unlocked != null) {
            return `${name} (${analyticsData.total_unlocked.toLocaleString()})`;
          }
          return name;
        },
      },
      xAxis: {
        categories: categories,
        crosshair: {
          width: 1,
          color: "rgba(0,0,0,0.1)",
        },
        lineColor: "var(--chart-axis-line-color, #333333)",
        lineWidth: 1,
        tickColor: "var(--chart-axis-line-color, #333333)",
        tickWidth: 1,
        tickLength: 6,
        labels: {
          style: {
            color: "var(--chart-axis-label-color, #6B7280)",
            fontSize: "12px",
            fontFamily: '"Apercu Pro", "Helvetica Neue", Helvetica, Tahoma, Geneva, Arial, sans-serif',
          },
          y: 20,
        },
      },
      yAxis: [
        {
          // Primary yAxis (Leads Found) - left
          title: {
            text: undefined,
          },
          opposite: false,
          gridLineColor: "var(--chart-grid-line-color, #e6e6e6)",
          gridLineWidth: 1,
          gridLineDashStyle: "Solid",
          labels: {
            style: {
              color: "var(--chart-axis-label-color, #6B7280)",
              fontSize: "12px",
              fontFamily: '"Apercu Mono", "Lucida Console", Monaco, "Courier New", Courier, monospace',
            },
            x: -8,
          },
          tickAmount: 6,
          min: 0,
        },
        {
          // Secondary yAxis (Qualified Leads) - right
          title: {
            text: undefined,
          },
          linkedTo: 0,
          opposite: true,
          gridLineWidth: 0, // No grid lines for secondary axis to avoid clutter
          labels: {
            style: {
              color: "var(--chart-axis-label-color, #6B7280)",
              fontSize: "12px",
              fontFamily: '"Apercu Mono", "Lucida Console", Monaco, "Courier New", Courier, monospace',
            },
            x: 8,
          },
        },
      ],
      tooltip: {
        shared: true,
        useHTML: true,
        backgroundColor: "transparent",
        borderWidth: 0,
        shadow: false,
        padding: 0,
        outside: true,
        formatter: function () {
          const point = this as any;
          if (!point.points || point.points.length === 0) return "";

          const index = point.points[0].point.index;
          const date = fullOptimizedDates[index];
          let totalLeads = 0;
          let qualifiedLeadsValue: number | undefined;

          // Get all column points for stacked bar breakdown
          const columnPoints = point.points.filter((p: any) => p.series.type === "column");

          // Calculate totals
          point.points.forEach((p: any) => {
            if (p.series.type === "column") {
              totalLeads += (p.y as number) || 0;
            }
            if (p.series.type === "spline" && p.series.name === "Qualified Leads") {
              qualifiedLeadsValue = p.y as number;
            }
          });

          // Build play breakdown rows
          const playRows = columnPoints
            .map(
              (p: any) => `
                        <div style="display: flex; align-items: center; gap: 8px; padding: 4px 0;">
                            <span style="width: 10px; height: 10px; border-radius: 2px; background: ${p.series.color}; flex-shrink: 0;"></span>
                            <span style="flex: 1; color: #374151; font-size: 13px;">${p.series.name}</span>
                            <span style="font-weight: 600; color: #111827; font-size: 13px;">${p.y || 0}</span>
                        </div>
                    `
            )
            .join("");

          const tooltipHtml = `
<div style="background: #fff; border-radius: 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.15); padding: 12px 14px; min-width: 180px; font-family: 'Inter', -apple-system, sans-serif;">
    <div style="font-size: 12px; color: #6B7280; margin-bottom: 10px;">${date}</div>
    
    <div style="border-bottom: 1px solid #E5E7EB; padding-bottom: 8px; margin-bottom: 8px;">
        ${playRows}
    </div>
    
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0;">
        <span style="font-size: 13px; color: #6B7280;">Total Generated</span>
        <span style="font-weight: 700; color: #111827; font-size: 14px;">${totalLeads}</span>
    </div>
    
    ${
      qualifiedLeadsValue !== undefined
        ? `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; margin-top: 4px;">
        <span style="font-size: 13px; color: #8B5CF6;">Qualified</span>
        <span style="font-weight: 700; color: #8B5CF6; font-size: 14px;">${qualifiedLeadsValue}</span>
    </div>
    `
        : ""
    }
</div>`;

          return tooltipHtml;
        },
      },
      plotOptions: {
        column: {
          stacking: "normal",
          borderRadius: 4,
          borderWidth: 1,
          borderColor: "var(--background-color, #ffffff)",
          pointPadding: 0.05,
          groupPadding: 0.1,
          maxPointWidth: barWidth.maxPointWidth,
        },
      },
      series: series,
    };
  }, [analyticsData, internalSelectedPlays, selectedTimeRange, plays]);

  // Collapse state for the chart body
  const [isCollapsed] = useState(false);

  const renderHeader = () => (
    <div className="chart-header">
      <div className="chart-title-section">
        <div className="card-icon-container">
          <Icon icon="mdi:chart-bar" width={26} height={26} color="#7856FF" aria-hidden />
        </div>
        <div className="chart-title-wrapper">
          <h3 className="chart-title">Prospecting - Accounts in Pipeline</h3>
          <div className="chart-header-meta">
            <span className="chart-subtitle">Leads Found vs. Leads Qualified</span>
          </div>
        </div>
      </div>
      <div className="chart-controls">
        <span className="kpi-date-range-tag" aria-label={`Date range: ${dateRangeLabel}`}>
          {dateRangeLabel}
        </span>
        <div className="time-range-selector">
          {timeOptions.map((opt) => (
            <button
              key={opt.value}
              className={`range-btn ${selectedTimeRange === opt.value ? "active" : ""}`}
              onClick={() => setSelectedTimeRange(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Expand to tabular view */}
        <button
          className="header-action-btn expand-btn"
          onClick={() => navigate("leads-expanded")}
          title="Open tabular view"
          aria-label="Open tabular view"
        >
          <Expand size={16} strokeWidth={1.5} />
          <span className="expand-btn-label">Compare Plays</span>
        </button>
      </div>
    </div>
  );

  // Render logic
  return (
    <div className={`leads-qualification-chart ${isCollapsed ? "collapsed" : ""}`}>
      {renderHeader()}

      {!isCollapsed && (
        <div className="chart-body-wrapper">
          {/* Main Chart Area */}
          <div className="chart-main-area">
            {isLoading || isFetching ? (
              <div className="chart-loading chart-loading--shimmer">
                <div className="chart-loading-shimmer" />
                <p>Loading chart data...</p>
              </div>
            ) : !analyticsData || !analyticsData.time_series ? (
              <div className="chart-empty">
                <p>No data available for the selected time range</p>
              </div>
            ) : (
              <div className="chart-container">
                <HighchartsReact highcharts={Highcharts} options={options} />
              </div>
            )}
          </div>

          {/* Right Side Plays List/Legend */}
          <div className="chart-side-legend">
            <div className="chart-side-legend-header">
              <div className="play-search-input">
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Search plays..."
                  value={playSearchQuery}
                  onChange={(e) => setPlaySearchQuery(e.target.value)}
                  aria-label="Search plays"
                />
              </div>
              {(internalSelectedPlays.length > 0 || playSearchQuery) && (
                <button
                  type="button"
                  className="chart-side-legend-clear-filters"
                  onClick={() => {
                    setInternalSelectedPlays([]);
                    setPlaySearchQuery("");
                  }}
                  aria-label={`Clear all filters${internalSelectedPlays.length > 0 ? ` (${internalSelectedPlays.length} selected)` : ""}`}
                >
                  <X size={12} aria-hidden />
                  <span>Clear all</span>
                </button>
              )}
            </div>
            <div className="plays-list-wrapper">
              {scrollState.showTopFade && <div className="fade-overlay fade-top" />}
              <div className="plays-list" ref={playsListRef} onScroll={handleScroll}>
                {topPlays.filter((p) => p.title?.toLowerCase().includes(playSearchQuery.toLowerCase())).length > 0 ? (
                  topPlays
                    .filter((p) => p.title?.toLowerCase().includes(playSearchQuery.toLowerCase()))
                    .map((play) => {
                      const isSelected = internalSelectedPlays.includes(play.id);
                      const color = getPlayPrimaryColor(play.id) || "#7856FF";
                      const colorScheme = getPlayColorScheme(play.id ?? "");
                      const PlayIconComponent = getIconForPlay(play.title ?? "");
                      return (
                        <div
                          key={play.id}
                          className={`play-item ${isSelected ? "selected" : ""}`}
                          onClick={() => togglePlay(play.id)}
                        >
                          <div
                            className="checkbox-custom"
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
                          <div
                            className="chart-legend-play-icon-badge"
                            style={{ backgroundColor: colorScheme.primary }}
                          >
                            <PlayIconComponent
                              className="chart-legend-play-icon"
                              size={14}
                              strokeWidth={2.5}
                              color="white"
                            />
                          </div>
                          <span className="play-name" title={play.title}>
                            {play.title}
                          </span>
                          {(play as PlayInstanceWithVolume).volume > 0 && (
                            <span className="play-volume-badge">
                              {(play as PlayInstanceWithVolume).volume.toLocaleString()}
                            </span>
                          )}
                        </div>
                      );
                    })
                ) : (
                  <div className="no-plays-message">
                    {playSearchQuery ? "No plays match search" : "No plays available"}
                  </div>
                )}
              </div>
              {scrollState.showBottomFade && <div className="fade-overlay fade-bottom" />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadsQualificationChart;
