import React, { useMemo, useState, useId } from "react";
import { Info } from "lucide-react";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { useGetAnalyticsOverallQuery } from "@services/api/backend/analytics";
import { useCompanyId } from "@hooks/use-company-id";
import Tooltip from "@components/Tooltip";
import "./index.scss";
import LinkedInIcon from "@assets/icons/social/linkedin.png";
import EmailIcon from "@assets/icons/social/mail.png";

type LeadSegmentKey = "qualified" | "generated" | null;
type LinkedInSegmentKey = "connections" | "messages" | "replies" | null;
type EmailSegmentKey = "sent" | "replied" | null;

interface KPICardsProps {
  period?: string;
}

const formatSegmentTooltip = (label: string, value: number, pct: number): string => {
  const valueStr = value.toLocaleString();
  const pctStr = pct.toFixed(1);
  return `<strong>${label}</strong><br/>${valueStr} (${pctStr}%)`;
};

const KPICards: React.FC<KPICardsProps> = ({ period = "weekly" }) => {
  const [leadSegment, setLeadSegment] = useState<LeadSegmentKey>(null);
  const [linkedInSegment, setLinkedInSegment] = useState<LinkedInSegmentKey>(null);
  const [emailSegment, setEmailSegment] = useState<EmailSegmentKey>(null);

  const leadTooltipId = useId();
  const linkedInTooltipId = useId();
  const emailTooltipId = useId();

  const companyId = useCompanyId();

  const {
    data: analyticsData,
    isLoading,
    isFetching,
    error,
  } = useGetAnalyticsOverallQuery(
    {
      companyId: companyId!,
      duration: period,
    },
    {
      skip: !companyId,
    }
  );

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return Math.round(num).toLocaleString();
  };

  const funnelData = useMemo(() => {
    if (!analyticsData) return [];

    const generatedLeads = analyticsData.total_leads_generated;
    const qualifiedLeads = analyticsData.total_leads_unlocked;

    const totalGenerated = generatedLeads.total;
    const qualified = qualifiedLeads.total;

    return [
      { label: "Leads Found", value: totalGenerated, color: "#38BDF8", key: "generated" as const },
      { label: "Leads Qualified", value: qualified, color: "#8B5CF6", key: "qualified" as const },
    ];
  }, [analyticsData]);

  const funnelPaths = useMemo(() => {
    if (funnelData.length < 2) return null;

    const totalGenerated = funnelData[0].value;
    const qualified = funnelData[1].value;
    const ratio = totalGenerated > 0 ? qualified / totalGenerated : 0;
    const w = 100;
    const h = 100;
    const topWidth = w;
    const midWidth = Math.max(12, w * ratio);
    const bottomWidth = Math.max(8, midWidth * 0.85);

    const topLeft = (w - topWidth) / 2;
    const topRight = topLeft + topWidth;
    const midLeft = (w - midWidth) / 2;
    const midRight = midLeft + midWidth;
    const bottomLeft = (w - bottomWidth) / 2;
    const bottomRight = bottomLeft + bottomWidth;

    return {
      seg1Path: `M ${topLeft} 0 L ${topRight} 0 L ${midRight} ${h / 2} L ${midLeft} ${h / 2} Z`,
      seg2Path: `M ${midLeft} ${h / 2} L ${midRight} ${h / 2} L ${bottomRight} ${h} L ${bottomLeft} ${h} Z`,
    };
  }, [funnelData]);

  if (isLoading || isFetching) {
    return (
      <div className="kpi-cards-grid">
        <div className="kpi-card-skeleton" />
        <div className="kpi-card-skeleton" />
        <div className="kpi-card-skeleton" />
      </div>
    );
  }

  if (error || !analyticsData) {
    return <div className="error-state">Failed to load analytics data</div>;
  }

  const linkedInData = analyticsData.channels.linkedin;
  const liMessages = linkedInData.message_sent?.total || 0;
  const liConnections = linkedInData.connection_sent?.total || 0;
  const liReplies = linkedInData.reply_received?.total || 0;
  const liTotalReachouts = liMessages + liConnections;
  const liRate = liTotalReachouts > 0 ? (liReplies / liTotalReachouts) * 100 : 0;

  const emailData = analyticsData.channels.email;
  const emailSent = emailData.email_sent?.total || 0;
  const emailReplied = emailData.email_replied?.total || 0;
  const emailRate = emailSent > 0 ? (emailReplied / emailSent) * 100 : 0;

  const leadTotal = funnelData.reduce((acc, item) => acc + item.value, 0);
  const liTotalActivity = liConnections + liMessages + liReplies;
  const liConnPct = liTotalActivity > 0 ? (liConnections / liTotalActivity) * 100 : 0;
  const liMsgPct = liTotalActivity > 0 ? (liMessages / liTotalActivity) * 100 : 0;
  const liReplyPct = liTotalActivity > 0 ? (liReplies / liTotalActivity) * 100 : 0;
  const emailTotalActivity = emailSent + emailReplied;
  const emailSentPct = emailTotalActivity > 0 ? (emailSent / emailTotalActivity) * 100 : 0;
  const emailReplyPct = emailTotalActivity > 0 ? (emailReplied / emailTotalActivity) * 100 : 0;

  const funnelSeg1ClassName = [
    "funnel-segment",
    leadSegment !== null && leadSegment !== "generated" ? "funnel-segment--dimmed" : "",
    leadSegment === "generated" ? "funnel-segment--highlight" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const funnelSeg2ClassName = [
    "funnel-segment",
    leadSegment !== null && leadSegment !== "qualified" ? "funnel-segment--dimmed" : "",
    leadSegment === "qualified" ? "funnel-segment--highlight" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="kpi-cards-grid">
      <ReactTooltip id={leadTooltipId} place="top" className="kpi-segment-tooltip" offset={8} />
      <ReactTooltip id={linkedInTooltipId} place="top" className="kpi-segment-tooltip" offset={8} />
      <ReactTooltip id={emailTooltipId} place="top" className="kpi-segment-tooltip" offset={8} />

      {/* --- Card 1: Prospecting Funnel --- */}
      <div className="kpi-card left-card">
        <div className="card-header-mini">
          <h3 className="card-title-mini">Prospecting Funnel</h3>
          <Tooltip
            header="Lead Segmentation"
            description="Leads Found: total leads generated. Leads Qualified: leads unlocked and ready (subset of found)."
            placement="top"
          >
            <Info size={14} className="info-icon" aria-hidden />
          </Tooltip>
        </div>

        <div className="card-content-funnel">
          <div className="funnel-chart-container">
            <svg className="funnel-chart-svg" viewBox="0 0 120 100" preserveAspectRatio="xMidYMid meet" aria-hidden>
              {funnelPaths && funnelData.length >= 2 && (
                <>
                  <path
                    d={funnelPaths.seg1Path}
                    fill={funnelData[0].color}
                    className={funnelSeg1ClassName}
                    data-tooltip-id={leadTooltipId}
                    data-tooltip-html={formatSegmentTooltip(
                      funnelData[0].label,
                      funnelData[0].value,
                      leadTotal > 0 ? (funnelData[0].value / leadTotal) * 100 : 0
                    )}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setLeadSegment(leadSegment === "generated" ? null : "generated");
                      }
                    }}
                    onClick={() => setLeadSegment(leadSegment === "generated" ? null : "generated")}
                    onMouseEnter={() => setLeadSegment("generated")}
                    onMouseLeave={() => setLeadSegment(null)}
                  />
                  <path
                    d={funnelPaths.seg2Path}
                    fill={funnelData[1].color}
                    className={funnelSeg2ClassName}
                    data-tooltip-id={leadTooltipId}
                    data-tooltip-html={formatSegmentTooltip(
                      funnelData[1].label,
                      funnelData[1].value,
                      leadTotal > 0 ? (funnelData[1].value / leadTotal) * 100 : 0
                    )}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setLeadSegment(leadSegment === "qualified" ? null : "qualified");
                      }
                    }}
                    onClick={() => setLeadSegment(leadSegment === "qualified" ? null : "qualified")}
                    onMouseEnter={() => setLeadSegment("qualified")}
                    onMouseLeave={() => setLeadSegment(null)}
                  />
                </>
              )}
            </svg>
          </div>

          <div className="legend-container">
            {funnelData.map((item) => {
              const isDimmed = leadSegment !== null && leadSegment !== item.key;
              const legendRowClass = [
                "legend-row-item",
                "legend-row-item--clickable",
                isDimmed ? "legend-row-item--dimmed" : "",
                leadSegment === item.key ? "legend-row-item--highlight" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <div
                  key={item.key}
                  className={legendRowClass}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setLeadSegment(leadSegment === item.key ? null : item.key);
                    }
                  }}
                  onClick={() => setLeadSegment(leadSegment === item.key ? null : item.key)}
                  onMouseEnter={() => setLeadSegment(item.key)}
                  onMouseLeave={() => setLeadSegment(null)}
                >
                  <div className="label-group">
                    <span className="dot" style={{ background: item.color }} />
                    <span className="label-text">{item.label}</span>
                  </div>
                  <span className="value-text">{formatNumber(item.value)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* --- Card 2: LinkedIn --- */}
      <div className="kpi-card channel-card">
        <div className="card-header-mini">
          <div className="header-left">
            <img src={LinkedInIcon} alt="LinkedIn" className="channel-icon-small" />
            <h3 className="card-title-mini">LinkedIn Outreach</h3>
          </div>
          <Tooltip
            header="LinkedIn"
            description="Response rate and funnel: connection requests sent, messages sent, and replies received. Hover segments for details; click to highlight."
            placement="top"
          >
            <Info size={14} className="info-icon" aria-hidden />
          </Tooltip>
        </div>

        <div className="channel-stats-compact">
          <div className="primary-stat-row">
            <span className="primary-stat-value">{liRate.toFixed(1)}%</span>
            <span className="stat-label-inline">Response Rate</span>
          </div>

          <div className="funnel-visualization compact">
            <div className="attendance-style-bar">
              <div
                className={`bar-segment yellow ${linkedInSegment !== null && linkedInSegment !== "connections" ? "bar-segment--dimmed" : ""} ${linkedInSegment === "connections" ? "bar-segment--highlight" : ""}`}
                style={{ width: `${liConnPct}%` }}
                data-tooltip-id={linkedInTooltipId}
                data-tooltip-html={formatSegmentTooltip(
                  "Connections",
                  liConnections,
                  liTotalActivity > 0 ? (liConnections / liTotalActivity) * 100 : 0
                )}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLinkedInSegment(linkedInSegment === "connections" ? null : "connections");
                  }
                }}
                onClick={() => setLinkedInSegment(linkedInSegment === "connections" ? null : "connections")}
                onMouseEnter={() => setLinkedInSegment("connections")}
                onMouseLeave={() => setLinkedInSegment(null)}
              />
              <div
                className={`bar-segment blue ${linkedInSegment !== null && linkedInSegment !== "messages" ? "bar-segment--dimmed" : ""} ${linkedInSegment === "messages" ? "bar-segment--highlight" : ""}`}
                style={{ width: `${liMsgPct}%` }}
                data-tooltip-id={linkedInTooltipId}
                data-tooltip-html={formatSegmentTooltip("Messages sent", liMessages, liMsgPct)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLinkedInSegment(linkedInSegment === "messages" ? null : "messages");
                  }
                }}
                onClick={() => setLinkedInSegment(linkedInSegment === "messages" ? null : "messages")}
                onMouseEnter={() => setLinkedInSegment("messages")}
                onMouseLeave={() => setLinkedInSegment(null)}
              />
              <div
                className={`bar-segment green ${linkedInSegment !== null && linkedInSegment !== "replies" ? "bar-segment--dimmed" : ""} ${linkedInSegment === "replies" ? "bar-segment--highlight" : ""}`}
                style={{ width: `${liReplyPct}%` }}
                data-tooltip-id={linkedInTooltipId}
                data-tooltip-html={formatSegmentTooltip("Replies", liReplies, liReplyPct)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLinkedInSegment(linkedInSegment === "replies" ? null : "replies");
                  }
                }}
                onClick={() => setLinkedInSegment(linkedInSegment === "replies" ? null : "replies")}
                onMouseEnter={() => setLinkedInSegment("replies")}
                onMouseLeave={() => setLinkedInSegment(null)}
              />
            </div>

            <div className="legend-row compact three-col">
              <div
                className={`legend-item ${linkedInSegment !== null && linkedInSegment !== "connections" ? "legend-item--dimmed" : ""} ${linkedInSegment === "connections" ? "legend-item--highlight" : ""}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLinkedInSegment(linkedInSegment === "connections" ? null : "connections");
                  }
                }}
                onClick={() => setLinkedInSegment(linkedInSegment === "connections" ? null : "connections")}
                onMouseEnter={() => setLinkedInSegment("connections")}
                onMouseLeave={() => setLinkedInSegment(null)}
              >
                <span className="dot yellow" />
                <span className="legend-label">Connection Requests</span>
                <span className="legend-value">{formatNumber(liConnections)}</span>
              </div>
              <div
                className={`legend-item ${linkedInSegment !== null && linkedInSegment !== "messages" ? "legend-item--dimmed" : ""} ${linkedInSegment === "messages" ? "legend-item--highlight" : ""}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLinkedInSegment(linkedInSegment === "messages" ? null : "messages");
                  }
                }}
                onClick={() => setLinkedInSegment(linkedInSegment === "messages" ? null : "messages")}
                onMouseEnter={() => setLinkedInSegment("messages")}
                onMouseLeave={() => setLinkedInSegment(null)}
              >
                <span className="dot blue" />
                <span className="legend-label">Messages sent</span>
                <span className="legend-value">{formatNumber(liMessages)}</span>
              </div>
              <div
                className={`legend-item ${linkedInSegment !== null && linkedInSegment !== "replies" ? "legend-item--dimmed" : ""} ${linkedInSegment === "replies" ? "legend-item--highlight" : ""}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setLinkedInSegment(linkedInSegment === "replies" ? null : "replies");
                  }
                }}
                onClick={() => setLinkedInSegment(linkedInSegment === "replies" ? null : "replies")}
                onMouseEnter={() => setLinkedInSegment("replies")}
                onMouseLeave={() => setLinkedInSegment(null)}
              >
                <span className="dot green" />
                <span className="legend-label">Replies</span>
                <span className="legend-value">{formatNumber(liReplies)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- Card 3: Email --- */}
      <div className="kpi-card channel-card">
        <div className="card-header-mini">
          <div className="header-left">
            <img src={EmailIcon} alt="Email" className="channel-icon-small" />
            <h3 className="card-title-mini">Email Outreach</h3>
          </div>
          <Tooltip
            header="Email"
            description="Response rate and funnel: emails sent vs replies received. Hover segments for details; click to highlight."
            placement="top"
          >
            <Info size={14} className="info-icon" aria-hidden />
          </Tooltip>
        </div>

        <div className="channel-stats-compact">
          <div className="primary-stat-row">
            <span className="primary-stat-value">{emailRate.toFixed(1)}%</span>
            <span className="stat-label-inline">Response Rate</span>
          </div>

          <div className="funnel-visualization compact">
            <div className="attendance-style-bar">
              <div
                className={`bar-segment blue ${emailSegment !== null && emailSegment !== "sent" ? "bar-segment--dimmed" : ""} ${emailSegment === "sent" ? "bar-segment--highlight" : ""}`}
                style={{ width: `${emailSentPct}%` }}
                data-tooltip-id={emailTooltipId}
                data-tooltip-html={formatSegmentTooltip("Sent", emailSent, emailSentPct)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setEmailSegment(emailSegment === "sent" ? null : "sent");
                  }
                }}
                onClick={() => setEmailSegment(emailSegment === "sent" ? null : "sent")}
                onMouseEnter={() => setEmailSegment("sent")}
                onMouseLeave={() => setEmailSegment(null)}
              />
              <div
                className={`bar-segment green ${emailSegment !== null && emailSegment !== "replied" ? "bar-segment--dimmed" : ""} ${emailSegment === "replied" ? "bar-segment--highlight" : ""}`}
                style={{ width: `${emailReplyPct}%` }}
                data-tooltip-id={emailTooltipId}
                data-tooltip-html={formatSegmentTooltip("Replied", emailReplied, emailReplyPct)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setEmailSegment(emailSegment === "replied" ? null : "replied");
                  }
                }}
                onClick={() => setEmailSegment(emailSegment === "replied" ? null : "replied")}
                onMouseEnter={() => setEmailSegment("replied")}
                onMouseLeave={() => setEmailSegment(null)}
              />
            </div>

            <div className="legend-row compact three-col">
              <div
                className={`legend-item ${emailSegment !== null && emailSegment !== "sent" ? "legend-item--dimmed" : ""} ${emailSegment === "sent" ? "legend-item--highlight" : ""}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setEmailSegment(emailSegment === "sent" ? null : "sent");
                  }
                }}
                onClick={() => setEmailSegment(emailSegment === "sent" ? null : "sent")}
                onMouseEnter={() => setEmailSegment("sent")}
                onMouseLeave={() => setEmailSegment(null)}
              >
                <span className="dot blue" />
                <span className="legend-label">Sent</span>
                <span className="legend-value">{formatNumber(emailSent)}</span>
              </div>
              <div
                className={`legend-item ${emailSegment !== null && emailSegment !== "replied" ? "legend-item--dimmed" : ""} ${emailSegment === "replied" ? "legend-item--highlight" : ""}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setEmailSegment(emailSegment === "replied" ? null : "replied");
                  }
                }}
                onClick={() => setEmailSegment(emailSegment === "replied" ? null : "replied")}
                onMouseEnter={() => setEmailSegment("replied")}
                onMouseLeave={() => setEmailSegment(null)}
              >
                <span className="dot green" />
                <span className="legend-label">Replied</span>
                <span className="legend-value">{formatNumber(emailReplied)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KPICards;
