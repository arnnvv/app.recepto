import React from "react";
import Styles from "./index.module.scss";
import UserAddIcon from "@assets/icons/lead/card/person-add.svg";
import LeverageNetworkIcon from "@assets/images/leverage-network.svg";

type LeverageNetworkProps = {
  setClickedOnLeverageNetwork: (clickedOnLeverageNetwork: boolean) => void;
};

const LeverageNetwork: React.FC<LeverageNetworkProps> = ({ setClickedOnLeverageNetwork }) => {
  return (
    <div className={Styles.leverageNetworkContainer}>
      <div className={Styles.leverageNetworkContainerHeader}>
        <img className={Styles.leverageNetworkContainerHeaderIcon} src={LeverageNetworkIcon} alt="Leverage Network" />
      </div>
      <div className={Styles.leverageNetworkContainerBody}>
        <div className={Styles.leverageNetworkContainerBodySource}>
          <div className={Styles.leverageNetworkContainerBodySourceItem}>Track your network</div>
          <img className={Styles.leverageNetworkContainerBodySourceIcon} src={UserAddIcon} alt="useradd" />
        </div>
        <div className={Styles.leverageNetworkContainerBodyDescription}>
          Generate high-intent leads from your organization's networks
        </div>
        <div className={Styles.leverageNetworkContainerBodyAddSource} onClick={() => setClickedOnLeverageNetwork(true)}>
          Add Source
        </div>
      </div>
    </div>
  );
};

export default LeverageNetwork;
