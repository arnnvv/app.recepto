import Styles from "./index.module.scss";
import TrackedProfileIcon from "@/app/assets/icons/watchlist/metric/linkedin-outlined.svg";
import TotalInteractionsIcon from "@/app/assets/icons/watchlist/metric/interaction.svg";
import ActiveAccountsIcon from "@/app/assets/icons/watchlist/metric/account.svg";
import IntentDetectedIcon from "@/app/assets/icons/watchlist/metric/intent.svg";
import MetricCard from "../metric-card";
import { ICPStats } from "@app/types/model/icp";

type WatchlistMetricsProps = {
  setShowSidebar: (show: boolean) => void;
  icpStats: ICPStats | undefined;
  isLoadingIcpStats: boolean;
};

type ButtonFooter = {
  type: "button";
  buttonText: string;
};

type MetricFooter = {
  type: "metric";
  delta: number;
  weeklyChange: string;
};

type WatchlistMetric = {
  title: string;
  metrix: string;
  icon: string;
  footer: ButtonFooter | MetricFooter;
};

const WatchlistMetrics = (props: WatchlistMetricsProps) => {
  const { setShowSidebar, icpStats } = props;

  const WatchlistMetrics: WatchlistMetric[] = [
    {
      title: "Tracked Profiles",
      metrix: `${icpStats?.profile?.current_profile || 0}/${icpStats?.profile?.total_profiles || 0}`,
      icon: TrackedProfileIcon,
      footer: { type: "button", buttonText: "Add People" },
    },
    {
      title: "Total Interactions",
      metrix: `${icpStats?.interactions.total}`,
      icon: TotalInteractionsIcon,
      footer: {
        type: "metric",
        delta: icpStats?.interactions.change_this_week.value ?? 0,
        weeklyChange: `${icpStats?.interactions.change_this_week.percentage}% this week`,
      },
    },
    {
      title: "Active Accounts",
      metrix: `${icpStats?.active_accounts.total}`,
      icon: ActiveAccountsIcon,
      footer: {
        type: "metric",
        delta: icpStats?.active_accounts.change_this_week.value ?? 0,
        weeklyChange: `${icpStats?.active_accounts.change_this_week.percentage}% this week`,
      },
    },
    {
      title: "Intent Detected",
      metrix: `${icpStats?.intent_detected.total}`,
      icon: IntentDetectedIcon,
      footer: {
        type: "metric",
        delta: icpStats?.intent_detected.change_this_week.value ?? 0,
        weeklyChange: `${icpStats?.intent_detected.change_this_week.percentage}% this week`,
      },
    },
  ];
  return (
    <div className={`${Styles.watchlistMetrics}`}>
      {WatchlistMetrics.map((metric, index) => (
        <MetricCard key={index}>
          <MetricCard.Header title={metric.title} metric={metric.metrix} icon={metric.icon} />
          {metric.footer.type === "button" ? (
            <MetricCard.Footer
              buttonText={(metric.footer as ButtonFooter).buttonText}
              onClick={() => setShowSidebar(true)}
            />
          ) : (
            <MetricCard.Footer
              delta={(metric.footer as MetricFooter).delta}
              weeklyChange={(metric.footer as MetricFooter).weeklyChange}
            />
          )}
        </MetricCard>
      ))}
    </div>
  );
};

export default WatchlistMetrics;
