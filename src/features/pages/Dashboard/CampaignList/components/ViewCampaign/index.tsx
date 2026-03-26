import { memo } from "react";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";
import { Link } from "react-router-dom";

const ViewCampaign = memo(({ campaignId }: { campaignId: string }) => (
  <Link to={`/dashboard/crm/campaign/${campaignId}`} className={Styles.viewCampaign}>
    <div className={Styles.viewCampaignToggle}>
      <Icon icon="cuida:sidebar-expand-outline" width={20} height={20} className={Styles.viewCampaignIcon} />
      <span className={Styles.viewCampaignText}>OPEN</span>
    </div>
  </Link>
));

export default ViewCampaign;
