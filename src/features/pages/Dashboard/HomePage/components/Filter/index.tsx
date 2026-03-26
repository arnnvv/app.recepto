import { useAppDispatch, useAppSelector } from "@store";
import { FilterSection, FilterConfig } from "@components/Filter/types";
import { track } from "@services/analytics/mixpanel";
import { NavigationEvent, LeadUtilityEvent } from "@utils/constants/mixpanel-events";
import {
  setDurationFilter,
  setNetworkFilter,
  setScoreFilter,
  setLocationFilter,
  resetAllFilters,
} from "@store/slices/filter";
import { DurationOptionEnums, NetworkOptionEnums, ScoreOptionEnums, Countries } from "@utils/constants";
import { selectActiveCompany } from "@store/slices/superadmin";
import Filter from "@components/Filter";
import styles from "./index.module.scss";

const SCORE_OPTIONS = [
  { value: ScoreOptionEnums.VERY_HIGH, label: ">70" },
  { value: ScoreOptionEnums.GREAT, label: ">50" },
  { value: ScoreOptionEnums.EXPLORATIVE, label: ">30" },
];

const TIME_OPTIONS = [
  { value: DurationOptionEnums.LAST_YEAR, label: "Last year" },
  { value: DurationOptionEnums.LAST_MONTH, label: "Last month" },
  { value: DurationOptionEnums.LAST_WEEK, label: "Last week" },
  { value: DurationOptionEnums.LAST_DAY, label: "Last day" },
];

const PRICING_OPTIONS = [
  { value: NetworkOptionEnums.ORG_NETWORK, label: "Free Leads" },
  { value: NetworkOptionEnums.RIPPLE_NETWORK, label: "Paid Leads" },
];

const HomePageFilter = () => {
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);

  const durationFilter = useAppSelector((state) => state.filter.durationFilter);
  const networkFilter = useAppSelector((state) => state.filter.networkFilter);
  const scoreFilter = useAppSelector((state) => state.filter.scoreFilter);
  const locationFilter = useAppSelector((state) => state.filter.locationFilter || []);

  const allowedCountries = activeCompany?.allowed_countries;
  const locationOptions = (() => {
    let countries = Countries.map((country) => ({
      value: country.name,
      label: country.name,
    }));
    if (allowedCountries && allowedCountries.length > 0) {
      countries = countries.filter((country) => allowedCountries.includes(country.value));
    }
    return countries;
  })();

  const filterSections: FilterSection[] = [
    { id: "score", title: "Score", isShow: true, type: "single", isExpanded: false, options: SCORE_OPTIONS },
    { id: "time", title: "Time", type: "single", isShow: true, isExpanded: false, options: TIME_OPTIONS },
    { id: "pricing", title: "Pricing", type: "single", isShow: true, isExpanded: false, options: PRICING_OPTIONS },
    {
      id: "location",
      title: "Location",
      type: "searchable",
      isShow: true,
      isExpanded: false,
      searchPlaceholder: "Search locations",
      options: locationOptions,
    },
  ];

  const handleFilterChange = (sectionId: string, value: string | string[]) => {
    track(LeadUtilityEvent.FilterChange, {
      filter: `${sectionId}_filter`,
      from: "previous_value",
      to: value,
    });

    switch (sectionId) {
      case "score": {
        const scoreValue = value as string;
        dispatch(setScoreFilter(scoreValue === "" ? ScoreOptionEnums.ALL_SCORES : (scoreValue as ScoreOptionEnums)));
        break;
      }
      case "time": {
        const timeValue = value as string;
        dispatch(setDurationFilter(timeValue === "" ? DurationOptionEnums.ALL : (timeValue as DurationOptionEnums)));
        break;
      }
      case "pricing": {
        const pricingValue = value as string;
        dispatch(setNetworkFilter(pricingValue === "" ? NetworkOptionEnums.ALL : (pricingValue as NetworkOptionEnums)));
        break;
      }
      case "location":
        dispatch(setLocationFilter(value as string[]));
        break;
    }
  };

  const handleClearAll = () => {
    track(LeadUtilityEvent.FilterChange, {
      filter: "all_filters",
      from: "various",
      to: "cleared",
    });
    dispatch(resetAllFilters());
  };

  const handleRemoveFilter = (filterType: string, filterValue: string) => {
    track(LeadUtilityEvent.FilterChange, {
      filter: `${filterType}_filter`,
      from: filterValue,
      to: "removed",
    });

    switch (filterType) {
      case "score":
        dispatch(setScoreFilter(ScoreOptionEnums.ALL_SCORES));
        break;
      case "time":
        dispatch(setDurationFilter(DurationOptionEnums.ALL));
        break;
      case "pricing":
        dispatch(setNetworkFilter(NetworkOptionEnums.ALL));
        break;
      case "location":
        const newLocationFilter = locationFilter.filter((loc: string) => loc !== filterValue);
        dispatch(setLocationFilter(newLocationFilter));
        break;
    }
  };

  const analytics = {
    onFilterChange: (sectionId: string, from: unknown, to: unknown) => {
      track(LeadUtilityEvent.FilterChange, {
        filter: `${sectionId}_filter`,
        from,
        to,
      });
    },
    onFilterExpand: (isExpanded: boolean) => {
      track(NavigationEvent.FilterExpanded, {
        isExpanded,
        source: "filter_header",
      });
    },
    onFilterClear: () => {
      track(NavigationEvent.FilterCleared, {
        source: "clear_all_button",
      });
    },
    onFilterRemove: (filterType: string, filterValue: string) => {
      track(NavigationEvent.FilterRemoved, {
        filterType,
        filterValue,
        source: "filter_tag",
      });
    },
  };

  const filterConfig: FilterConfig = {
    sections: filterSections,
    onFilterChange: handleFilterChange,
    selectedFilters: {
      score: scoreFilter !== ScoreOptionEnums.ALL_SCORES ? scoreFilter : "",
      time: durationFilter !== DurationOptionEnums.ALL ? durationFilter : "",
      pricing: networkFilter !== NetworkOptionEnums.ALL ? networkFilter : "",
      location: locationFilter,
    },
    onClearAll: handleClearAll,
    onRemoveFilter: handleRemoveFilter,
    analytics,
  };

  return (
    <div className={styles.homePageFilter}>
      <Filter {...filterConfig} isShowHeader={true} />
    </div>
  );
};

export default HomePageFilter;
