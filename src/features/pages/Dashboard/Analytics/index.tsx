import React, { useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import "./index.scss";
import KPICards from "./components/KPICards";
// import CampaignMetrics from "./components/archived-widgets/CampaignMetrics";
import CountryWidget from "./components/CountryWidget";
import CreditsSpent from "./components/CreditsSpent";

import LeadsQualificationChart from "./components/LeadsQualificationChart";
import ReachoutsResponsesChart from "./components/ReachoutsResponsesChart";
import LeadsPopulationPending from "@components/LeadsPopulationPending";
import { useFetchUserQuery } from "@services/api";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import { useCompanyId } from "@hooks/use-company-id";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { getPlayColorScheme } from "@utils/color-scheme";

const Analytics: React.FC = () => {
  // const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [kpiPeriod, setKpiPeriod] = useState<string>("weekly");
  const selectedPlays: { playId: string; template_mapped: boolean }[] = [];

  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();
  const onboardingStatus = user?.company?.onboarding_status;
  const companyId = useCompanyId();

  // Fetch plays data
  const { data: plays } = useGetCompanyPlaysQuery({ companyId: companyId || "" }, { skip: !companyId });

  // const handleRefresh = async () => {
  //   setIsRefreshing(true);
  //   await new Promise((resolve) => setTimeout(resolve, 1000));
  //   setIsRefreshing(false);
  // };

  const handleKpiTimeFilterChange = (period: string) => {
    setKpiPeriod(period.toLowerCase());
  };

  const kpiDateRangeLabel = useMemo(() => {
    const now = new Date();
    const format = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

    if (kpiPeriod === "weekly") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return `${format(start)} – ${format(now)}`;
    }
    // Monthly: last 30 days
    const start = new Date(now);
    start.setDate(now.getDate() - 29);
    return `${format(start)} – ${format(now)}`;
  }, [kpiPeriod]);

  // Generate play colors mapping using existing color scheme utility
  const getPlayColors = () => {
    const playColors: { [key: string]: string } = {};
    // For now, we'll use play IDs to generate consistent colors
    // In a real implementation, you'd want to get the actual play titles
    selectedPlays?.forEach((play) => {
      playColors[play.playId] = getPlayColorScheme(play.playId).primary;
    });
    return playColors;
  };

  // Show LeadsPopulationPending if onboarding is in progress
  if (onboardingStatus === "lead_population_pending") {
    return (
      <div className="compact-analytics-page">
        <div className="analytics-container">
          <section className="kpi-section-with-controls">
            <div className="kpi-controls">
              <div className="kpi-controls-left">
                <h2 className="kpi-title">{activeCompany ? `${activeCompany.name} - Dashboard` : "Dashboard"}</h2>
              </div>
            </div>
          </section>
          <LeadsPopulationPending
            variant="minimal"
            title="Your Analytics Are Brewing"
            description="We're preparing your analytics dashboard. This will be ready once your leads are populated."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="compact-analytics-page">
      <div className="analytics-container">
        {/* Page Header */}
        {/* <header className="analytics-header">
          <h2 className="page-title">{activeCompany ? `${ activeCompany.name } - Dashboard` : "Dashboard"}</h2>
          <button
            className={`refresh - btn ${ isRefreshing ? "loading" : "" } `}
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Refresh analytics data"
          >
            <RefreshCw size={16} className={isRefreshing ? "spinning" : ""} />
          </button>
        </header> */}

        {/* KPI Metrics Section - Wrapped in styled container */}
        <section className="kpi-metrics-section">
          <div className="kpi-section-card">
            <div className="kpi-section-header">
              <div className="kpi-header-left">
                <div className="kpi-icon">
                  <Icon icon="mdi:chart-pie" width={24} height={24} color="#38bdf8" aria-hidden />
                </div>
                <div className="kpi-header-text">
                  <h3 className="section-title">Key Performance Indicators</h3>
                  <div className="kpi-header-meta">
                    <p className="section-subtitle">Track your core metrics at a glance</p>
                  </div>
                </div>
              </div>
              <div className="kpi-header-right">
                <div className="time-filter-wrapper">
                  <span className="kpi-date-range-tag" aria-label={`Date range: ${kpiDateRangeLabel}`}>
                    {kpiDateRangeLabel}
                  </span>
                  <div className="time-range-selector">
                    <button
                      className={`range-btn ${kpiPeriod === "weekly" ? "active" : ""}`}
                      onClick={() => handleKpiTimeFilterChange("Weekly")}
                    >
                      Weekly
                    </button>
                    <button
                      className={`range-btn ${kpiPeriod === "monthly" ? "active" : ""}`}
                      onClick={() => handleKpiTimeFilterChange("Monthly")}
                    >
                      Monthly
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="kpi-divider"></div>
            <KPICards period={kpiPeriod} activeCompany={activeCompany} />
          </div>
        </section>

        {/* Play-Based Analytics Section */}
        <section className="play-analytics-section">
          <div className="play-analytics-content">
            <div className="play-charts-grid">
              <div className="chart-card full-width">
                <LeadsQualificationChart
                  selectedPlays={selectedPlays.map((play) => play.playId)}
                  playColors={getPlayColors()}
                  plays={plays}
                />
              </div>
              <div className="chart-card full-width">
                <ReachoutsResponsesChart selectedPlays={selectedPlays} playColors={getPlayColors()} plays={plays} />
              </div>
            </div>
          </div>
        </section>

        {/* Combined Geo & Credits Section */}
        <section className="geo-credits-section">
          <div className="geo-credits-grid">
            {/* Left: Country Widget (Larger) */}
            <div className="geo-widget-container">
              <CountryWidget className="full-width-widget" />
            </div>

            {/* Right: Credits Spent (Smaller) */}
            <div className="credits-widget-container">
              <CreditsSpent />
            </div>
          </div>
        </section>

        {/* ARCHIVED WIDGETS - Commented out for future redesign */}
        {/* <section className="section top-priority-row">
            <div className="top-priority-grid">
              <div className="widget-container campaign-container">
                <CampaignMetrics activeCompany={activeCompany} />
              </div>
              <div className="widget-container distribution-container">
                <QualifiedLeadsDistribution activeCompany={activeCompany} />
              </div>
            </div>
          </section>
          <div className="widget-container leads-container">
            <LeadsGenerated activeCompany={activeCompany} />
          </div> */}
      </div>
    </div>
  );
};

export default Analytics;
