import PersonaManagement from "../components/PersonaManagement";
// import SignalsConfig from "../components/SignalsConfig";
import ActiveBuyingSignalsWidget from "../components/ActiveBuyingSignalsWidget";
import ProblemAndNeedSignalsWidget from "../components/ProblemAndNeedSignalsWidget";
import VendorDissatisfactionSignalsWidget from "../components/VendorDissatisfactionSignalsWidget";
import IndustryDomainKeywordsWidget from "../components/IndustryDomainKeywordsWidget";
import styles from "./index.module.scss";

const ConfigurePage = () => {
  return (
    <div className={styles.configurePage}>
      <div className={styles.configurePageTopColumn}>
        <div className={styles.configurePageWidgets}>
          <ProblemAndNeedSignalsWidget />
          <ActiveBuyingSignalsWidget />

          <VendorDissatisfactionSignalsWidget />
          <IndustryDomainKeywordsWidget />
        </div>
        <PersonaManagement />
      </div>
      {/* <SignalsConfig /> */}
    </div>
  );
};

export default ConfigurePage;
