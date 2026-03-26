import ActivePlayWidget from "./components/ActivePlayWidget";
import Styles from "./index.module.scss";
import Filter from "@features/pages/Dashboard/HomePage/components/Filter";

const LeftSideBar = () => {
  return (
    <div className={Styles.leftSidebar}>
      <Filter />
      <ActivePlayWidget />
    </div>
  );
};

export default LeftSideBar;
