import React, { useState, useMemo } from "react";
import ContentShimmer from "@app/components/ContentShimmer";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import { useFetchUserQuery } from "@services/api/backend/auth";
import { getPlayColorScheme } from "@utils/color-scheme";
import "./index.scss";

interface PlayFilterProps {
  selectedPlays: string[];
  onPlaysChange: (playIds: string[]) => void;
  activeCompany?: { id?: string };
}

interface Play {
  id: string;
  title: string;
  super_category: string;
  isActive?: boolean;
  color?: string;
}

interface Plays {
  id: string;
  title: string;
  super_category: string;
}

const PlayFilter: React.FC<PlayFilterProps> = ({ selectedPlays, onPlaysChange, activeCompany }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const { data: user } = useFetchUserQuery();
  const companyId = activeCompany?.id || user?.company?.id;

  const { data: plays, isLoading } = useGetCompanyPlaysQuery({ companyId: companyId || "" }, { skip: !companyId });

  const availablePlays: (Play | Plays)[] = useMemo(() => {
    const playsData = plays ?? [];
    return playsData?.map((play) => ({
      ...play,
      color: getPlayColorScheme(play.id).primary,
    }));
  }, [plays]);

  const categories = useMemo(() => {
    const uniqueCategories = availablePlays?.map((play) => play.super_category) || [];
    const uniqueSet = [...new Set(uniqueCategories)];
    return ["All", ...uniqueSet];
  }, [availablePlays]);

  const filteredPlays = useMemo(() => {
    if (!availablePlays) return [];

    return availablePlays.filter((play) => {
      const matchesSearch = play.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === "All" || play.super_category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [availablePlays, searchTerm, selectedCategory]);

  const handlePlayToggle = (playId: string) => {
    const newSelectedPlays = selectedPlays.includes(playId)
      ? selectedPlays.filter((id) => id !== playId)
      : [...selectedPlays, playId];

    onPlaysChange(newSelectedPlays);
  };

  const handleSelectAll = () => {
    if (selectedPlays.length === filteredPlays.length) {
      // Deselect all
      onPlaysChange([]);
    } else {
      // Select all filtered plays
      onPlaysChange(filteredPlays.map((play) => play.id));
    }
  };

  if (isLoading) {
    return (
      <div className="play-filter">
        <div className="play-filter-loading">
          <ContentShimmer variant="filter" ariaLabel="Loading plays" />
        </div>
      </div>
    );
  }

  return (
    <div className="play-filter">
      <div className="play-filter-header">
        <h3 className="play-filter-title">Filter by Plays</h3>
        <div className="play-filter-summary">
          {selectedPlays.length > 0 && <span className="selected-count">{selectedPlays.length} selected</span>}
        </div>
      </div>

      <div className="play-filter-controls">
        {/* Search Bar */}
        <div className="search-container">
          <input
            type="text"
            placeholder="Search plays..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        {/* Category Filter */}
        <div className="category-filter">
          {categories.map((category) => (
            <button
              key={category}
              className={`category-btn ${category === selectedCategory ? "active" : ""}`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Select All Toggle */}
        {filteredPlays.length > 0 && (
          <div className="select-all-container">
            <button className="select-all-btn" onClick={handleSelectAll}>
              {selectedPlays.length === filteredPlays.length ? "Deselect All" : "Select All"}
            </button>
          </div>
        )}
      </div>

      {/* Play List */}
      <div className="play-list">
        {filteredPlays.length === 0 ? (
          <div className="no-plays">No plays found matching your criteria</div>
        ) : (
          filteredPlays.map((play) => (
            <div
              key={play.id}
              className={`play-item ${selectedPlays.includes(play.id) ? "selected" : ""}`}
              onClick={() => handlePlayToggle(play.id)}
            >
              <div className="play-checkbox">
                <input
                  type="checkbox"
                  checked={selectedPlays.includes(play.id)}
                  onChange={() => handlePlayToggle(play.id)}
                />
              </div>
              <div className="play-info">
                <div className="play-title">
                  <span
                    className="play-color-dot"
                    style={{ backgroundColor: "color" in play ? play.color : getPlayColorScheme(play.id).primary }}
                  ></span>
                  {play.title}
                </div>
                <div className="play-category">{play.super_category}</div>
              </div>
              <div className="play-status">
                <span className={`status-badge ${"isActive" in play && play.isActive ? "active" : "inactive"}`}>
                  {"isActive" in play && play.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PlayFilter;
