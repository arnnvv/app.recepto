import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Star,
  Clock,
  DollarSign,
  MapPin,
  UserPlus,
  CheckCircle,
  Send,
  RotateCcw,
} from "lucide-react";
import styles from "./index.module.scss";
import { FilterConfig, FilterSection, SelectedFilter } from "./types";
import SingleSelect from "./SingleSelectItem";
import MultipleSelect from "./MultipleSelectItem";
import SearchableMultipleSelect from "./SearchableMultipleSelect";
import FilterTag from "./FilterTag";

const Filter: React.FC<FilterConfig> = ({
  isShowHeader = true,
  sections,
  onFilterChange,
  selectedFilters,
  onClearAll,
  onRemoveFilter,
  analytics,
}) => {
  const [activeSection, setActiveSection] = useState<string | null>(() => {
    const firstVisibleSection = sections.find((section) => section.isShow);
    return firstVisibleSection ? firstVisibleSection.id : null;
  });
  const [searchTerms, setSearchTerms] = useState<Record<string, string>>({});

  const toggleSection = (sectionId: string) => {
    const nextSection = activeSection === sectionId ? null : sectionId;
    setActiveSection(nextSection);
  };

  const getIconForSection = (sectionId: string) => {
    switch (sectionId) {
      case "score":
        return <Star size={16} />;
      case "time":
        return <Clock size={16} />;
      case "pricing":
        return <DollarSign size={16} />;
      case "location":
        return <MapPin size={16} />;
      case "added_by":
        return <UserPlus size={16} />;
      case "contact_status":
        return <CheckCircle size={16} />;
      case "accounts_with":
        return <Send size={16} />;
      default:
        return null;
    }
  };

  const getSelectedFilters = (): SelectedFilter[] => {
    const selected: SelectedFilter[] = [];

    sections.forEach((section) => {
      const currentValue = selectedFilters[section.id];

      if (!currentValue) return;

      if (Array.isArray(currentValue)) {
        currentValue.forEach((value) => {
          const option = section.options.find((opt) => opt.value === value);
          if (option) {
            selected.push({
              type: section.id,
              value,
              label: option.label,
              displayLabel: option.label,
            });
          }
        });
      } else {
        const option = section.options.find((opt) => opt.value === currentValue);
        if (option && currentValue !== "all" && currentValue !== "") {
          selected.push({
            type: section.id,
            value: currentValue,
            label: option.label,
            displayLabel: option.label,
          });
        }
      }
    });

    return selected;
  };

  const selectedFiltersList = useMemo(() => getSelectedFilters(), [sections, selectedFilters]);
  const visibleSections = useMemo(() => sections.filter((section) => section.isShow), [sections]);

  useEffect(() => {
    if (visibleSections.length === 0) {
      if (activeSection !== null) {
        setActiveSection(null);
      }
      return;
    }

    const activeSectionExists = visibleSections.some((section) => section.id === activeSection);
    if (!activeSectionExists) {
      setActiveSection(visibleSections[0].id);
    }
  }, [visibleSections, activeSection]);

  const handleClearAllFilters = () => {
    analytics?.onFilterClear?.();
    onClearAll?.();
  };

  const handleRemoveFilter = (filterType: string, filterValue: string) => {
    analytics?.onFilterRemove?.(filterType, filterValue);
    onRemoveFilter?.(filterType, filterValue);
  };

  const handleFilterChange = (sectionId: string, value: string | string[]) => {
    const currentValue = selectedFilters[sectionId];
    analytics?.onFilterChange?.(sectionId, currentValue, value);
    onFilterChange(sectionId, value);
  };

  const handleSearchChange = (sectionId: string, term: string) => {
    setSearchTerms((prev) => ({
      ...prev,
      [sectionId]: term,
    }));
  };

  const getFilteredOptions = (section: FilterSection) => {
    const searchTerm = searchTerms[section.id] || "";
    if (!searchTerm.trim()) {
      return section.options;
    }
    return section.options.filter((option) => option.label.toLowerCase().includes(searchTerm.toLowerCase()));
  };

  const getSectionSelectionCount = (section: FilterSection) => {
    const currentValue = selectedFilters[section.id];
    return Array.isArray(currentValue)
      ? currentValue.length
      : currentValue && currentValue !== "all" && currentValue !== ""
        ? 1
        : 0;
  };

  const getSectionSelectedFilters = (section: FilterSection): SelectedFilter[] => {
    return selectedFiltersList.filter((selectedFilter) => selectedFilter.type === section.id);
  };

  const handleClearSection = (section: FilterSection) => {
    const currentValue = selectedFilters[section.id];
    if (Array.isArray(currentValue)) {
      handleFilterChange(section.id, []);
      return;
    }
    handleFilterChange(section.id, "");
  };

  const renderSectionBody = (section: FilterSection) => {
    const currentValue = selectedFilters[section.id];
    const sectionSelectedFilters = getSectionSelectedFilters(section);
    const singleValue = typeof currentValue === "string" ? currentValue : "";
    const multipleValue = Array.isArray(currentValue) ? currentValue : [];

    return (
      <div className={styles.sectionBody}>
        {sectionSelectedFilters.length > 0 && (
          <div className={styles.sectionSelectedTags}>
            {sectionSelectedFilters.map((filter, index) => (
              <FilterTag
                key={`${filter.type}-${filter.value}-${index}`}
                filter={filter}
                onRemove={handleRemoveFilter}
              />
            ))}
          </div>
        )}

        {section.type === "single" && (
          <SingleSelect
            options={section.options}
            value={singleValue}
            onChange={(value) => handleFilterChange(section.id, value)}
            sectionId={section.id}
          />
        )}

        {section.type === "multiple" && (
          <MultipleSelect
            options={section.options}
            value={multipleValue}
            onChange={(value) => handleFilterChange(section.id, value)}
            sectionId={section.id}
          />
        )}

        {section.type === "searchable" && (
          <SearchableMultipleSelect
            options={section.options}
            value={multipleValue}
            onChange={(value) => handleFilterChange(section.id, value)}
            sectionId={section.id}
            searchTerm={searchTerms[section.id] || ""}
            onSearchChange={(term) => handleSearchChange(section.id, term)}
            searchPlaceholder={section.searchPlaceholder}
            filteredOptions={getFilteredOptions(section)}
          />
        )}
      </div>
    );
  };

  const renderFilterSection = (section: FilterSection) => {
    const isActive = activeSection === section.id;
    const selectionCount = getSectionSelectionCount(section);
    const sectionRowClassName = [styles.filterSection, isActive ? styles.filterSectionExpanded : ""]
      .filter(Boolean)
      .join(" ");
    const sectionHeaderClassName = [styles.sectionHeader, selectionCount > 0 ? styles.sectionHeaderHasSelection : ""]
      .filter(Boolean)
      .join(" ");
    return (
      <div key={section.id} className={sectionRowClassName}>
        <div className={sectionHeaderClassName} onClick={() => toggleSection(section.id)}>
          <button className={styles.sectionToggleButton} type="button" aria-expanded={isActive}>
            <span className={styles.sectionTitleBlock}>
              <span className={styles.sectionTitleLeft}>
                <span className={styles.sectionIcon}>{getIconForSection(section.id)}</span>
                <span className={styles.sectionTitle}>{section.title}</span>
              </span>
              {isActive ? (
                <ChevronUp size={14} className={styles.chevronIcon} />
              ) : (
                <ChevronDown size={14} className={styles.chevronIcon} />
              )}
            </span>
          </button>
          <button
            className={styles.clearSectionButton}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearSection(section);
            }}
            disabled={selectionCount === 0}
            title={selectionCount > 0 ? `Clear (${selectionCount})` : "Clear"}
          >
            <RotateCcw size={14} strokeWidth={2.5} />
          </button>
        </div>
        {isActive && renderSectionBody(section)}
      </div>
    );
  };

  return (
    <div className={styles.filterContainer}>
      {isShowHeader && (
        <div className={styles.filterHeader}>
          <div className={styles.filterTitleGroup}>
            <div className={styles.filterTitle}>
              <span>Filters</span>
            </div>
            <button
              className={styles.clearAllButton}
              onClick={handleClearAllFilters}
              type="button"
              disabled={selectedFiltersList.length === 0}
              title="Clear All"
            >
              <RotateCcw size={14} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      )}

      <div className={styles.filterContent} id="campaign-lead-filters-content">
        {visibleSections.map(renderFilterSection)}
      </div>
    </div>
  );
};

export default Filter;
