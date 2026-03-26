import { memo } from "react";
import Styles from "./index.module.scss";

interface OpenRatesProps {
  rate: number;
}

const OpenRates = memo(({ rate }: OpenRatesProps) => <div className={Styles.openRates}>{rate}%</div>);

export default OpenRates;
