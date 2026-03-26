import React from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import Styles from "./index.module.scss";
import CampaignEmptyStateIcon from "@app/assets/icons/new/campaign-list/round-people.svg";
import { SmartBuilderUnlock } from "@app/types/model/smartbuilder-summary";
import { calculatePercentageChange } from "@utils/number";

type GraphTooltipData = SmartBuilderUnlock & { percent: string | null }; // null if first item

type GraphProps = {
  data: SmartBuilderUnlock[];
  title: string;
  timeframe: string;
};

const Graph: React.FC<GraphProps> = ({ data, title, timeframe }) => {
  const graphTooltipData: GraphTooltipData[] = data.map((item, idx) => ({
    ...item,
    percent: idx === 0 ? null : `${calculatePercentageChange(item.count, data[idx - 1].count)}`,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;

      return (
        <div className={Styles.tooltip}>
          <div className={Styles.tooltipDate}>{dataPoint.date}</div>
          <div className={Styles.tooltipValueContainer}>
            <div className={Styles.tooltipValue}>{dataPoint.count}</div>
            {dataPoint.percent && <div className={Styles.tooltipPercent}>{dataPoint.percent}</div>}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={Styles.SmartBuilderGraph}>
      <div className={Styles.SmartBuilderGraphHeader}>
        <h3 className={Styles.SmartBuilderGraphTitle}>{title}</h3>
        <span className={Styles.SmartBuilderGraphTimeframe}>{timeframe}</span>
      </div>
      {graphTooltipData.length === 0 ? (
        <div className={Styles.SmartBuilderGraphEmpty}>
          <img src={CampaignEmptyStateIcon} alt="Campaign Empty State" />
          <p className={Styles.SmartBuilderGraphEmptyText}>No Leads data found</p>
          <p className={Styles.SmartBuilderGraphEmptySubtext}>
            Once you have active campaigns, you'll see a performance comparison here.
          </p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={graphTooltipData}>
            <CartesianGrid strokeDasharray="1 1" stroke="#E5E7EB" />
            <XAxis
              dataKey="date"
              className={Styles.xAxis}
              tick={{ fontSize: 12, fill: "#666" }}
              axisLine={false}
              tickLine={false}
              hide={true}
            />
            <YAxis className={Styles.yAxis} tick={{ fontSize: 12, fill: "#666" }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="linear"
              dataKey="count"
              stroke="#3B82F6"
              strokeWidth={3}
              dot={{ fill: "#fff", stroke: "#3B82F6", strokeWidth: 2, r: 4 }}
              activeDot={{ fill: "#fff", stroke: "#3B82F6", strokeWidth: 2, r: 5 }}
              className={Styles.line}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default Graph;
