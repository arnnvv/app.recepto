import { memo } from "react";
import Styles from "./index.module.scss";
import { getCountInThousands } from "@utils/data-utils/leads";

interface MailsProps {
  count: number;
}

const Mails = memo(({ count }: MailsProps) => <div className={Styles.mails}>{getCountInThousands(count)}</div>);

export default Mails;
