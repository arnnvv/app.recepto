import React, { useState, useMemo, useEffect, useRef, memo, useCallback, startTransition } from "react";
import Fuse from "fuse.js";
import { useVirtualizer } from "@tanstack/react-virtual";
import Styles from "./index.module.scss";
import { X, Search, HelpCircle, Loader2 } from "lucide-react";
import { useDebounce } from "@hooks/debounce";
import ContentShimmer from "@app/components/ContentShimmer";
import Tooltip from "@components/Tooltip";

export interface SearchableSelectOption {
  id: string;
  label: string;
  value: string;
  options?: SearchableSelectOption[]; // For grouped options
}

export interface SearchableSelectGroupedOption {
  id: string;
  label: string;
  value: string;
  options: SearchableSelectOption[];
}

const TAG_BATCH_SIZE = 100;

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  selected: string[];
  onSelectionChange: (selected: string[]) => void;
  onSelectionChangeCount: (selectedCount: number) => void;
  searchPlaceholder?: string;
  label?: string;
  description?: string;
  multiple?: boolean;
  className?: string;
  showSelectAll?: boolean;
  maxVisibleResults?: number; // Limit rendered results for performance
  reverseMapping?: Record<string, string> | null; // Optional reverse mapping for values
  isLoading?: boolean; // Show loading indicator when options are being fetched
  tagBatchSize?: number; // Tags to render per batch when scrolling (default 100)
}

// Memoized flat option item component
const FlatOptionItem = memo<{
  option: SearchableSelectOption;
  isSelected: boolean;
  multiple: boolean;
  onToggle: (value: string) => void;
}>(({ option, isSelected, multiple, onToggle }) => {
  return (
    <div className={Styles.searchableSelectListItem}>
      <label className={Styles.searchableSelectCheckboxLabel}>
        <input
          type={multiple ? "checkbox" : "radio"}
          checked={isSelected}
          onChange={() => onToggle(option.value)}
          style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
        />
        <span className={Styles.searchableSelectCheckboxBox} />
        <span className={Styles.searchableSelectCheckboxLabelText}>{option.label}</span>
      </label>
    </div>
  );
});

FlatOptionItem.displayName = "FlatOptionItem";

// Memoized group component
const GroupItem = memo<{
  group: SearchableSelectOption;
  selectedGroupCount: number;
  totalCount: number;
  isExpanded: boolean;
  allGroupSelected: boolean;
  someGroupSelected: boolean;
  multiple: boolean;
  selected: string[];
  onToggleExpansion: (groupId: string) => void;
  onToggleGroup: (group: SearchableSelectOption) => void;
  onToggleOption: (value: string) => void;
  renderNestedItems?: boolean; // Control whether to render nested items (for virtualization)
}>(
  ({
    group,
    selectedGroupCount,
    totalCount,
    isExpanded,
    allGroupSelected,
    someGroupSelected,
    multiple,
    selected,
    onToggleExpansion,
    onToggleGroup,
    onToggleOption,
    renderNestedItems = true,
  }) => {
    return (
      <div className={Styles.searchableSelectGroup}>
        {/* Group header */}
        <div
          className={Styles.searchableSelectGroupHeader}
          onClick={() => onToggleExpansion(group.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggleExpansion(group.id);
            }
          }}
        >
          {/* Expand/Collapse Button - Left side */}
          <button
            type="button"
            className={`${Styles.searchableSelectGroupExpandBtn} ${isExpanded ? Styles.searchableSelectGroupExpandBtnOpen : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpansion(group.id);
            }}
            aria-label={isExpanded ? "Collapse group" : "Expand group"}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path
                d="M4 2L8 6L4 10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Checkbox for selecting all in group */}
          <label className={Styles.searchableSelectGroupCheckbox} onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={allGroupSelected}
              onChange={() => onToggleGroup(group)}
              className={Styles.searchableSelectGroupCheckboxInput}
            />
            <span
              className={`${Styles.searchableSelectGroupCheckboxBox} ${
                someGroupSelected && !allGroupSelected ? Styles.searchableSelectGroupCheckboxBoxIndeterminate : ""
              }`}
            />
          </label>

          {/* Group label */}
          <div className={Styles.searchableSelectGroupLabelWrapper}>
            <span className={Styles.searchableSelectGroupLabelText}>{group.label}</span>
            <span className={Styles.searchableSelectGroupCount}>
              {selectedGroupCount} / {totalCount}
            </span>
          </div>
        </div>

        {/* Group items - only show when expanded and renderNestedItems is true */}
        {isExpanded && group.options && renderNestedItems && (
          <div className={Styles.searchableSelectGroupItems}>
            {group.options.map((option) => (
              <div key={option.id} className={Styles.searchableSelectListItem} onClick={(e) => e.stopPropagation()}>
                <label className={Styles.searchableSelectCheckboxLabel} onClick={(e) => e.stopPropagation()}>
                  <input
                    type={multiple ? "checkbox" : "radio"}
                    checked={selected.includes(option.value)}
                    onChange={(e) => {
                      e.stopPropagation();
                      onToggleOption(option.value);
                    }}
                    style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
                  />
                  <span className={Styles.searchableSelectCheckboxBox} />
                  <span className={Styles.searchableSelectCheckboxLabelText}>{option.label}</span>
                </label>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);

GroupItem.displayName = "GroupItem";

// Memoized tag component
const TagItem = memo<{
  option: SearchableSelectOption;
  onRemove: (value: string) => void;
}>(({ option, onRemove }) => {
  return (
    <div className={Styles.searchableSelectTag}>
      <span className={Styles.searchableSelectTagLabel}>{option.label}</span>
      <button
        type="button"
        className={Styles.searchableSelectTagRemove}
        onClick={() => onRemove(option.value)}
        aria-label={`Remove ${option.label}`}
      >
        <X size={16} className={Styles.searchableSelectTagRemoveIcon} />
      </button>
    </div>
  );
});

TagItem.displayName = "TagItem";

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  selected,
  onSelectionChange,
  onSelectionChangeCount,
  searchPlaceholder = "Search...",
  label,
  description,
  multiple = true,
  className = "",
  showSelectAll = false,
  maxVisibleResults = 1000, // Default limit to prevent DOM overload
  reverseMapping = null,
  isLoading = false,
  tagBatchSize = TAG_BATCH_SIZE,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isSelectingAll, setIsSelectingAll] = useState<boolean>(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [visibleTagCount, setVisibleTagCount] = useState(tagBatchSize);
  const [isLoadingMoreTags, setIsLoadingMoreTags] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listContainerRef = useRef<HTMLDivElement>(null);
  const tagsLoadMoreRef = useRef<HTMLDivElement>(null);
  const lastManualLoadRef = useRef<number>(0);

  // Debounced search query update with startTransition for low-priority rendering
  const debouncedSetSearchQuery = useDebounce((value: string) => {
    startTransition(() => {
      setSearchQuery(value);
      setIsSearching(false); // Done searching after debounce
    });
  }, 300);

  // Set up native input listener for INSTANT typing (no React overhead)
  useEffect(() => {
    const inputElement = inputRef.current;
    if (!inputElement) return;

    const handleNativeInput = (e: Event) => {
      const value = (e.target as HTMLInputElement).value;
      // Show searching indicator immediately
      if (value.trim()) {
        setIsSearching(true);
      } else {
        setIsSearching(false);
      }
      // Use debounced callback to prevent lag with large datasets
      debouncedSetSearchQuery(value);
    };

    // Native listener = zero React overhead during typing
    inputElement.addEventListener("input", handleNativeInput);

    return () => {
      inputElement.removeEventListener("input", handleNativeInput);
    };
  }, [debouncedSetSearchQuery]);

  // Check if options are grouped (have nested options)
  const isGrouped = useMemo(() => {
    return options.length > 0 && options[0].options !== undefined;
  }, [options]);

  // Build value-to-group lookup map once (much faster than repeated finds)
  const valueToGroupMap = useMemo(() => {
    const map = new Map<string, string>();
    if (isGrouped) {
      if (reverseMapping) return new Map<string, string>(Object.entries(reverseMapping));
      options.forEach((group) => {
        group.options?.forEach((opt) => {
          map.set(opt.value, group.value);
        });
      });
    }
    return map;
  }, [options, isGrouped, reverseMapping]);

  // Compute group selection counts (optimized with lookup map)
  const selectedGroupCounts = useMemo(() => {
    const counts = new Map<string, number>();
    selected.forEach((value) => {
      const groupValue = valueToGroupMap.get(value);
      if (groupValue) {
        counts.set(groupValue, (counts.get(groupValue) || 0) + 1);
      }
    });
    return counts;
  }, [selected, valueToGroupMap]);

  // Toggle group expansion
  const toggleGroupExpansion = useCallback((groupId: string) => {
    setExpandedGroups((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) {
        newSet.delete(groupId);
      } else {
        newSet.add(groupId);
      }
      return newSet;
    });
  }, []);

  // Flatten all options for easier searching and selection tracking
  const flatOptions = useMemo(() => {
    if (!isGrouped) return options;

    const flattened: SearchableSelectOption[] = [];
    options.forEach((group) => {
      if (group.options) {
        flattened.push(...group.options);
      }
    });
    return flattened;
  }, [options, isGrouped]);

  // Create value-to-option lookup map for O(1) access (critical for tag rendering performance)
  const valueToOptionMap = useMemo(() => {
    const map = new Map<string, SearchableSelectOption>();
    flatOptions.forEach((opt) => {
      map.set(opt.value, opt);
    });
    return map;
  }, [flatOptions]);

  // Create Fuse instances for ultra-fast fuzzy search (memoized)
  const fuseInstances = useMemo(() => {
    const fuseOptions = {
      keys: ["label"],
      threshold: 0, // Slightly higher threshold = faster search, less fuzzy
      ignoreLocation: true,
      minMatchCharLength: 1,
      distance: 100, // Limit search distance for better performance
    };

    if (isGrouped) {
      // Create Fuse instance for groups
      const groupFuse = new Fuse(options, {
        ...fuseOptions,
        keys: ["label"],
      });

      // Create Fuse instances for each group's options
      const optionFuseMap = new Map<string, Fuse<SearchableSelectOption>>();
      options.forEach((group) => {
        if (group.options) {
          optionFuseMap.set(group.value, new Fuse(group.options, fuseOptions));
        }
      });

      return { groupFuse, optionFuseMap };
    }

    // Create Fuse instance for flat options
    return { flatFuse: new Fuse(options, fuseOptions) };
  }, [options, isGrouped]);

  // Lightning-fast Fuse.js fuzzy filtering with result limiting for performance
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) {
      // Limit initial display if dataset is huge
      return options.length > maxVisibleResults ? options.slice(0, maxVisibleResults) : options;
    }

    if (isGrouped && fuseInstances.groupFuse && fuseInstances.optionFuseMap) {
      const filtered: SearchableSelectOption[] = [];
      let totalItems = 0;

      for (const group of options) {
        if (!group.options) continue;
        if (totalItems >= maxVisibleResults) break;

        // Search within group's options
        const optionFuse = fuseInstances.optionFuseMap.get(group.value);
        const matchingOptions = optionFuse ? optionFuse.search(searchQuery).map((result) => result.item) : [];

        // Check if group name itself matches
        const groupMatches = fuseInstances.groupFuse
          .search(searchQuery)
          .some((result) => result.item.value === group.value);

        // Include group if name matches OR if any option matches
        if (groupMatches || matchingOptions.length > 0) {
          const optionsToShow = matchingOptions.length > 0 ? matchingOptions : group.options;
          const remainingSpace = maxVisibleResults - totalItems;

          filtered.push({
            ...group,
            options: optionsToShow.slice(0, remainingSpace),
          });

          totalItems += optionsToShow.length;
        }
      }

      return filtered;
    }

    // Filter flat options with Fuse and limit results
    if (fuseInstances.flatFuse) {
      const results = fuseInstances.flatFuse.search(searchQuery).map((result) => result.item);
      return results.slice(0, maxVisibleResults);
    }

    return options.slice(0, maxVisibleResults);
  }, [options, searchQuery, isGrouped, fuseInstances, maxVisibleResults]);

  // Groups are collapsed by default - no auto-expand logic

  const allSelected = useMemo(() => {
    if (flatOptions.length === 0) return false;
    // Optimize by using Set for O(1) lookups instead of O(n) includes
    const selectedSet = new Set(selected);
    return flatOptions.every((option) => selectedSet.has(option.value));
  }, [flatOptions, selected]);

  const handleToggleOption = useCallback(
    (optionValue: string) => {
      if (multiple) {
        const existingOption = selected.includes(optionValue);
        const newSelected = existingOption ? selected.filter((id) => id !== optionValue) : [...selected, optionValue];
        onSelectionChange(newSelected);
      } else {
        onSelectionChange([optionValue]);
      }
    },
    [multiple, selected, onSelectionChange]
  );

  const groupValuesDict = useMemo(
    () => new Map(options.map((group) => [group.value, group.options?.map((opt) => opt.value) || []])),
    [options]
  );

  const handleToggleGroup = useCallback(
    (group: SearchableSelectOption) => {
      if (!group.options || !multiple) return;

      const groupValues = groupValuesDict.get(group.value) || [];
      const allGroupSelected = selectedGroupCounts.get(group.value) === groupValues.length;

      let newSelected: string[];
      if (allGroupSelected) {
        // Deselect all items in the group
        newSelected = selected.filter((val) => !groupValues.includes(val));
      } else {
        // Select all items in the group
        const valuesToAdd = groupValues.filter((val) => !selected.includes(val));
        newSelected = [...selected, ...valuesToAdd];
      }

      onSelectionChange(newSelected);
    },
    [multiple, selected, onSelectionChange, groupValuesDict, selectedGroupCounts]
  );

  const handleSelectAll = useCallback(() => {
    setIsSelectingAll(true);

    // Use startTransition for non-blocking UI update
    startTransition(() => {
      if (allSelected) {
        onSelectionChange([]);
      } else {
        onSelectionChange(flatOptions.map((option) => option.value));
      }

      // Small delay to show the loading indicator
      setTimeout(() => {
        setIsSelectingAll(false);
      }, 100);
    });
  }, [allSelected, flatOptions, onSelectionChange]);

  // Calculate if results are truncated
  const isTruncated = useMemo(() => {
    if (!searchQuery.trim() && options.length > maxVisibleResults) return true;
    // Additional check could be added for search results if needed
    return false;
  }, [searchQuery, options.length, maxVisibleResults]);

  // Tag virtualization: only render a batch, load more on scroll
  const effectiveVisibleCount = Math.min(visibleTagCount, selected.length);
  const visibleTags = useMemo(() => selected.slice(0, effectiveVisibleCount), [selected, effectiveVisibleCount]);
  const hasMoreTags = selected.length > effectiveVisibleCount;
  const remainingTagCount = selected.length - effectiveVisibleCount;

  // Reset visible count when selection shrinks below it
  useEffect(() => {
    if (selected.length < visibleTagCount) {
      setVisibleTagCount(Math.min(tagBatchSize, selected.length));
    }
  }, [selected.length, visibleTagCount, tagBatchSize]);

  // Intersection Observer: load more tags when user scrolls to bottom of tags container
  const tagsContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sentinel = tagsLoadMoreRef.current;
    const root = tagsContainerRef.current;
    if (!hasMoreTags || !sentinel || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting || isLoadingMoreTags) return;
        if (Date.now() - lastManualLoadRef.current < 400) return;

        setIsLoadingMoreTags(true);
        startTransition(() => {
          setVisibleTagCount((prev) => Math.min(prev + tagBatchSize, selected.length));
          requestAnimationFrame(() => setIsLoadingMoreTags(false));
        });
      },
      { root, rootMargin: "80px", threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreTags, isLoadingMoreTags, selected.length, tagBatchSize]);

  // Create flattened list for virtualization
  // This includes group headers and their items (when expanded)
  type VirtualItem = {
    type: "group" | "option";
    group?: SearchableSelectOption;
    option?: SearchableSelectOption;
    groupId?: string;
    index: number;
  };

  const virtualItems = useMemo(() => {
    const items: VirtualItem[] = [];

    if (isGrouped) {
      filteredOptions.forEach((group) => {
        if (!group.options) return;

        // Add group header
        items.push({
          type: "group",
          group,
          groupId: group.id,
          index: items.length,
        });

        // Add group items if expanded
        const isExpanded = expandedGroups.has(group.id);
        if (isExpanded) {
          group.options.forEach((option) => {
            items.push({
              type: "option",
              option,
              groupId: group.id,
              index: items.length,
            });
          });
        }
      });
    } else {
      // Flat options
      filteredOptions.forEach((option) => {
        items.push({
          type: "option",
          option,
          index: items.length,
        });
      });
    }

    return items;
  }, [filteredOptions, isGrouped, expandedGroups]);

  // Initialize virtualizer
  const virtualizer = useVirtualizer({
    count: virtualItems.length,
    getScrollElement: () => listContainerRef.current,
    estimateSize: (index) => {
      const item = virtualItems[index];
      if (!item) return 36; // Default height

      if (item.type === "group") {
        return 36; // Group header height
      }
      return 30; // Option item height
    },
    overscan: 5, // Render 5 extra items for smooth scrolling
  });

  // Render virtualized list
  const renderVirtualItem = useCallback(
    (virtualItem: VirtualItem) => {
      if (virtualItem.type === "group" && virtualItem.group) {
        const group = virtualItem.group;
        if (!group.options) return null;
        const selectedGroupCount = selectedGroupCounts.get(group.value) || 0;
        const groupValues = groupValuesDict.get(group.value) || [];
        const allGroupSelected = selectedGroupCount === groupValues.length;
        const someGroupSelected = selectedGroupCount > 0 && selectedGroupCount < groupValues.length;
        const isExpanded = expandedGroups.has(group.id);

        return (
          <GroupItem
            key={group.id}
            group={group}
            selectedGroupCount={selectedGroupCount}
            totalCount={groupValues.length}
            isExpanded={isExpanded}
            allGroupSelected={allGroupSelected}
            someGroupSelected={someGroupSelected}
            multiple={multiple}
            selected={selected}
            onToggleExpansion={toggleGroupExpansion}
            onToggleGroup={handleToggleGroup}
            onToggleOption={handleToggleOption}
            renderNestedItems={false}
          />
        );
      }

      if (virtualItem.type === "option" && virtualItem.option) {
        // If this is a nested option (has groupId), add indentation
        const isNested = !!virtualItem.groupId;
        return (
          <div key={virtualItem.option.id} style={isNested ? { paddingLeft: "36px" } : undefined}>
            <FlatOptionItem
              option={virtualItem.option}
              isSelected={selected.includes(virtualItem.option.value)}
              multiple={multiple}
              onToggle={handleToggleOption}
            />
          </div>
        );
      }

      return null;
    },
    [
      selectedGroupCounts,
      groupValuesDict,
      expandedGroups,
      multiple,
      selected,
      toggleGroupExpansion,
      handleToggleGroup,
      handleToggleOption,
    ]
  );

  useEffect(() => {
    const selectedLabels = selected.map((selectedValue) => {
      const option = valueToOptionMap.get(selectedValue);
      if (!option) return null;
      return option.label;
    });
    onSelectionChangeCount(selectedLabels.filter((label) => label !== null).length);
  }, [selected.length, onSelectionChangeCount]);

  return (
    <div className={`${Styles.searchableSelect} ${className}`}>
      {label && (
        <div className={Styles.searchableSelectHeaderWrapper}>
          <label className={Styles.searchableSelectLabel}>{label}</label>
          {description && (
            <Tooltip content={description}>
              <HelpCircle size={14} className={Styles.searchableSelectInfoIcon} />
            </Tooltip>
          )}
        </div>
      )}

      <div className={Styles.searchableSelectSearch}>
        <Search className={Styles.searchableSelectSearchIcon} size={18} aria-hidden />
        {/* Uncontrolled input with native event listener - NO React overhead = zero lag */}
        <input
          ref={inputRef}
          className={Styles.searchableSelectSearchInput}
          type="text"
          placeholder={searchPlaceholder}
          disabled={isLoading}
        />
        {isSearching && !isLoading && (
          <div className={Styles.searchableSelectSearchLoader}>
            <Loader2 className={Styles.searchableSelectSearchLoaderSpinner} size={18} />
          </div>
        )}
      </div>

      <div className={Styles.searchableSelectList} ref={listContainerRef}>
        {showSelectAll && multiple && !searchQuery && !isLoading && (
          <div className={`${Styles.searchableSelectListItem} ${Styles.searchableSelectSelectAllItem}`}>
            <label className={Styles.searchableSelectCheckboxLabel}>
              <input
                type="checkbox"
                checked={allSelected}
                onChange={handleSelectAll}
                disabled={isSelectingAll}
                style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
              />
              <span className={Styles.searchableSelectCheckboxBox} />
              <span className={Styles.searchableSelectCheckboxLabelText}>
                <strong>Select All</strong>
                {isSelectingAll && (
                  <Loader2 className={Styles.searchableSelectInlineLoader} size={16} style={{ marginLeft: "8px" }} />
                )}
              </span>
            </label>
          </div>
        )}
        {isLoading ? (
          <div className={Styles.searchableSelectLoading}>
            <ContentShimmer variant="options" rows={5} ariaLabel="Loading options" />
          </div>
        ) : virtualItems.length === 0 ? (
          <div className={Styles.searchableSelectEmpty}>No options found</div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const item = virtualItems[virtualRow.index];
              if (!item) return null;

              return (
                <div
                  key={virtualRow.key}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  {renderVirtualItem(item)}
                </div>
              );
            })}
          </div>
        )}
        {isTruncated && (
          <div className={Styles.searchableSelectEmpty} style={{ fontStyle: "italic", opacity: 0.7 }}>
            Showing first {maxVisibleResults} results. Use search to narrow down.
          </div>
        )}
      </div>
      {/* Display selected items as tags - virtualized: show batch, load more on scroll */}
      {selected.length > 0 && (
        <div ref={tagsContainerRef} className={Styles.searchableSelectTags}>
          {visibleTags.map((selectedValue) => {
            const option = valueToOptionMap.get(selectedValue);
            if (!option) return null;
            return <TagItem key={selectedValue} option={option} onRemove={handleToggleOption} />;
          })}
          {hasMoreTags && (
            <div
              ref={tagsLoadMoreRef}
              className={Styles.searchableSelectTagsLoadMore}
              onClick={() => {
                if (isLoadingMoreTags) return;
                lastManualLoadRef.current = Date.now();
                setIsLoadingMoreTags(true);
                startTransition(() => {
                  setVisibleTagCount((prev) => Math.min(prev + tagBatchSize, selected.length));
                  requestAnimationFrame(() => setIsLoadingMoreTags(false));
                });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !isLoadingMoreTags) {
                  e.preventDefault();
                  setVisibleTagCount((prev) => Math.min(prev + tagBatchSize, selected.length));
                }
              }}
            >
              {isLoadingMoreTags ? (
                <Loader2 className={Styles.searchableSelectTagsLoadMoreSpinner} size={16} />
              ) : (
                `See ${remainingTagCount} more`
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
