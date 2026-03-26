/**
 * Play Filter semantics:
 * - In all views (SCOUT, MANUAL, IN_QUEUE), items are PlayInstances.
 * - `selectedPlayInstanceId` is the canonical leads-slice name for this filter.
 * - `selectedPlayId` remains the legacy slice field, and both refer to `PlayInstance.id`.
 * - Do not confuse with CompanyPlay.id (PlayConfiguration.id).
 */
import { Search, X, BotMessageSquare, GripVertical } from "lucide-react";
import { Icon } from "@iconify/react";
import type { PlayInstance, PlayInstanceId } from "@app/types";
import Styles from "./index.module.scss";
import AllPlaysIcon from "@assets/icons/qualifiedLead/all-play.svg";
import { useAppSelector } from "@store";
import { selectQualifiedLeadViewFilter, setLeadFilterOptions, setQualifiedLeadViewFilter } from "@store/slices/filter";
import { setSelectedPlayInstanceId, clearPlayIdFilter, selectSelectedPlayInstanceId } from "@store/slices/leads";
import { useAppDispatch } from "@store";
import { useState, useMemo, useCallback, useEffect } from "react";
import type { CSSProperties } from "react";
import { getPlayColorScheme } from "@utils/color-scheme";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useGetCompanyPlaysQuery, useReorderCompanyPlayMutation } from "@services/api/backend/plays";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { selectLeadFilterOptions } from "@store/slices/filter";
import { QualifiedLeadViewEnum } from "@utils/constants";
import { DndContext, DragEndEvent, DragStartEvent, DragOverlay } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type PlayFilterItem = Pick<PlayInstance, "id" | "title" | "order"> & {
  type?: "play";
};

type SortablePlayItemProps = {
  play: PlayFilterItem;
  isActive: boolean;
  onPlayClick: (id: PlayInstanceId) => void;
};

const SortablePlayItem = ({ play, isActive, onPlayClick }: SortablePlayItemProps) => {
  type PlayListItemStyle = CSSProperties & {
    "--play-active-bg"?: string;
    "--play-active-border"?: string;
    "--play-active-text"?: string;
  };

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: play.id,
  });

  const playColorScheme = getPlayColorScheme(play.id);
  const PlayIcon = getIconForPlay(play.title);
  const activeStyles: PlayListItemStyle | undefined = isActive
    ? {
        "--play-active-bg": playColorScheme.background,
        "--play-active-border": playColorScheme.primary,
        "--play-active-text": playColorScheme.text,
      }
    : undefined;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, ...activeStyles }}
      className={`${Styles.playFilterListItem} ${isActive ? Styles.playFilterListItemActive : ""} ${isDragging ? Styles.playFilterListItemDragging : ""}`}
      onClick={() => {
        onPlayClick(play.id);
      }}
    >
      <div
        className={Styles.playFilterListItemDragHandle}
        {...attributes}
        {...listeners}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <GripVertical size={16} className={Styles.playFilterListItemDragHandleIcon} />
      </div>

      <div className={Styles.playFilterListItemIconBadge} style={{ backgroundColor: playColorScheme.primary }}>
        <PlayIcon className={Styles.playFilterListItemIcon} size={12} strokeWidth={2.5} color="white" />
      </div>
      <span className={Styles.playFilterListItemText}>{play.title}</span>
    </div>
  );
};

export const PlayFilter = () => {
  const dispatch = useAppDispatch();
  const qualifiedLeadViewFilter = useAppSelector(selectQualifiedLeadViewFilter);
  const selectedPlayInstanceId = useAppSelector(selectSelectedPlayInstanceId);
  const leadFilterOptions = useAppSelector(selectLeadFilterOptions);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [orderedItems, setOrderedItems] = useState<PlayFilterItem[]>([]);
  const [activeId, setActiveId] = useState<PlayInstanceId | null>(null);
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id || "", active: true },
    { skip: !activeCompany?.id }
  );
  const [reorderCompanyPlay] = useReorderCompanyPlayMutation();

  const automatedPlayInstances = useMemo(() => {
    return (
      companyPlays
        ?.flatMap(
          (play) =>
            play.instances?.filter((instance) => instance.is_active && instance.qualifications_enabled === true) ?? []
        )
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) ?? []
    );
  }, [companyPlays]);

  const manualPlayInstances = useMemo(() => {
    return (
      companyPlays
        ?.flatMap(
          (play) =>
            play.instances?.filter((instance) => instance.is_active && instance.qualifications_enabled === false) ?? []
        )
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) ?? []
    );
  }, [companyPlays]);

  const plays = useMemo(() => {
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT) {
      return automatedPlayInstances;
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL) {
      const playItems: PlayFilterItem[] = manualPlayInstances.map((instance) => ({
        id: instance.id,
        title: instance.title,
        order: instance.order,
        type: "play",
      }));

      return [...playItems];
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE) {
      return automatedPlayInstances;
    }
    return [];
  }, [qualifiedLeadViewFilter, automatedPlayInstances, manualPlayInstances]);

  const totalActivePlayCount = useMemo(
    () => automatedPlayInstances.length + manualPlayInstances.length,
    [automatedPlayInstances, manualPlayInstances]
  );
  const shouldShowViewTabs =
    qualifiedLeadViewFilter !== QualifiedLeadViewEnum.IN_QUEUE && manualPlayInstances.length > 0;

  const isAllPlaysActive = useMemo(() => {
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT) {
      return !selectedPlayInstanceId || selectedPlayInstanceId === "";
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL) {
      const hasSelectedPlay = Boolean(selectedPlayInstanceId);
      const hasIntentTabSelected = Boolean(leadFilterOptions);
      return !hasSelectedPlay && !hasIntentTabSelected;
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE) {
      return !selectedPlayInstanceId || selectedPlayInstanceId === "";
    }
    return false;
  }, [qualifiedLeadViewFilter, selectedPlayInstanceId, leadFilterOptions]);

  const allPlaysTitle = useMemo(() => {
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT) {
      return "All Auto-Qualify Plays";
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL) {
      return "All Manual Review Plays";
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE) {
      return "All Auto-Qualified Leads";
    }
    return "All Plays";
  }, [qualifiedLeadViewFilter]);

  const handleAllPlaysClick = () => {
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT) {
      dispatch(setSelectedPlayInstanceId(""));
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL) {
      dispatch(clearPlayIdFilter());
      dispatch(setLeadFilterOptions(""));
    }
    if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE) {
      dispatch(setSelectedPlayInstanceId(""));
    }
  };

  const handlePlayClick = useCallback(
    (id: PlayInstanceId) => {
      if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT) {
        dispatch(setSelectedPlayInstanceId(id));
      }
      if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL) {
        dispatch(setSelectedPlayInstanceId(id));
        dispatch(setLeadFilterOptions(""));
      }
      if (qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE) {
        dispatch(setSelectedPlayInstanceId(id));
      }
    },
    [qualifiedLeadViewFilter, dispatch]
  );

  const handleSearchToggle = () => {
    setIsSearchOpen(!isSearchOpen);
    if (isSearchOpen) {
      setSearchQuery("");
    }
  };

  const handleSearchClose = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
  };

  const filteredPlayItems = useMemo(() => {
    if (!searchQuery.trim()) {
      return plays || [];
    }
    return plays?.filter((play) => play?.title?.toLowerCase().includes(searchQuery.toLowerCase())) || [];
  }, [searchQuery, plays, qualifiedLeadViewFilter]);

  // Initialize orderedItems when filteredPlayItems changes
  useEffect(() => {
    setOrderedItems(filteredPlayItems);
  }, [qualifiedLeadViewFilter]);

  // Update orderedItems when filteredPlayItems changes (but preserve order if possible)
  useEffect(() => {
    if (filteredPlayItems.length > 0) {
      if (orderedItems.length === 0) {
        setOrderedItems(filteredPlayItems);
      } else {
        // Update order if items changed (e.g., search filter changed)
        const currentIds = orderedItems.map((item) => item.id);
        const filteredIds = filteredPlayItems.map((item) => item.id);

        // Check if the items have actually changed
        const idsMatch =
          currentIds.length === filteredIds.length && currentIds.every((id, index) => id === filteredIds[index]);

        if (!idsMatch) {
          // Preserve order of existing items, add new ones at the end
          const existingItems = orderedItems.filter((item) => filteredIds.includes(item.id));
          const newItems = filteredPlayItems.filter((item) => !currentIds.includes(item.id));
          setOrderedItems([...existingItems, ...newItems]);
        }
      }
    } else {
      setOrderedItems([]);
    }
  }, [filteredPlayItems]);

  const itemsToRender =
    orderedItems.length > 0 && orderedItems.length === filteredPlayItems.length ? orderedItems : filteredPlayItems;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over || active.id === over.id || !activeCompany?.id) {
      return;
    }

    const oldIndex = itemsToRender.findIndex((item) => item.id === active.id);
    const newIndex = itemsToRender.findIndex((item) => item.id === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      const newOrder = arrayMove(itemsToRender, oldIndex, newIndex);
      setOrderedItems(newOrder);

      // Call API to update the order
      try {
        await reorderCompanyPlay({
          companyId: activeCompany.id,
          data: {
            company_play_id: String(active.id),
            new_order: newIndex + 1, // Orders start from 1
          },
        }).unwrap();
      } catch (error) {
        console.error("Error reordering play:", error);
        // Revert the local state on error
        setOrderedItems(itemsToRender);
      }
    }
  };

  return (
    <div className={Styles.playFilterWrapper}>
      <div className={Styles.playFilter}>
        <div className={Styles.playFilterHeader}>
          {!isSearchOpen ? (
            <>
              <div className={Styles.playFilterHeaderLeft}>
                <h3 className={Styles.playFilterHeaderTitle}>Active Plays</h3>
                <span className={Styles.playFilterHeaderCount}>
                  {qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE
                    ? automatedPlayInstances.length
                    : totalActivePlayCount}
                </span>
              </div>
              <div className={Styles.playFilterHeaderSearch} onClick={handleSearchToggle}>
                <Search size={16} className={Styles.playFilterHeaderSearchIcon} />
              </div>
            </>
          ) : (
            <div className={Styles.playFilterHeaderSearchBar}>
              <Search size={16} className={Styles.playFilterHeaderSearchBarIcon} />
              <input
                type="text"
                className={Styles.playFilterHeaderSearchBarInput}
                placeholder="Search plays..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
              />
              <button className={Styles.playFilterHeaderSearchBarClose} onClick={handleSearchClose}>
                <X size={16} />
              </button>
            </div>
          )}
        </div>
        {shouldShowViewTabs && (
          <div className={Styles.playFilterTabs}>
            <button
              className={`${Styles.playFilterTab} ${
                qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT ? Styles.playFilterTabActive : ""
              }`}
              onClick={() => {
                dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.SCOUT));
                dispatch(clearPlayIdFilter());
                dispatch(setLeadFilterOptions(""));
              }}
              type="button"
            >
              <BotMessageSquare className={Styles.playFilterTabIcon} aria-hidden="true" strokeWidth={2} />
              <span className={Styles.playFilterTabText}>Auto</span>
              {automatedPlayInstances.length > 0 && (
                <span className={Styles.playFilterTabBadge}>{automatedPlayInstances.length}</span>
              )}
            </button>
            <button
              className={`${Styles.playFilterTab} ${
                qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL ? Styles.playFilterTabActive : ""
              }`}
              onClick={() => {
                dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.MANUAL));
                dispatch(clearPlayIdFilter());
                dispatch(setLeadFilterOptions(""));
              }}
              type="button"
            >
              <Icon icon="ph:hand-tap" className={Styles.playFilterTabIcon} width={18} height={18} />
              <span className={Styles.playFilterTabText}>Manual</span>
            </button>
          </div>
        )}
        <div
          className={`${Styles.playFilterAllPlays} ${isAllPlaysActive ? Styles.playFilterAllPlaysActive : ""}`}
          onClick={handleAllPlaysClick}
        >
          <img src={AllPlaysIcon} alt={allPlaysTitle} className={Styles.playFilterAllPlaysIcon} />
          <span className={Styles.playFilterAllPlaysTitle}>{allPlaysTitle}</span>
          {/* <div className={Styles.playFilterAllPlaysCountWrapper}>
            <span className={Styles.playFilterAllPlaysCount}>{plays.length}</span>
            <div className={Styles.playFilterAllPlaysCountIcon}></div>
          </div> */}
        </div>
        <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <SortableContext items={itemsToRender.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            <div className={Styles.playFilterList}>
              {itemsToRender.length > 0 ? (
                itemsToRender.map((play) => (
                  <SortablePlayItem
                    key={play.id}
                    play={play}
                    isActive={
                      qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT ||
                      qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE
                        ? selectedPlayInstanceId === play.id
                        : qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL
                          ? play.type === "play"
                            ? selectedPlayInstanceId === play.id
                            : leadFilterOptions === play.id
                          : false
                    }
                    onPlayClick={handlePlayClick}
                  />
                ))
              ) : (
                <div className={Styles.playFilterListEmpty}>
                  <p className={Styles.playFilterListEmptyText}>No plays found</p>
                  {searchQuery.trim().length > 0 && (
                    <button className={Styles.playFilterListEmptyButton} onClick={() => setSearchQuery("")}>
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </div>
          </SortableContext>
          <DragOverlay>
            {activeId ? (
              <div className={Styles.playFilterListItem} style={{ opacity: 0.5 }}>
                <span className={Styles.playFilterListItemText}>
                  {itemsToRender.find((item) => item.id === activeId)?.title || ""}
                </span>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
};
