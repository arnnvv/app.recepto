import React from "react";
import styles from "./index.module.scss";
import ReactCountryFlag from "react-country-flag";

interface SearchDropdownMenuProps {
  content: { name?: string; code?: string }[];
  searchTerm: string;
  setSearchTerm: (searchTerm: string) => void;
  className?: string;
  isSearchOpen: boolean;
  setIsSearchOpen: (isSearchOpen: boolean) => void;
  setIsSelected: (isSelected: boolean) => void;
}

const SearchDropdownMenu: React.FC<SearchDropdownMenuProps> = ({
  content,
  searchTerm,
  isSearchOpen,
  setIsSearchOpen,
  setSearchTerm,
  setIsSelected,
  className,
}) => {
  const handleCountryClick = (name: string) => {
    setSearchTerm(name);
    setIsSearchOpen(false);
    setIsSelected(true);
  };

  const filteredContent = content.filter((item) => item?.name?.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <>
      {isSearchOpen && (
        <div className={[styles.searchDropdownMenu, className].join(" ")}>
          <div className={styles.searchDropdownMenuList}>
            {filteredContent.map((item, index) => (
              <div
                className={styles.searchDropdownMenuItem}
                key={index}
                onClick={() => handleCountryClick(item?.name ?? "")}
              >
                {item?.code && (
                  <ReactCountryFlag className={styles.searchDropdownMenuItemIcon} countryCode={item?.code} svg />
                )}
                <span>{item.name}</span>
              </div>
            ))}
            {filteredContent.length === 0 && <span>No results found</span>}
          </div>
        </div>
      )}
    </>
  );
};

export default SearchDropdownMenu;
