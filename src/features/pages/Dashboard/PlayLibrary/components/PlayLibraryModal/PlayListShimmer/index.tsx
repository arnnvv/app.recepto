import React from "react";
import Styles from "./index.module.scss";

const PlayListShimmer: React.FC = () => {
  const shimmerCards = [
    Styles["play-list-shimmer__card--lime"],
    Styles["play-list-shimmer__card--amber"],
    Styles["play-list-shimmer__card--orange"],
    Styles["play-list-shimmer__card--green"],
    Styles["play-list-shimmer__card--cyan"],
    Styles["play-list-shimmer__card--rose"],
  ];
  const rootClassName = Styles["play-list-shimmer"];

  return (
    <div className={rootClassName}>
      {shimmerCards.map((accentClassName, index) => {
        const cardClassName = [Styles["play-list-shimmer__card"], accentClassName].join(" ");

        return (
          <div key={index} className={cardClassName}>
            <div className={Styles["play-list-shimmer__ambient-glow"]}></div>
            <div className={Styles["play-list-shimmer__illustration"]}>
              <div className={Styles["play-list-shimmer__illustration-window"]}>
                <div className={Styles["play-list-shimmer__window-top-row"]}>
                  <div className={Styles["play-list-shimmer__window-icon"]}></div>
                  <div className={Styles["play-list-shimmer__window-menu"]}></div>
                </div>
                <div className={Styles["play-list-shimmer__window-pill"]}></div>
                <div className={Styles["play-list-shimmer__window-line-large"]}></div>
                <div className={Styles["play-list-shimmer__window-line-medium"]}></div>
                <div className={Styles["play-list-shimmer__metrics-row"]}>
                  <div className={Styles["play-list-shimmer__metric-pill"]}></div>
                  <div className={Styles["play-list-shimmer__metric-pill-wide"]}></div>
                </div>
              </div>
            </div>

            <div className={Styles["play-list-shimmer__content"]}>
              <div className={Styles["play-list-shimmer__title-row"]}>
                <div className={Styles["play-list-shimmer__title-icon"]}></div>
                <div className={Styles["play-list-shimmer__heading-group"]}>
                  <div className={Styles["play-list-shimmer__heading"]}></div>
                  <div className={Styles["play-list-shimmer__heading-accent"]}></div>
                </div>
              </div>

              <div className={Styles["play-list-shimmer__description"]}>
                <div className={Styles["play-list-shimmer__description-line-1"]}></div>
                <div className={Styles["play-list-shimmer__description-line-2"]}></div>
                <div className={Styles["play-list-shimmer__description-line-3"]}></div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PlayListShimmer;
