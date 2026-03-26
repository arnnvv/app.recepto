import Styles from "./index.module.scss";

type BlocklistSearchProps = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
};

const BlocklistSearch = ({ searchQuery, onSearchChange }: BlocklistSearchProps) => {
  return (
    <div className={Styles.blocklistSearch}>
      <input
        className={Styles.blocklistSearchInput}
        type="text"
        placeholder="Search by company or domain"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
      />
    </div>
  );
};

export default BlocklistSearch;
