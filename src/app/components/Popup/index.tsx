import ReactPortal from "@components/ReactPortal";
import Styles from "./index.module.scss";

const Popup = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <ReactPortal>
        <div className={Styles.popupContainerOverlay} />
        <div className={Styles.popupContainerModal}>{children}</div>
      </ReactPortal>
    </>
  );
};

export default Popup;
