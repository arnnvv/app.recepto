import { useAppDispatch, useAppSelector } from "@store";
import { selectLeadsFilters, clearPlayIdFilter } from "@store/slices/leads";
// import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
// import { selectActiveCompany } from "@store/slices/superadmin";
import Styles from "./index.module.scss";
import { X } from "lucide-react";
// import { getPlayColorScheme } from "@utils/color-scheme";

const SelectedPlayFilters = () => {
  const dispatch = useAppDispatch();
  const leadsFilters = useAppSelector(selectLeadsFilters);
  // const activeCompany = useAppSelector(selectActiveCompany);
  const selectedPlayId = leadsFilters.selectedPlayId;

  // const { data: plays } = useGetCompanyPlaysQuery(
  //   { companyId: activeCompany?.id, active: true },
  //   { skip: !activeCompany?.id }
  // );

  // const handleRemoveInstance = (instanceId: string) => {
  //   dispatch(setSelectedPlayId(instanceId));
  // };

  const handleClearAll = () => {
    dispatch(clearPlayIdFilter());
  };

  // Use global color scheme function - removed local implementation

  return (
    <div className={Styles.selectedPlayFilters}>
      <div className={Styles.selectedPlayFiltersHeader}>
        <div className={Styles.selectedPlayFiltersTitleWrapper}>
          <span className={Styles.selectedPlayFiltersTitle}>Filtering by play instances</span>
          <span className={Styles.selectedPlayFiltersCount}>({selectedPlayId ? 1 : 0})</span>
        </div>
        <button
          className={Styles.selectedPlayFiltersClearAll}
          onClick={handleClearAll}
          aria-label="Clear all play filters"
        >
          <X size={16} />
          <span>Clear all</span>
        </button>
      </div>
      <div className={Styles.selectedPlayFiltersList}>
        {/* {selectedPlayIds?.map((instanceId) => {
          const instance = plays?.flatMap((play) => play.instances).find((instance) => instance.id === instanceId);
          const play = plays?.find((play) => play.instances.some((instance) => instance.id === instanceId));
          const colorScheme = getPlayColorScheme(instanceId ?? instance?.id ?? play?.id ?? "");
          return (
            <div
              key={instanceId}
              className={Styles.selectedPlayFiltersTag}
              style={{
                backgroundColor: colorScheme.background,
                color: colorScheme.text,
                borderColor: colorScheme.primary,
              }}
            >
              <span className={Styles.selectedPlayFiltersTagDot} style={{ backgroundColor: colorScheme.primary }} />
              <span className={Styles.selectedPlayFiltersTagText}>{instance?.title}</span>
              <button
                className={Styles.selectedPlayFiltersTagRemove}
                onClick={() => handleRemoveInstance(instanceId)}
                aria-label={`Remove ${instance?.title} instance filter`}
              >
                <X size={14} />
              </button>
            </div>
          );
        })} */}
      </div>
    </div>
  );
};

export default SelectedPlayFilters;
