export interface FilterOption {
  value: string;
  label: string;
  disabled?: boolean;
  textColor?: string;
  backgroundColor?: string;
  borderColor?: string;
}

export interface FilterSection {
  id: string;

  title: string;
  isShow?: boolean;
  type: "single" | "multiple" | "searchable";
  options: FilterOption[];
  isExpanded?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
}

export interface SelectedFilter {
  type: string;
  value: string;
  label: string;
  displayLabel: string;
}

export interface FilterConfig {
  isShowHeader?: boolean;
  sections: FilterSection[];
  onFilterChange: (sectionId: string, value: string | string[]) => void;
  selectedFilters: Record<string, string | string[]>;
  onClearAll?: () => void;
  onRemoveFilter?: (filterType: string, filterValue: string) => void;
  analytics?: {
    onFilterChange?: (sectionId: string, from: any, to: any) => void;
    onFilterExpand?: (isExpanded: boolean) => void;
    onFilterClear?: () => void;
    onFilterRemove?: (filterType: string, filterValue: string) => void;
  };
}

export interface SingleSelectProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  sectionId: string;
}

export interface MultipleSelectProps {
  options: FilterOption[];
  value: string[];
  onChange: (value: string[]) => void;
  sectionId: string;
}

export interface SearchableMultipleSelectProps extends MultipleSelectProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  searchPlaceholder?: string;
  filteredOptions: FilterOption[];
}
