import Styles from "./index.module.scss";

type TabType = "All" | "Connected" | "Available";

interface IntegrationTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  connectedCount: number;
  availableCount: number;
  allCount: number;
}

const IntegrationTabs = ({
  activeTab,
  onTabChange,
  connectedCount,
  availableCount,
  allCount,
}: IntegrationTabsProps) => {
  return (
    <div className={Styles.integrationTabs}>
      <button
        className={`${Styles.tab} ${activeTab === "All" ? Styles.tabActive : ""}`}
        onClick={() => onTabChange("All")}
      >
        <span className={Styles.tabLabel}>All</span>
        <span className={Styles.tabCount}>({allCount})</span>
      </button>
      <button
        className={`${Styles.tab} ${activeTab === "Connected" ? Styles.tabActive : ""}`}
        onClick={() => onTabChange("Connected")}
      >
        <span className={Styles.tabLabel}>Connected</span>
        <span className={Styles.tabCount}>({connectedCount})</span>
      </button>
      <button
        className={`${Styles.tab} ${activeTab === "Available" ? Styles.tabActive : ""}`}
        onClick={() => onTabChange("Available")}
      >
        <span className={Styles.tabLabel}>Available</span>
        <span className={Styles.tabCount}>({availableCount})</span>
      </button>
    </div>
  );
};

export default IntegrationTabs;
