import { useEffect, useState } from "react";
import WatchlistMetrics from "./components/metric";
import WatchlistNavigation from "./components/navigation-tab";
import WatchlistConfig from "./components/watchlist-config";
import Styles from "./index.module.scss";
import { useGetIcpStatsQuery } from "@services/api/backend/icp";
import WatchlistMetricsShimmer from "./components/metric/metric-shimmer";
import WatchlistContainer from "./components/watchlist-container";
import { useAppSelector } from "@store";
import { WatchlistOptionsEnum } from "@utils/constants/data";
import { useFetchUserQuery } from "@services/api";
import { WATCHLIST_ALLOWED_DOMAINS } from "@utils/constants";
import { useNavigate } from "react-router-dom";
import { useCompanyId } from "@hooks/use-company-id";

const Watchlist = () => {
  const { data: user } = useFetchUserQuery();
  const [showSidebar, setShowSidebar] = useState(false);
  const selectedWatchlistOption = useAppSelector((state) => state.filter.watchlistFilter);
  const companyId = useCompanyId();
  const navigate = useNavigate();

  const { data: icpStats, isLoading: isLoadingIcpStats } = useGetIcpStatsQuery({
    companyId: companyId ?? "",
  });

  useEffect(() => {
    if (user && !WATCHLIST_ALLOWED_DOMAINS.includes(user.company.domain)) {
      navigate("/dashboard", {
        replace: true,
      });
    }
  }, [user]);

  return (
    <>
      <div className={`${Styles.watchlistPage}`}>
        <div className={`${Styles.watchlistPageFilters}`}>
          <WatchlistNavigation />
        </div>
        {isLoadingIcpStats ? (
          <WatchlistMetricsShimmer />
        ) : (
          <WatchlistMetrics setShowSidebar={setShowSidebar} icpStats={icpStats} isLoadingIcpStats={isLoadingIcpStats} />
        )}

        <WatchlistContainer isSaved={selectedWatchlistOption === WatchlistOptionsEnum.SAVED} />

        {showSidebar && (
          <WatchlistConfig
            onClose={() => setShowSidebar(false)}
            currentProfile={icpStats?.profile?.current_profile || 0}
            totalProfiles={icpStats?.profile?.total_profiles || 0}
          />
        )}
      </div>
    </>
  );
};

export default Watchlist;
