import React from "react";
import { useAppDispatch, useAppSelector } from "@store";
import { FilterSection, FilterConfig } from "@components/Filter/types";
import { track } from "@services/analytics/mixpanel";
import { NavigationEvent, LeadUtilityEvent } from "@utils/constants/mixpanel-events";

import {
  setCampaignLocationFilter,
  setCampaignUserFilter,
  setLeadStatusFilter,
  setContactFilter,
  resetAllFilters,
} from "@store/slices/campaign/filter";
import { SalesLeadStatusEnum, ContactFilterEnum, Countries, statusItems } from "@utils/constants";
import styles from "./index.module.scss";
import { useFetchOrgUsersQuery } from "@services/api/backend/campaign";
import Filter from "@components/Filter";

type CampaignFilterProps = {
  isAutomated?: boolean;
};

const CampaignFilter: React.FC<CampaignFilterProps> = ({ isAutomated = false }) => {
  const dispatch = useAppDispatch();
  const { data: orgUsers, isLoading: isOrgUsersLoading } = useFetchOrgUsersQuery();

  const orgUsersOptions =
    !orgUsers || isOrgUsersLoading
      ? []
      : orgUsers
          .filter((user) => user?.name && user.name.trim() !== "")
          .map((user) => ({
            value: user?.id || "",
            label: user?.name || "",
          }));

  const contactStatusOptions = statusItems.map((status) => ({
    value: status.label,
    label: status.value,
    textColor: status.textColor,
    backgroundColor: status.backgroundColor,
    borderColor: status.borderColor,
  }));

  const locationOptions = Countries.map((country) => ({
    value: country.name,
    label: country.name,
  }));

  const accountTypesOptions = Object.values(ContactFilterEnum).map((type) => ({
    value: type,
    label: type.charAt(0).toUpperCase() + type.slice(1),
  }));

  const locationFilter = useAppSelector((state) => state.campaignFilter.campaignLocationFilter);
  const addedByFilter = useAppSelector((state) => state.campaignFilter.campaignUserFilter);
  const statusFilter = useAppSelector((state) => state.campaignFilter.campaignLeadStatusFilter);
  const contactFilter = useAppSelector((state) => state.campaignFilter.campaignContactFilter);

  const filterSections: FilterSection[] = [
    {
      id: "added_by",
      title: "Added by",
      isShow: true,
      type: "searchable",
      isExpanded: false,
      searchPlaceholder: "Search People...",
      options: orgUsersOptions,
    },
    {
      id: "contact_status",
      title: "Contact Status",
      type: "single",
      isShow: !isAutomated,
      isExpanded: false,
      options: contactStatusOptions,
    },

    {
      id: "accounts_with",
      title: "Accounts With",
      type: "multiple",
      isShow: true,
      isExpanded: false,
      options: accountTypesOptions,
    },
    {
      id: "location",
      title: "Location",
      type: "searchable",
      isShow: true,
      isExpanded: false,
      searchPlaceholder: "Search Location...",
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
      case "added_by":
        dispatch(setCampaignUserFilter(value as string[]));
        break;
      case "contact_status": {
        const statusValue = value;
        if (statusValue.length === 0) {
          dispatch(setLeadStatusFilter(SalesLeadStatusEnum.ALL));
        } else {
          dispatch(setLeadStatusFilter(statusValue as SalesLeadStatusEnum));
        }
        break;
      }
      case "location":
        dispatch(setCampaignLocationFilter(value as string[]));
        break;
      case "accounts_with": {
        const contactValues = value as string[];
        dispatch(setContactFilter(contactValues as ContactFilterEnum[]));
        break;
      }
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
      case "added_by":
        const newAddedBy = addedByFilter.filter((item) => item !== filterValue);
        dispatch(setCampaignUserFilter(newAddedBy));
        break;
      case "contact_status":
        dispatch(setLeadStatusFilter(SalesLeadStatusEnum.ALL));
        break;
      case "location": {
        const newLocations = locationFilter.filter((item) => item !== filterValue);
        dispatch(setCampaignLocationFilter(newLocations));
        break;
      }
      case "accounts_with":
        const newAccountTypes = contactFilter.filter((item) => item !== filterValue);
        dispatch(setContactFilter(newAccountTypes));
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
      added_by: addedByFilter,
      contact_status: statusFilter !== SalesLeadStatusEnum.ALL ? statusFilter : "",
      location: locationFilter,
      accounts_with: contactFilter,
    },
    onClearAll: handleClearAll,
    onRemoveFilter: handleRemoveFilter,
    analytics,
  };

  if (isOrgUsersLoading || !orgUsers) {
    return <div className={styles.campaignFilterLoading}></div>;
  }

  return (
    <div className={styles.campaignFilter}>
      <Filter {...filterConfig} isShowHeader={true} />
    </div>
  );
};

export default CampaignFilter;
