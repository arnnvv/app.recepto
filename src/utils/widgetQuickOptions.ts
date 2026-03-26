export type QuickOption = {
  label: string;
  min: string;
  max: string;
};

const WIDGET_QUICK_OPTIONS: Record<string, QuickOption[]> = {
  adoption_date_range: [
    { label: "Last 7 days", min: "0", max: "7" },
    { label: "Last 30 days", min: "0", max: "30" },
    { label: "Last 90 days", min: "0", max: "90" },
    { label: "Last 180 days", min: "0", max: "180" },
  ],
  monthly_change_percentage: [
    { label: "Moderate (-5% to -1%)", min: "-5", max: "-1" },
    { label: "Aggressive (-10% to -5%)", min: "-10", max: "-5" },
    { label: "Severe (-20% to -10%)", min: "-20", max: "-10" },
  ],
  review_timeframe_days: [
    { label: "1–7 days", min: "1", max: "7" },
    { label: "1–14 days", min: "1", max: "14" },
    { label: "1–30 days", min: "1", max: "30" },
    { label: "7–30 days", min: "7", max: "30" },
  ],
  engagement_count_threshold: [
    { label: "1–5 engagements", min: "1", max: "5" },
    { label: "5–10 engagements", min: "5", max: "10" },
    { label: "10–20 engagements", min: "10", max: "20" },
    { label: "20–50 engagements", min: "20", max: "50" },
  ],
  days_threshold: [
    { label: "Last 7 days", min: "0", max: "7" },
    { label: "Last 30 days", min: "0", max: "30" },
    { label: "Last 90 days", min: "0", max: "90" },
    { label: "Last 180 days", min: "0", max: "180" },
  ],
  funding_announcement_date_range: [
    { label: "Last 3 months", min: "0", max: "90" },
    { label: "Last 6 months", min: "0", max: "180" },
    { label: "Last 12 months", min: "0", max: "365" },
    { label: "6–12 months ago", min: "180", max: "365" },
  ],
  days_since_last_funding: [
    { label: "1–2 years", min: "365", max: "730" },
    { label: "2–3 years", min: "730", max: "1095" },
    { label: "2–3.3 years", min: "600", max: "1200" },
    { label: "1–3 years", min: "365", max: "1095" },
  ],
  active_job_postings_count: [
    { label: "1–10 postings", min: "1", max: "10" },
    { label: "5–20 postings", min: "5", max: "20" },
    { label: "10–50 postings", min: "10", max: "50" },
    { label: "20–100 postings", min: "20", max: "100" },
  ],
  employee_change_event_date_range: [
    { label: "Last 7 days", min: "0", max: "7" },
    { label: "Last 30 days", min: "0", max: "30" },
    { label: "Last 90 days", min: "0", max: "90" },
    { label: "Last 180 days", min: "0", max: "180" },
  ],
  lookback_days: [
    { label: "1–7 days", min: "1", max: "7" },
    { label: "1–14 days", min: "1", max: "14" },
    { label: "1–30 days", min: "1", max: "30" },
    { label: "7–30 days", min: "7", max: "30" },
  ],
  timeframe_days: [
    { label: "1–30 days", min: "1", max: "30" },
    { label: "1–60 days", min: "1", max: "60" },
    { label: "7–60 days", min: "7", max: "60" },
    { label: "30–90 days", min: "30", max: "90" },
  ],
  posted_at_max_age_days: [
    { label: "1–30 days", min: "1", max: "30" },
    { label: "1–90 days", min: "1", max: "90" },
    { label: "7–90 days", min: "7", max: "90" },
    { label: "30–90 days", min: "30", max: "90" },
  ],
  lookback_period: [
    { label: "1–7 days", min: "1", max: "7" },
    { label: "1–30 days", min: "1", max: "30" },
    { label: "1–90 days", min: "1", max: "90" },
    { label: "7–30 days", min: "7", max: "30" },
  ],
};

export const getQuickOptionsForWidget = (widgetKey: string): QuickOption[] | undefined => {
  return WIDGET_QUICK_OPTIONS[widgetKey];
};
