import React from "react";
import Styles from "./index.module.scss";
import SearchIcon from "@assets/icons/search.svg";

import Switch from "./Switch";

export type PlayFilterProps = {
  categories: string[];
  onCategoryChange: (category: string) => void;
  onSearchChange: (searchTerm: string) => void;
  selectedCategory: string;
  searchTerm: string;
  categoryCounts?: Record<string, number>;
  isAiSearch: boolean;
  onAiSearchChange: (isAi: boolean) => void;
};

const PlayFilter: React.FC<PlayFilterProps> = ({
  onCategoryChange,
  onSearchChange,
  categories,
  searchTerm,
  selectedCategory,
  categoryCounts = {},
  isAiSearch,
  onAiSearchChange,
}) => {
  return (
    <div className={Styles.playFilter}>
      {/* Search Bar */}
      <div className={Styles.searchContainer}>
        <img src={SearchIcon} alt="Search" className={Styles.searchIcon} />
        <input
          type="text"
          placeholder="Search plays and variants..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className={Styles.searchInput}
        />
        <div style={{ marginLeft: "12px" }}>
          <Switch checked={isAiSearch} onChange={onAiSearchChange} />
        </div>
      </div>

      {/* Categories List */}
      <div className={Styles.categoriesList}>
        <div className={Styles.categoriesListHeader}>
          <span className={Styles.categoriesListTitle}>Categories</span>
        </div>
        {categories.map((category, index) => (
          <div
            key={`${category}-${index}`}
            className={`${Styles.categoryItem} ${category === selectedCategory ? Styles.categoryItemSelected : ""}`}
            onClick={() => onCategoryChange(category)}
          >
            <span className={Styles.categoryName}>{category}</span>
            {category !== "All" && categoryCounts[category] !== undefined && (
              <span className={Styles.categoryBadge}>{categoryCounts[category]}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PlayFilter;
