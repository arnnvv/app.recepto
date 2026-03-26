import { useAppDispatch, useAppSelector } from "@store";
import { setWatchlistFilter } from "@store/slices/filter";
import { watchlistFilterMap, WatchlistOptionsEnum } from "@utils/constants";
import { TabToggle, type TabOption } from "@/app/components/TabToggle";

import MyNetworkIcon from "@assets/icons/watchlist/navigation/my-network.svg";
import MyNetworkActiveIcon from "@assets/icons/watchlist/navigation/my-network-active.svg";
import SavedIcon from "@assets/icons/watchlist/navigation/save.svg";
import SavedActiveIcon from "@assets/icons/watchlist/navigation/save-active.svg";

import { track } from "@services/analytics/mixpanel";
import { CRMEvents } from "@utils/constants/mixpanel-events";
import { useMemo } from "react";

export const WatchlistNavigation: React.FC = () => {
  const dispatch = useAppDispatch();
  const selectedWatchlistOption = useAppSelector((state) => state.filter.watchlistFilter);
  const handleIcpFirstFilterChange = (newStatus: WatchlistOptionsEnum) => {
    if (newStatus !== selectedWatchlistOption) {
      track(CRMEvents.FilterChange, {
        from: selectedWatchlistOption,
        to: newStatus,
      });
      dispatch(setWatchlistFilter(newStatus));
    }
  };

  const getStatusIcon = (status: WatchlistOptionsEnum) => {
    switch (status) {
      case WatchlistOptionsEnum.MY_NETWORK:
        return MyNetworkIcon;
      case WatchlistOptionsEnum.SAVED:
        return SavedIcon;
      default:
        return MyNetworkIcon;
    }
  };

  const getStatusActiveIcon = (status: WatchlistOptionsEnum) => {
    switch (status) {
      case WatchlistOptionsEnum.MY_NETWORK:
        return MyNetworkActiveIcon;
      case WatchlistOptionsEnum.SAVED:
        return SavedActiveIcon;
      default:
        return MyNetworkActiveIcon;
    }
  };

  const icpFirstFilter = useMemo(() => Object.values(WatchlistOptionsEnum), []);

  const tabOptions: TabOption<WatchlistOptionsEnum>[] = useMemo(
    () =>
      icpFirstFilter.map((option) => ({
        value: option,
        label: watchlistFilterMap(option),
        icon: getStatusIcon(option),
        activeIcon: getStatusActiveIcon(option),
      })),
    [icpFirstFilter]
  );

  return (
    <TabToggle
      options={tabOptions}
      activeValue={selectedWatchlistOption}
      onChange={handleIcpFirstFilterChange}
      variant="underlined"
      size="small"
      showIcons={true}
      iconPosition="left"
    />
  );
};

export default WatchlistNavigation;
