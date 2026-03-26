import React from "react";
import Styles from "./index.module.scss";
import UpArrow from "./icons/UpArrow";
import DownArrow from "./icons/DownArrow";

type MetricCardProps = {
  children: React.ReactNode;
};

type MetricCardHeaderProps = {
  title: string;
  metric: string | React.ReactNode;
  icon: string;
};

// Union type for unified footer - can be button, metric, or empty
type MetricCardFooterProps =
  | {
      // Button footer variant
      buttonText: string;
      onClick?: () => void;
      delta?: never;
      weeklyChange?: never;
    }
  | {
      // Metric footer variant
      delta: number;
      weeklyChange: string;
      buttonText?: never;
      onClick?: never;
    }
  | {
      // Empty footer variant (self-closing)
      buttonText?: never;
      onClick?: never;
      delta?: never;
      weeklyChange?: never;
      children: React.ReactNode;
    };

type MetricCardComponent = React.FC<MetricCardProps> & {
  Header: React.FC<MetricCardHeaderProps>;
  Footer: React.FC<MetricCardFooterProps>;
};

const MetricCardHeader = (props: MetricCardHeaderProps) => {
  const { title, metric, icon } = props;
  return (
    <div className={`${Styles.metricCardHeader}`}>
      <div className={`${Styles.metricCardHeaderMetric}`}>
        <h1 className={Styles.metricCardHeaderMetricNumbers}>{metric}</h1>
        <p className={`${Styles.metricCardHeaderMetricHeading}`}>{title}</p>
      </div>
      <img className={`${Styles.metricCardHeaderIcon}`} src={icon} alt="metric-icon" />
    </div>
  );
};

const MetricCardFooter = (props: MetricCardFooterProps) => {
  // Button footer variant
  if (props.buttonText) {
    return (
      <div className={`${Styles.metricCardFooter}`}>
        <button className={`${Styles.metricCardFooterButton}`} onClick={props.onClick}>
          {props.buttonText}
        </button>
      </div>
    );
  }

  // Metric footer variant
  if (props.delta !== undefined && props.weeklyChange) {
    const isPositive = props.delta > 0;

    return (
      <div className={`${Styles.metricCardFooter}`}>
        <div className={`${Styles.metricCardFooterMetric}`}>
          <div className={`${Styles.metricCardFooterMetricDelta}`}>
            {isPositive ? <UpArrow /> : <DownArrow />}
            <span className={`${Styles.metricCardFooterMetricDeltaNumber}`}>{Math.abs(props.delta)}</span>
          </div>
          <span className={`${Styles.metricCardFooterMetricChange}`}>{props.weeklyChange}</span>
        </div>
      </div>
    );
  }

  return null;
};

const MetricCard: MetricCardComponent = (props: MetricCardProps) => {
  const { children } = props;
  return <div className={`${Styles.metricCard}`}>{children}</div>;
};

MetricCard.Header = MetricCardHeader;
MetricCard.Footer = MetricCardFooter;

export default MetricCard;
