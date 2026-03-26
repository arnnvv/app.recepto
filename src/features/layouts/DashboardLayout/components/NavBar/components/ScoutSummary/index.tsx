import Styles from "./index.module.scss";
import ArrowIcon from "@assets/icons/new/circle-arrow-solid.svg";
import BirdIcon from "@assets/animations/sleepy-bird.gif";
import { useAppDispatch, useAppSelector } from "@store";
import { setSmartBuilderIsOpen } from "@store/slices/smartbuilder-campaigns";
import { track } from "@services/analytics/mixpanel";
import { CampaignEvents } from "@utils/constants/mixpanel-events";
import { selectActiveCompany } from "@store/slices/superadmin";

const Summary = () => {
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);

  const handleClick = () => {
    track(CampaignEvents.SmartBuilderSummaryOpened, {
      companyId: activeCompany?.id,
    });
    dispatch(setSmartBuilderIsOpen(true));
  };

  return (
    <div className={Styles.summary} onClick={handleClick}>
      <img className={Styles.summaryBird} src={BirdIcon} alt="bird" />
      <span className={Styles.summaryText}>Scout is Active!</span>
      <img src={ArrowIcon} alt="arrow" />
    </div>
  );
};

export default Summary;
