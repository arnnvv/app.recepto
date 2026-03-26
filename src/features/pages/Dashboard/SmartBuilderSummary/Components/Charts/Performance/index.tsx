import React, { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from "recharts";
import Styles from "./index.module.scss";
import Avatar from "@components/Avatar";
import { SmartBuilderCampaign } from "@app/types/model/smartbuilder-summary";
import CampaignEmptyStateIcon from "@assets/icons/new/campaign.svg";

type CampaignData = {
  name: string;
  value: number;
};

type CampaignPerformanceProps = {
  campaignPerformance: SmartBuilderCampaign[];
  timeframe: number;
};

const CampaignPerformance = (props: CampaignPerformanceProps) => {
  const { campaignPerformance, timeframe } = props;
  const [hoveredCampaign, setHoveredCampaign] = useState<SmartBuilderCampaign | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  const handleMouseEnter = (campaign: SmartBuilderCampaign, event: React.MouseEvent) => {
    setHoveredCampaign(campaign);
    setTooltipPosition({ x: event.clientX, y: event.clientY });
  };

  const handleMouseLeave = () => {
    setHoveredCampaign(null);
  };

  const COLORS = {
    Replies: "#2859DF",
    Reachouts: "#8BB5FF",
    Added: "#E0EBFF",
  };

  return (
    <div className={Styles.campaignPerformance}>
      <div className={Styles.campaignPerformanceHeader}>
        <h3 className={Styles.campaignPerformanceHeaderTitle}>Campaign Performance Comparison</h3>
        <p className={Styles.campaignPerformanceHeaderSubtitle}>Since last {timeframe} day visit</p>
      </div>

      <div className={Styles.campaignPerformanceList}>
        {campaignPerformance.length === 0 ? (
          <div className={Styles.campaignPerformanceEmpty}>
            <img src={CampaignEmptyStateIcon} alt="Campaign Empty State" />
            <p className={Styles.campaignPerformanceEmptyText}>No campaigns found</p>
            <p className={Styles.campaignPerformanceEmptySubtext}>
              Once you have active campaigns, you'll see a performance comparison here.
            </p>
          </div>
        ) : (
          <>
            {campaignPerformance.map((campaign) => {
              const campaignData: CampaignData[] = [
                {
                  name: "Added",
                  value: campaign.updates.added,
                },
                {
                  name: "Reachouts",
                  value: campaign.updates.reach_outs,
                },
                {
                  name: "Replies",
                  value: campaign.updates.replies,
                },
              ];

              campaignData.sort((campaign1, campaign2) => campaign1.value - campaign2.value);
              let accumulatedSum = 0;
              campaignData.forEach((campaignDataPoint) => {
                campaignDataPoint.value -= accumulatedSum;
                accumulatedSum += campaignDataPoint.value;
              });

              const campaignBarGraphData = campaignData.reduce(
                (accumulator, currentCampaign) => {
                  accumulator[currentCampaign.name] = currentCampaign.value;
                  return accumulator;
                },
                { name: campaign.name } as Record<string, number | string>
              );

              return (
                <div
                  key={campaign.name}
                  className={Styles.campaignPerformanceItem}
                  onMouseEnter={(e) => handleMouseEnter(campaign, e)}
                  onMouseLeave={handleMouseLeave}
                >
                  <Avatar name={campaign.name} size="md" />
                  <div className={Styles.campaignPerformanceItemName}>{campaign.name}</div>
                  <div className={Styles.campaignPerformanceItemChartContainer}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        key={campaign.id}
                        data={[campaignBarGraphData]}
                        layout="vertical"
                        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                        barCategoryGap={12}
                      >
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" hide />
                        {campaignData.map((campaignDataPoint) => (
                          <Bar
                            key={campaignDataPoint.name}
                            dataKey={campaignDataPoint.name}
                            stackId={campaign.name}
                            fill={COLORS[campaignDataPoint.name as keyof typeof COLORS]}
                            radius={[0, 2, 2, 0]}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {hoveredCampaign && (
        <div
          className={Styles.campaignPerformanceTooltip}
          style={{
            position: "fixed",
            left: tooltipPosition.x + 10,
            top: tooltipPosition.y - 10,
            transform: "translateY(-50%)",
            zIndex: 1000,
          }}
        >
          <div className={Styles.campaignPerformanceTooltipTitle}>{hoveredCampaign.name}</div>
          <div className={Styles.campaignPerformanceTooltipMetrics}>
            <div className={Styles.campaignPerformanceTooltipMetric}>
              <div
                className={Styles.campaignPerformanceTooltipMetricCircle}
                style={{ backgroundColor: COLORS["Added"] }}
              />
              <span className={Styles.campaignPerformanceTooltipMetricLabel}>Added:</span>
              <span className={Styles.campaignPerformanceTooltipMetricValue}>{hoveredCampaign.updates.added}</span>
            </div>
            <div className={Styles.campaignPerformanceTooltipMetric}>
              <div
                className={Styles.campaignPerformanceTooltipMetricCircle}
                style={{ backgroundColor: COLORS["Reachouts"] }}
              />
              <span className={Styles.campaignPerformanceTooltipMetricLabel}>Reached-out:</span>
              <span className={Styles.campaignPerformanceTooltipMetricValue}>{hoveredCampaign.updates.reach_outs}</span>
            </div>
            <div className={Styles.campaignPerformanceTooltipMetric}>
              <div
                className={Styles.campaignPerformanceTooltipMetricCircle}
                style={{ backgroundColor: COLORS["Replies"] }}
              />
              <span className={Styles.campaignPerformanceTooltipMetricLabel}>Replies:</span>
              <span className={Styles.campaignPerformanceTooltipMetricValue}>{hoveredCampaign.updates.replies}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignPerformance;
