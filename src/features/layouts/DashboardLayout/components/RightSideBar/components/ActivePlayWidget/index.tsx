import ContentShimmer from "@app/components/ContentShimmer";
import Styles from "./index.module.scss";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import { useNavigate } from "react-router-dom";
import { useAppSelector, useAppDispatch } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { selectLeadsFilters, setSelectedPlayId } from "@store/slices/leads";
import { getPlayColorScheme } from "@utils/color-scheme";

const ActivePlayWidget = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);
  const leadsFilters = useAppSelector(selectLeadsFilters);
  const selectedPlayId = leadsFilters.selectedPlayId;

  const { data: plays, isLoading: isLoadingPlays } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id, active: true },
    { skip: !activeCompany?.id }
  );

  const handleInstanceClick = (instanceId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    dispatch(setSelectedPlayId(instanceId));

    // TODO: Remove this when plays are available in other categories
    // For now, always switch to custom_triggers tab when an instance is selected
  };

  // Use global color scheme function - removed local implementation

  return (
    <div className={Styles.playLibrary}>
      <div className={Styles.playLibraryActive}>
        <span className={Styles.playLibraryActiveText}>
          <div className={Styles.playLibraryActiveTextIcon}></div>
          Generating Leads
        </span>
        {!isLoadingPlays && plays && plays.length > 0 && (
          <span className={Styles.playLibraryActiveCount}>
            {" "}
            in {plays.flatMap((play) => play.instances).filter((instance) => instance.is_active).length} plays
          </span>
        )}
      </div>
      <div className={Styles.playLibraryContent}>
        <div className={Styles.playLibraryHeader}>
          <div className={Styles.playLibraryHeaderTitle}>Active Plays</div>
          <div className={Styles.playLibraryHeaderDescription}>Plays use triggers to find prospects ready to buy.</div>
          <div className={Styles.playLibraryHeaderButton} onClick={() => navigate("/dashboard/plays")}>
            See All Plays
          </div>
        </div>

        <div className={Styles.playLibraryList}>
          {isLoadingPlays ? (
            <div className={Styles.playLibraryLoading}>
              <ContentShimmer variant="list" rows={4} ariaLabel="Loading plays" />
            </div>
          ) : plays && plays.length > 0 ? (
            plays.map((play) => {
              const hasInstances = play.instances && play.instances.length > 0;

              return (
                <div key={play.id} className={Styles.playLibraryItem}>
                  {/* <div
                    className={Styles.playLibraryPlay}
                    style={{
                      backgroundColor: "#fdfcfd",
                      borderColor: colorScheme.primary,
                    }}
                    onClick={(e) => handlePlayClick(play.id, e)}
                  >
                    <img
                      src={isExpanded ? ChevronDownIcon : ChevronRightIcon}
                      alt={isExpanded ? "Collapse" : "Expand"}
                      className={Styles.playLibraryPlayChevron}
                    />
                    <span className={Styles.playLibraryPlayDot} style={{ backgroundColor: colorScheme.primary }} />
                    <span className={Styles.playLibraryPlayText}>{play.title}</span>
                    <span className={Styles.playLibraryPlayCount}>
                      {hasInstances ? play.instances.filter((instance) => instance.is_active).length : 0}
                    </span>
                  </div> */}

                  {/* Instances List (shown when expanded) */}
                  {hasInstances && (
                    <div className={Styles.playLibraryInstances}>
                      {play.instances
                        .filter((instance) => instance.is_active)
                        .map((instance) => {
                          const isSelected = selectedPlayId === instance.id;
                          const colorScheme = getPlayColorScheme(instance.id);
                          return (
                            <div
                              key={instance.id}
                              className={Styles.playLibraryInstance}
                              style={{
                                backgroundColor: isSelected ? colorScheme.background : "#ffffff",
                                color: isSelected ? colorScheme.text : "#333333",
                                borderColor: isSelected ? colorScheme.primary : "#e5e7eb",
                              }}
                              onClick={(e) => handleInstanceClick(instance.id, e)}
                            >
                              <span
                                className={Styles.playLibraryPlayDot}
                                style={{ backgroundColor: colorScheme.primary }}
                              />

                              <span className={Styles.playLibraryInstanceText}>{instance.title}</span>

                              {isSelected && <span className={Styles.playLibraryInstanceCheck}>✓</span>}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className={Styles.playLibraryEmpty}>No active plays</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivePlayWidget;
