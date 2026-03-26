import React from "react";
import "./index.scss";

const PricingCardSkeleton: React.FC = () => {
  return (
    <div className="pricingCardSkeleton">
      <div className="pricingCardSkeletonHeader">
        <div className="pricingCardSkeletonName shimmer"></div>
        <div className="pricingCardSkeletonPrice">
          <div className="pricingCardSkeletonPriceAmount shimmer"></div>
          <div className="pricingCardSkeletonPricePeriod shimmer"></div>
        </div>
        <div className="pricingCardSkeletonDescription shimmer"></div>
        <div className="pricingCardSkeletonDescription shimmer"></div>
      </div>

      <div className="pricingCardSkeletonFeatures">
        <div className="pricingCardSkeletonFeatureItem shimmer"></div>
        <div className="pricingCardSkeletonFeatureItem shimmer"></div>
        <div className="pricingCardSkeletonFeatureItem shimmer"></div>
        <div className="pricingCardSkeletonFeatureItem shimmer"></div>
        <div className="pricingCardSkeletonFeatureItem shimmer"></div>
        <div className="pricingCardSkeletonFeatureItem shimmer"></div>
      </div>

      <div className="pricingCardSkeletonAction">
        <div className="pricingCardSkeletonButton shimmer"></div>
      </div>
    </div>
  );
};

export default PricingCardSkeleton;
