import { useState } from "react";
import CreditRefundIcon from "@assets/icons/new/credit-refund.svg";
import CreditRefundedEIcon from "@assets/icons/new/banner-refunded.gif";
import { TriangleAlert, X } from "lucide-react";
import Styles from "./index.module.scss";

type CrmBannerProps = {
  text: string;
  type?: "enriching" | "refunded" | "export-warning";
};

const CrmBanner: React.FC<CrmBannerProps> = ({ text, type = "enriching" }) => {
  const [closed, setClosed] = useState<boolean>(false);
  const isRefunded = type === "refunded";
  return (
    !closed && (
      <div className={`${Styles.warningBanner} ${isRefunded ? Styles.warningBannerRefunded : ""}`}>
        {type === "export-warning" ? (
          <TriangleAlert />
        ) : (
          <img className={Styles.warningBannerIcon} src={isRefunded ? CreditRefundedEIcon : CreditRefundIcon} alt="" />
        )}
        <p className={Styles.warningBannerText}>{text}</p>
        <button className={Styles.warningBannerClose} onClick={() => setClosed(true)}>
          <X
            className={Styles.warningBannerCloseIcon}
            color={isRefunded ? "#05b37c" : "#A16207"}
            strokeWidth={2}
            size={18}
          />
        </button>
      </div>
    )
  );
};

export default CrmBanner;
