import { LoaderIcon } from "../LoadingIcon";
import Styles from "./index.module.scss";
import IndustryGray from "@/app/assets/icons/new/industry-muted.svg";

export default function LoadingCompanyDetails() {
  return (
    <div className={Styles.loadingCompanyCard}>
      <div className={Styles.loadingCompanyCardLeft}>
        <div className={Styles.loadingCompanyCardHeader}>
          <div className={Styles.loadingCompanyCardHeaderTitle}>
            <img src={IndustryGray} alt="ind" />
            <div className={Styles.loadingCompanyCardHeaderTitleName}>
              <div className={[Styles.skeletonBase, Styles.name].join(" ")} />
              <div className={[Styles.skeletonBase, Styles.role].join(" ")} />
            </div>
          </div>

          <div className={Styles.loadingCompanyCardLinks}>
            <LoaderIcon />
            <LoaderIcon />
          </div>
        </div>

        <div className={[Styles.skeletonBase, Styles.description].join(" ")} />
      </div>

      <div className={Styles.loadingCompanyCardMetadata}>
        <div className={[Styles.skeletonBase, Styles.item1].join(" ")} />
        <div className={[Styles.skeletonBase, Styles.item2].join(" ")} />
      </div>
    </div>
  );
}
