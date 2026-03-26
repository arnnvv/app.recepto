import Styles from "./index.module.scss";

export type PlayConfigTabBarProps = {
  activeTab: "playStrategy" | "configure";
  onPlayStrategyClick: () => void;
  onConfigureClick: () => void;
};

const PlayConfigTabBar: React.FC<PlayConfigTabBarProps> = ({ activeTab, onPlayStrategyClick, onConfigureClick }) => {
  const playStrategyTabClassName = [
    Styles.playConfigTabBarTab,
    activeTab === "playStrategy" ? Styles.playConfigTabBarTabActive : "",
  ]
    .filter(Boolean)
    .join(" ");

  const configureTabClassName = [
    Styles.playConfigTabBarTab,
    activeTab === "configure" ? Styles.playConfigTabBarTabActive : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={Styles.playConfigTabBar}>
      <button type="button" className={playStrategyTabClassName} onClick={onPlayStrategyClick}>
        Play Strategy
      </button>
      <button type="button" className={configureTabClassName} onClick={onConfigureClick}>
        Configure
      </button>
    </div>
  );
};

export default PlayConfigTabBar;
