import React, { useState } from "react";
import { Search, X } from "lucide-react";
import { useDispatch } from "react-redux";
import Styles from "./index.module.scss";
import { setSearchQuery } from "@store/slices/filter";

const LeadSearchBar = () => {
  const [query, setQuery] = useState("");
  const dispatch = useDispatch();

  const handleSearch = () => {
    dispatch(setSearchQuery(query));
  };

  const handleClearQuery = () => {
    setQuery("");
    dispatch(setSearchQuery(""));
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleChangeQuery = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    if (e.target.value === "") {
      handleClearQuery();
    }
  };

  return (
    <div className={Styles.leadSearchBar}>
      <button onClick={handleSearch} className={Styles.leadSearchBarIconButton}>
        <Search size={20} color="#667085" />
      </button>
      <input
        name="search"
        className={Styles.leadSearchBarInput}
        placeholder="Search your lead feed"
        value={query}
        onChange={handleChangeQuery}
        onKeyDown={handleKeyPress}
      />
      {query && (
        <button onClick={handleClearQuery} className={Styles.leadSearchBarClearButton}>
          <X size={16} color="#667085" strokeWidth={2} />
        </button>
      )}
    </div>
  );
};

export default LeadSearchBar;
