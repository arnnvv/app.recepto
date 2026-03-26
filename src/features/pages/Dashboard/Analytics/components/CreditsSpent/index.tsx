import React, { useRef, useMemo, useEffect } from "react";
import { useGetCreditsAnalyticsQuery } from "@services/api/backend/analytics";
import { useCompanyId } from "@hooks/use-company-id";
import * as d3 from "d3";
import { motion } from "framer-motion";
import ContentShimmer from "@app/components/ContentShimmer";
import styles from "./index.module.scss";

interface CreditsSpentProps {
  className?: string;
}

const CreditsSpent: React.FC<CreditsSpentProps> = ({ className = "" }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const companyId = useCompanyId();

  // Fetch real credits analytics data
  const {
    data: creditsData,
    isLoading,
    error,
  } = useGetCreditsAnalyticsQuery({ companyId: companyId!, duration: "weekly" }, { skip: !companyId });

  const { totalCredits, creditsUsed, creditsRemaining, usagePercentage, remainingPercentage } = useMemo(() => {
    if (!creditsData)
      return { totalCredits: 0, creditsUsed: 0, creditsRemaining: 0, usagePercentage: 0, remainingPercentage: 0 };
    const used = creditsData.total_credits - creditsData.credits_remaining;
    // Prevent division by zero
    const total = creditsData.total_credits || 1;

    return {
      totalCredits: creditsData.total_credits,
      creditsUsed: used,
      creditsRemaining: creditsData.credits_remaining,
      usagePercentage: Math.round((used / total) * 100),
      remainingPercentage: Math.round((creditsData.credits_remaining / total) * 100),
    };
  }, [creditsData]);

  // Draw Circular Gauge
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 280;
    const height = 280;
    const margin = 20;
    const radius = Math.min(width, height) / 2 - margin;

    const g = svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .append("g")
      .attr("transform", `translate(${width / 2},${height / 2})`);

    // Angles for "Open Bottom" Circle (270deg)
    const startAngle = -Math.PI * 0.75; // -135 deg
    const endAngle = Math.PI * 0.75; // +135 deg
    const arcThickness = 12;

    // 1. Inner Dotted Line
    const dottedRadius = radius - 30;
    const dottedArc = d3
      .arc()
      .innerRadius(dottedRadius)
      .outerRadius(dottedRadius)
      .startAngle(startAngle)
      .endAngle(endAngle);

    g.append("path")
      .attr("d", dottedArc as any)
      .attr("fill", "none")
      .attr("stroke", "#E2E8F0")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "1, 8")
      .attr("stroke-linecap", "round");

    // 2. Segments
    // Request: "Remaining credits on the right".

    // Calculate split angle based on Used Percentage (filling from Left)
    const totalAngle = endAngle - startAngle;
    const splitAngle = startAngle + totalAngle * (usagePercentage / 100);

    const arcGenerator = d3
      .arc()
      .innerRadius(radius - arcThickness)
      .outerRadius(radius)
      .cornerRadius(arcThickness / 2);

    // Segment 1: Used (Yellow/Amber) - Left Side
    if (usagePercentage > 0) {
      g.append("path")
        .attr(
          "d",
          arcGenerator({
            startAngle: startAngle,
            endAngle: splitAngle,
          } as any) as string
        )
        .attr("fill", "#F59E0B") // Amber for Used
        .transition()
        .duration(1000)
        .attrTween("d", function () {
          const i = d3.interpolate(startAngle, splitAngle);
          return (t) => arcGenerator({ startAngle: startAngle, endAngle: i(t) } as any) || "";
        });
    }

    // Segment 2: Remaining (Blue) - Right Side
    if (remainingPercentage > 0) {
      // Gap for visual separation
      const blueStart = usagePercentage > 0 ? splitAngle + 0.08 : startAngle;

      g.append("path")
        .attr(
          "d",
          arcGenerator({
            startAngle: blueStart,
            endAngle: endAngle,
          } as any) as string
        )
        .attr("fill", "#6366F1") // Indigo for Remaining
        .transition()
        .duration(1000)
        .delay(500)
        .attrTween("d", function () {
          const i = d3.interpolate(blueStart, endAngle);
          return (t) => arcGenerator({ startAngle: blueStart, endAngle: i(t) } as any) || "";
        });
    }
  }, [remainingPercentage, usagePercentage]);

  const formatNumber = (num: number) => num.toLocaleString();

  if (isLoading)
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.loadingState}>
          <ContentShimmer variant="generic" rows={4} ariaLabel="Loading credit usage" />
        </div>
      </div>
    );
  if (error)
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.errorState}>Error loading data</div>
      </div>
    );

  return (
    <motion.div
      className={`${styles.container} ${className}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Restored Header */}
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h3 className={styles.title}>Credit Usage</h3>
          <span className={styles.subtitle}>Monthly Overview</span>
        </div>
        <div className={styles.headerBadge}>{remainingPercentage}% Left</div>
      </div>

      {/* Gauge Visualization */}
      <div className={styles.gaugeWrapper}>
        <svg ref={svgRef} className={styles.gaugeSvg}></svg>

        {/* Center Text: Clear "Used" Focus */}
        <div className={styles.centerContent}>
          <span className={styles.centerLabel}>Credits Used</span>
          <span className={styles.centerValue}>{formatNumber(creditsUsed)}</span>
          <span className={styles.centerSub}>of {formatNumber(totalCredits)}</span>
        </div>
      </div>

      {/* Bottom Legend */}
      <div className={styles.legendContainer}>
        {/* Left: Used */}
        <div className={styles.legendItem}>
          <div className={styles.legendLabelGroup}>
            <span className={styles.legendDot} style={{ background: "#F59E0B" }}></span>
            <span className={styles.legendLabel}>Used</span>
          </div>
          <span className={styles.legendValue}>{formatNumber(creditsUsed)}</span>
        </div>

        {/* Right: Remaining */}
        <div className={styles.legendItem} style={{ alignItems: "flex-end" }}>
          <div className={styles.legendLabelGroup}>
            <span className={styles.legendDot} style={{ background: "#6366F1" }}></span>
            <span className={styles.legendLabel}>Remaining</span>
          </div>
          <span className={styles.legendValue}>{formatNumber(creditsRemaining)}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default CreditsSpent;
