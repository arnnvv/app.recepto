import { memo } from "react";
import Styles from "./index.module.scss";
import { getCountInThousands } from "@utils/data-utils/leads";

interface LinkedInProps {
  count: number;
  newCount: number;
}

const LinkedIn = memo(({ count, newCount }: LinkedInProps) => (
  <div className={Styles.linkedin}>
    <span className={Styles.linkedinCount}>{getCountInThousands(count)}</span>
    {newCount !== 0 && <span className={Styles.linkedinNew}>• {getCountInThousands(newCount)} New</span>}
  </div>
));

export default LinkedIn;
