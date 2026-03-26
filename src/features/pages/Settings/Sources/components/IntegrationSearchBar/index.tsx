import { Search, Filter } from "lucide-react";
import Styles from "./index.module.scss";

interface IntegrationSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCapability: string | null;
  onCapabilityChange: (capability: string | null) => void;
  capabilities: string[];
}

const IntegrationSearchBar = ({
  searchQuery,
  onSearchChange,
  selectedCapability,
  onCapabilityChange,
  capabilities,
}: IntegrationSearchBarProps) => {
  return (
    <div className={Styles.integrationSearchBar}>
      <div className={Styles.searchInputWrapper}>
        <Search className={Styles.searchIcon} size={18} />
        <input
          type="text"
          className={Styles.searchInput}
          placeholder="Search connected integration:"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <div className={Styles.filterWrapper}>
        <Filter className={Styles.filterIcon} size={18} />
        <select
          className={Styles.filterSelect}
          value={selectedCapability || ""}
          onChange={(e) => onCapabilityChange(e.target.value || null)}
        >
          <option value="">Integration capability</option>
          {capabilities.map((capability) => (
            <option key={capability} value={capability}>
              {capability}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default IntegrationSearchBar;
