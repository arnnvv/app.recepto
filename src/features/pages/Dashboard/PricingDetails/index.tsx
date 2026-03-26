import React, { useState } from "react";
import PricingCard from "./components/PricingCard";
import PricingCardSkeleton from "./components/PricingCardSkeleton";
import PlanExpirationBanner from "./components/PlanExpirationBanner";
import CreditsInfo from "../../../../app/components/CreditsInfo";
import NavigationBreadcrumb from "@components/Breadcrumb";
// import FAQ from "./components/FAQ";
import { ArrowRight } from "lucide-react";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchActivePlanQuery, useFetchPlanOptionsQuery, type PlanFeature } from "@app/services/api/backend/plan";
import "./index.scss";
import { useNavigate } from "react-router-dom";
import CreditsAddonCard from "./components/CreditsAddonCard";
import PricingDetailsFooter from "./components/PricingDetailsFooter";
import { useGetPricingDetailsQuery, type PricingDetail } from "@services/api/backend/pricing-detail";

// Helper functions for formatting
const formatCurrency = (value: number): string => {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return formatter.format(value);
};

const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("en-US").format(value);
};

const multiply = (a: number, b: number): number => a * b;
const add = (a: number, b: number): number => a + b;
const subtract = (a: number, b: number): number => a - b;

const PricingDetails: React.FC = () => {
  //  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [viewMode] = useState<"grid" | "table">("grid");
  const company = useAppSelector(selectActiveCompany);
  const navigate = useNavigate();

  // Fetch active plan data
  const { data: planData } = useFetchActivePlanQuery({
    companyId: company?.id,
  });

  // Fetch all plan options
  const {
    data: planOptions,
    isLoading: isPlanOptionsLoading,
    isError: isPlanOptionsError,
    refetch: refetchPlanOptions,
  } = useFetchPlanOptionsQuery();

  const {
    data: pricingDetails,
    isLoading: isPricingDetailsLoading,
    isError: isPricingDetailsError,
    refetch: refetchPricingDetails,
  } = useGetPricingDetailsQuery();

  // Combined loading and error states
  const isLoadingPricing = isPlanOptionsLoading || isPricingDetailsLoading;
  const hasError = isPlanOptionsError || isPricingDetailsError;

  // Handle retry for all failed queries
  const handleRetryAll = () => {
    if (isPlanOptionsError) refetchPlanOptions();
    if (isPricingDetailsError) refetchPricingDetails();
  };

  // Helper function to replace dynamic variables in plan detail points
  const replaceDynamicVariables = (text: string, features: PlanFeature[]): string => {
    try {
      let processedText = text;

      // Convert old syntax: ${{features[X].property}} -> {{features.X.property}}
      processedText = processedText.replace(/\$?\{\{features\[(\d+)\]/g, "{{features.$1");

      // Convert bracket notation to dot notation: features[0] -> features.0
      processedText = processedText.replace(/features\[(\d+)\]/g, "features.$1");

      // Auto-wrap addon_price with formatCurrency if not already wrapped
      processedText = processedText.replace(/\{\{(features\.\d+\.addon_price)\}\}/g, (match, group) => {
        if (!processedText.includes(`formatCurrency ${group}`)) {
          return `{{formatCurrency ${group}}}`;
        }
        return match;
      });

      // Auto-wrap limit with formatNumber if not already wrapped
      processedText = processedText.replace(/\{\{(features\.\d+\.limit)\}\}/g, (match, group) => {
        // Don't wrap if already inside a helper function
        const beforeMatch = processedText.substring(0, processedText.indexOf(match));
        const hasHelper = /(?:formatNumber|formatCurrency|multiply|add|subtract)\s+[^}]*$/.test(beforeMatch);

        if (!hasHelper) {
          return `{{formatNumber ${group}}}`;
        }
        return match;
      });

      // Replace all {{...}} expressions
      processedText = processedText.replace(/\{\{([^}]+)\}\}/g, (match, expression) => {
        try {
          // Trim the expression
          const expr = expression.trim();

          // Check if it's a helper function call
          const helperMatch = expr.match(/^(\w+)\s+(.+)$/);

          if (helperMatch) {
            const [, helperName, args] = helperMatch;
            const argValues = args.split(/\s+/).map((arg: string) => {
              // Check if argument is a feature path
              if (arg.startsWith("features.")) {
                const path = arg.split(".");
                const featureIndex = parseInt(path[1]);
                const property = path[2];

                if (features[featureIndex] && property in features[featureIndex]) {
                  return features[featureIndex][property as keyof PlanFeature];
                }
                return undefined;
              }

              // Try to parse as number
              const num = parseFloat(arg);
              if (!isNaN(num)) {
                return num;
              }

              return arg;
            });

            // Apply helper function
            switch (helperName) {
              case "formatCurrency":
                return typeof argValues[0] === "number" ? formatCurrency(argValues[0]) : String(argValues[0] || "");
              case "formatNumber":
                return typeof argValues[0] === "number" ? formatNumber(argValues[0]) : String(argValues[0] || "");
              case "multiply":
                return typeof argValues[0] === "number" && typeof argValues[1] === "number"
                  ? String(multiply(argValues[0], argValues[1]))
                  : "";
              case "add":
                return typeof argValues[0] === "number" && typeof argValues[1] === "number"
                  ? String(add(argValues[0], argValues[1]))
                  : "";
              case "subtract":
                return typeof argValues[0] === "number" && typeof argValues[1] === "number"
                  ? String(subtract(argValues[0], argValues[1]))
                  : "";
              default:
                return match;
            }
          }

          // Simple variable replacement (features.X.property)
          if (expr.startsWith("features.")) {
            const path = expr.split(".");
            const featureIndex = parseInt(path[1]);
            const property = path[2];

            if (features[featureIndex] && property in features[featureIndex]) {
              const value = features[featureIndex][property as keyof PlanFeature];
              return String(value !== undefined ? value : "");
            }
          }

          return match;
        } catch (_error) {
          return match;
        }
      });

      return processedText;
    } catch (error) {
      console.error("Error in replaceDynamicVariables:", error);
      return text; // Return original text if there's an error
    }
  };

  // Calculate days until plan expiration
  const calculateDaysUntilExpiration = () => {
    if (!planData?.end_date) return null;

    const expiryDate = new Date(planData.end_date);
    const today = new Date();
    const timeDiff = expiryDate.getTime() - today.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

    return daysDiff > 0 ? daysDiff : 0;
  };

  const daysUntilExpiration = calculateDaysUntilExpiration();

  // For demo purposes - you can remove this and use only the real logic above
  const mockDaysUntilExpiration = 7; // Change this to test different scenarios
  const useMockData = !planData?.end_date; // Use mock if no real expiry date

  const effectiveDaysUntilExpiration = useMockData ? mockDaysUntilExpiration : daysUntilExpiration;
  const effectivePlanName = planData?.type ?? "Pilot Trial";

  const shouldShowBanner = effectiveDaysUntilExpiration !== null && effectiveDaysUntilExpiration <= 30;

  // Helper function to format price based on API data
  const getUpdatedPricingPlans = () => {
    if (!pricingDetails || pricingDetails.length === 0 || !planOptions || planOptions.length === 0) {
      return [];
    }

    // Define the desired order
    const planOrder = ["starter", "growth", "professional", "enterprise"];

    // Map plan details with plan options data, but only include plans that exist in BOTH APIs
    const mappedPlans = pricingDetails
      .map((planDetail: PricingDetail) => {
        const planName = planDetail.plan;
        const planType = planName.toLowerCase();

        // Find corresponding plan option for pricing
        const planOption = planOptions?.find((option) => option.plan.toLowerCase() === planType);

        // Skip this plan if it doesn't exist in planOptions
        if (!planOption) {
          return null;
        }

        // Extract features from plan option
        const planFeatures = planOption.features || [];
        const creditsFeature = planFeatures.find((f: { type: string }) => f.type === "credits");
        const usersFeature = planFeatures.find((f: { type: string }) => f.type === "users");
        const icpFeature = planFeatures.find((f: { type: string }) => f.type === "icp_watchlist");

        // Format price
        let formattedPrice = planDetail.price;
        let basePriceUSD = 0;
        let period = planDetail.billingCycle;

        if (planOption.cost) {
          const usdCost = planOption.cost.USD;
          const formatter = new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
          });
          formattedPrice = formatter.format(usdCost.total);
          basePriceUSD = usdCost.total;
          period = planOption.billing_cycle;
        }

        // Convert sections to features object
        const features: Record<string, string[]> = {};
        if (planDetail.section) {
          planDetail.section.forEach((section) => {
            const sectionTitle = section.title;
            const sectionPoints = section.points.map((pointObj) => {
              // Replace dynamic variables in point text
              return replaceDynamicVariables(pointObj.point, planFeatures);
            });
            features[sectionTitle] = sectionPoints;
          });
        }

        // Determine badge
        let badge = null;
        if (planName === "Professional") {
          badge = "MOST POPULAR";
        } else if (planName === "Enterprise") {
          badge = "FOR AMBITIOUS B2B SALES ORGANIZATIONS";
        }

        // Extract limits and addon pricing
        const contactLimit = creditsFeature?.limit || 0;
        const seats = usersFeature?.limit || 0;
        const creditAddonPrice = creditsFeature?.addon_price || 0;
        const icpLimit = icpFeature?.limit || 0;

        return {
          name: planName,
          planType: planType,
          price: formattedPrice,
          basePriceUSD: basePriceUSD,
          period: period,
          description: planDetail.description,
          badge: badge,
          features: features,
          contactLimit: contactLimit,
          seats: seats,
          integrations:
            planType === "enterprise"
              ? ["Custom integrations", "Internal sequencing tools"]
              : planType === "professional"
                ? ["Custom workflow automation"]
                : planType === "growth"
                  ? ["Custom integrations"]
                  : [],
          support:
            planType === "enterprise"
              ? "Success Team"
              : planType === "professional"
                ? "Dedicated Manager"
                : planType === "growth"
                  ? "Priority"
                  : "Standard",
          cost: planOption.cost,
          creditAddonPrice: creditAddonPrice,
          icpWatchlistLimit: icpLimit,
          buttonText: planDetail.buttonText,
        };
      })
      .filter((plan) => plan !== null); // Remove plans that don't have a match in planOptions

    // Sort plans according to the defined order
    return mappedPlans.sort((a, b) => {
      const indexA = planOrder.indexOf(a.planType);
      const indexB = planOrder.indexOf(b.planType);

      // If plan not in order list, put it at the end
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;

      return indexA - indexB;
    });
  };

  const pricingPlans = getUpdatedPricingPlans();

  interface FeatureCategory {
    category: string;
    features: Feature[];
  }
  interface Feature {
    name: string;
    starter: string | boolean | number;
    growth: string | boolean | number;
    professional: string | boolean | number;
    enterprise: string | boolean | number;
    type: "boolean" | "price" | "number" | "currency" | "tier" | "custom" | "text" | "mixed";
  }

  // Helper function to render comparison table skeleton
  const PricingComparisonTableSkeleton: React.FC = () => {
    return (
      <div className="pricing-details">
        <div className="pricing-details__table-container">
          <div className="pricing-details__table-skeleton">
            <div className="pricing-details__table-skeleton-header">
              <div className="shimmer"></div>
              <div className="shimmer"></div>
              <div className="shimmer"></div>
              <div className="shimmer"></div>
              <div className="shimmer"></div>
            </div>
            <div className="pricing-details__table-skeleton-body">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="pricing-details__table-skeleton-row">
                  <div className="shimmer"></div>
                  <div className="shimmer"></div>
                  <div className="shimmer"></div>
                  <div className="shimmer"></div>
                  <div className="shimmer"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Helper function to render comparison table
  const PricingComparisonTable: React.FC = () => {
    const [hoveredPlan, setHoveredPlan] = useState<string | null>(null);

    // Get plan data - only for plans that exist in both APIs
    const availablePlans = pricingPlans.map((p) => p.planType);
    const starterPlan = pricingPlans.find((p) => p.planType === "starter");
    const growthPlan = pricingPlans.find((p) => p.planType === "growth");
    const professionalPlan = pricingPlans.find((p) => p.planType === "professional");
    const enterprisePlan = pricingPlans.find((p) => p.planType === "enterprise");

    // If no plans available, return empty state
    if (pricingPlans.length === 0) {
      return (
        <div className="pricing-details-error">
          <div className="pricing-details-error-content">
            <p className="pricing-details-error-message">No pricing plans available at this time.</p>
          </div>
        </div>
      );
    }

    // Define feature categories with proper cumulative progression
    const featureCategories: FeatureCategory[] = [
      {
        category: "Credits & Access",
        features: [
          {
            name: "Credits Limit",
            starter: starterPlan?.contactLimit?.toString() || "100",
            growth: growthPlan?.contactLimit?.toString() || "300",
            professional: professionalPlan?.contactLimit?.toString() || "1,500",
            enterprise: "Unlimited",
            type: "mixed",
          },
          {
            name: "Additional Credit Cost",
            starter: starterPlan?.creditAddonPrice ? `$${starterPlan.creditAddonPrice}` : "$1.40",
            growth: growthPlan?.creditAddonPrice ? `$${growthPlan.creditAddonPrice}` : "$1.20",
            professional: professionalPlan?.creditAddonPrice ? `$${professionalPlan.creditAddonPrice}` : "$1.00",
            enterprise: "Custom",
            type: "mixed",
          },
          {
            name: "Credit Rollover",
            starter: "Up to 2X monthly",
            growth: "Up to 2X monthly",
            professional: "Up to 2X monthly",
            enterprise: "Custom",
            type: "text",
          },
          {
            name: "User Accounts",
            starter: starterPlan?.seats?.toString() || "1",
            growth: growthPlan?.seats?.toString() || "5",
            professional: professionalPlan?.seats?.toString() || "25",
            enterprise: "Unlimited",
            type: "mixed",
          },
          {
            name: "ICP Watchlist",
            starter: starterPlan?.icpWatchlistLimit ? starterPlan.icpWatchlistLimit.toString() : false,
            growth: growthPlan?.icpWatchlistLimit ? `${growthPlan.icpWatchlistLimit} accounts` : "100 accounts",
            professional: professionalPlan?.icpWatchlistLimit
              ? `${professionalPlan.icpWatchlistLimit} accounts`
              : "500 accounts",
            enterprise: "Unlimited",
            type: "mixed",
          },
        ],
      },
      {
        category: "Tracking & Outreach",
        features: [
          {
            name: "ICP Account Tracking",
            starter: "Basic tracking",
            growth: "Up to 100 accounts",
            professional: "Up to 500 accounts",
            enterprise: "Multiple ICPs",
            type: "tier",
          },
          {
            name: "Professional Network Tracking",
            starter: true,
            growth: true,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "Auto-enriched Contact Details",
            starter: true,
            growth: true,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "Automated Email Outreach",
            starter: false,
            growth: "300/month",
            professional: "1,500/month",
            enterprise: "Unlimited",
            type: "mixed",
          },
          {
            name: "Multi-channel Outreach",
            starter: false,
            growth: false,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "Social Account Monitoring",
            starter: false,
            growth: "5 accounts",
            professional: "25 accounts",
            enterprise: "Custom",
            type: "mixed",
          },
          {
            name: "Automated Campaigns",
            starter: false,
            growth: false,
            professional: "15 campaigns",
            enterprise: "Unlimited",
            type: "mixed",
          },
          {
            name: "Custom Variables in Sequences",
            starter: false,
            growth: false,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "Manual Outreach with Icebreakers",
            starter: true,
            growth: true,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "CSV Export",
            starter: true,
            growth: true,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
        ],
      },
      {
        category: "Intelligence & Analytics",
        features: [
          {
            name: "Intent Signal Tracking",
            starter: "Basic",
            growth: "Advanced",
            professional: "Premium + Niche sources",
            enterprise: "All 60+ signal types",
            type: "tier",
          },
          {
            name: "Notifications",
            starter: "Email",
            growth: "Real-time",
            professional: "Real-time",
            enterprise: "Real-time",
            type: "tier",
          },
          {
            name: "Analytics Dashboard",
            starter: false,
            growth: false,
            professional: "Advanced",
            enterprise: "Custom",
            type: "mixed",
          },
          {
            name: "Outreach Priority",
            starter: "Standard",
            growth: "Standard",
            professional: "Priority over Growth",
            enterprise: "Top priority",
            type: "tier",
          },
        ],
      },
      {
        category: "Integrations & Tools",
        features: [
          {
            name: "Custom Integrations",
            starter: false,
            growth: true,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "Workflow Automation",
            starter: false,
            growth: false,
            professional: true,
            enterprise: true,
            type: "boolean",
          },
          {
            name: "Premium Tool Accounts",
            starter: false,
            growth: false,
            professional: "Free email & LinkedIn tools",
            enterprise: "All integrations",
            type: "mixed",
          },
          {
            name: "Internal Sequencing Tools",
            starter: false,
            growth: false,
            professional: false,
            enterprise: true,
            type: "boolean",
          },
        ],
      },
      {
        category: "Support & Success",
        features: [
          {
            name: "Support Level",
            starter: "Standard",
            growth: "Priority",
            professional: "Dedicated Manager",
            enterprise: "Success Team",
            type: "tier",
          },
          {
            name: "Optimization Calls",
            starter: false,
            growth: false,
            professional: "Monthly",
            enterprise: "Bi-weekly",
            type: "mixed",
          },
          {
            name: "ROI Commitments",
            starter: false,
            growth: false,
            professional: false,
            enterprise: "Up to 3X ROI",
            type: "mixed",
          },
        ],
      },
    ];

    const renderCellValue = (value: string | boolean | number, type: string, planType: string) => {
      if (typeof value === "boolean") {
        return (
          <span
            className={`pricing-details__table-value ${value ? "pricing-details__table-value--included" : "pricing-details__table-value--excluded"}`}
          >
            {value ? "" : ""}
          </span>
        );
      }

      // Determine value class based on type and plan
      const getValueClass = () => {
        switch (type) {
          case "price":
            return "pricing-details__table-value pricing-details__table-value--price";
          case "number":
            return "pricing-details__table-value pricing-details__table-value--number";
          case "currency":
            return "pricing-details__table-value pricing-details__table-value--currency";
          case "tier":
            return `pricing-details__table-value pricing-details__table-value--tier ${planType}`;
          case "custom":
            return "pricing-details__table-value pricing-details__table-value--custom";
          case "mixed":
            if (typeof value === "boolean") {
              return `pricing-details__table-value ${value ? "pricing-details__table-value--included" : "pricing-details__table-value--excluded"}`;
            } else if (value === "Unlimited" || value.toString().includes("X ROI")) {
              return "pricing-details__table-value pricing-details__table-value--custom";
            } else {
              return "pricing-details__table-value pricing-details__table-value--number";
            }
          default:
            return "pricing-details__table-value pricing-details__table-value--text";
        }
      };

      return <span className={getValueClass()}>{value}</span>;
    };

    const handlePlanHover = (planType: string | null) => {
      setHoveredPlan(planType);
    };

    const renderComparisonTable = () => {
      return (
        <div className="pricing-details">
          <div className="pricing-details__table-container">
            <table className="pricing-details__table">
              <thead className="pricing-details__table-header">
                <tr>
                  <th className="pricing-details__table-feature-header">Features</th>
                  {starterPlan && (
                    <th
                      className="pricing-details__table-plan-header"
                      onMouseEnter={() => handlePlanHover("starter")}
                      onMouseLeave={() => handlePlanHover(null)}
                    >
                      <div className="pricing-details__table-plan-info">
                        <div className="pricing-details__table-plan-name">Starter</div>
                        <div className="pricing-details__table-plan-price">
                          {starterPlan.price}/{starterPlan.period}
                        </div>
                      </div>
                    </th>
                  )}
                  {growthPlan && (
                    <th
                      className="pricing-details__table-plan-header pricing-details__table-plan-header--popular"
                      onMouseEnter={() => handlePlanHover("growth")}
                      onMouseLeave={() => handlePlanHover(null)}
                    >
                      <div className="pricing-details__table-plan-info">
                        <div className="pricing-details__table-plan-name">Growth</div>
                        <div className="pricing-details__table-plan-price">
                          {growthPlan.price}/{growthPlan.period}
                        </div>
                      </div>
                    </th>
                  )}
                  {professionalPlan && (
                    <th
                      className="pricing-details__table-plan-header"
                      onMouseEnter={() => handlePlanHover("professional")}
                      onMouseLeave={() => handlePlanHover(null)}
                    >
                      <div className="pricing-details__table-plan-info">
                        <div className="pricing-details__table-plan-name">Professional</div>
                        <div className="pricing-details__table-plan-price">
                          {professionalPlan.price}/{professionalPlan.period}
                        </div>
                      </div>
                    </th>
                  )}
                  {enterprisePlan && (
                    <th
                      className="pricing-details__table-plan-header pricing-details__table-plan-header--enterprise"
                      onMouseEnter={() => handlePlanHover("enterprise")}
                      onMouseLeave={() => handlePlanHover(null)}
                    >
                      <div className="pricing-details__table-plan-info">
                        <div className="pricing-details__table-plan-name">Enterprise</div>
                        <div className="pricing-details__table-plan-price">{enterprisePlan.price}</div>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {featureCategories.map((category, categoryIndex) => (
                  <React.Fragment key={categoryIndex}>
                    {/* Category header row */}
                    <tr className="pricing-details__table-row pricing-details__table-row--category">
                      <td className="pricing-details__table-feature" colSpan={1 + availablePlans.length}>
                        {category.category}
                      </td>
                    </tr>
                    {/* Feature rows */}
                    {category.features.map((feature, featureIndex) => (
                      <tr key={featureIndex} className="pricing-details__table-row">
                        <td className="pricing-details__table-feature">
                          <span className="pricing-details__table-feature-name">{feature.name}</span>
                        </td>
                        {starterPlan && (
                          <td
                            className={`pricing-details__table-cell ${hoveredPlan === "starter" ? "highlighted" : ""}`}
                          >
                            {renderCellValue(feature.starter, feature.type, "starter")}
                          </td>
                        )}
                        {growthPlan && (
                          <td
                            className={`pricing-details__table-cell pricing-details__table-cell--popular ${hoveredPlan === "growth" ? "highlighted" : ""}`}
                          >
                            {renderCellValue(feature.growth, feature.type, "growth")}
                          </td>
                        )}
                        {professionalPlan && (
                          <td
                            className={`pricing-details__table-cell ${hoveredPlan === "professional" ? "highlighted" : ""}`}
                          >
                            {renderCellValue(feature.professional, feature.type, "professional")}
                          </td>
                        )}
                        {enterprisePlan && (
                          <td
                            className={`pricing-details__table-cell pricing-details__table-cell--enterprise ${hoveredPlan === "enterprise" ? "highlighted" : ""}`}
                          >
                            {renderCellValue(feature.enterprise, feature.type, "enterprise")}
                          </td>
                        )}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}

                {/* Action buttons row */}
                <tr className="pricing-details__table-actions">
                  <td className="pricing-details__table-action-label">Choose Your Plan</td>
                  {starterPlan && (
                    <td>
                      <a
                        href="#"
                        className="pricing-details__table-action-button pricing-details__table-action-button--starter"
                        onClick={(e) => {
                          e.preventDefault();
                          // Handle starter plan selection
                          console.log("Starter plan selected");
                        }}
                      >
                        <span>{starterPlan.buttonText || "Get Started"}</span>
                        <ArrowRight size={16} />
                      </a>
                    </td>
                  )}
                  {growthPlan && (
                    <td>
                      <a
                        href="#"
                        className="pricing-details__table-action-button pricing-details__table-action-button--growth"
                        onClick={(e) => {
                          e.preventDefault();
                          // Handle growth plan selection
                          console.log("Growth plan selected");
                        }}
                      >
                        <span>{growthPlan.buttonText || "Get Started"}</span>
                        <ArrowRight size={16} />
                      </a>
                    </td>
                  )}
                  {professionalPlan && (
                    <td>
                      <a
                        href="#"
                        className="pricing-details__table-action-button pricing-details__table-action-button--professional"
                        onClick={(e) => {
                          e.preventDefault();
                          // Handle professional plan selection
                          console.log("Professional plan selected");
                        }}
                      >
                        <span>{professionalPlan.buttonText || "Get Started"}</span>
                        <ArrowRight size={16} />
                      </a>
                    </td>
                  )}
                  {enterprisePlan && (
                    <td>
                      <a
                        href="#"
                        className="pricing-details__table-action-button pricing-details__table-action-button--enterprise"
                        onClick={(e) => {
                          e.preventDefault();
                          // Handle enterprise plan selection
                          console.log("Enterprise plan selected");
                        }}
                      >
                        <span>{enterprisePlan.buttonText || "Contact Sales"}</span>
                        <ArrowRight size={16} />
                      </a>
                    </td>
                  )}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      );
    };

    return renderComparisonTable();
  };

  // Handler for back button
  const handleBack = () => {
    navigate(-1);
  };

  const isOnTrial = planData?.is_trail_plan || false;
  const credits = planData?.remaining_credits || 0;

  return (
    <div className="pricing-details">
      <div className="pricing-details-supercontainer">
        <div className="pricing-details-header">
          <NavigationBreadcrumb
            items={[{ label: "Home" }, { label: "Pricing Details" }]}
            onBack={handleBack}
            backButtonProps={{
              variant: "whiteOutline",
              title: "Back to Home",
              style: { borderRadius: "12px" },
            }}
            className="pricing-details-header-breadcrumb"
          />
          {/* <div className="pricing-details-header-actions">
            <button
              className={`pricing-details-view-toggle ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
            >
              Prices
            </button>
            <button
              className={`pricing-details-view-toggle ${viewMode === "table" ? "active" : ""}`}
              onClick={() => setViewMode("table")}
            >
              Compare Plans
            </button>
          </div> */}
        </div>
        <div className="pricing-details-banner">
          {shouldShowBanner && (
            <PlanExpirationBanner
              daysUntilExpiration={effectiveDaysUntilExpiration!}
              planName={effectivePlanName}
              isOnTrial={!!isOnTrial}
              calendlyUrl="https://calendly.com/vibha-kamath-recepto/15min?embed_type=Inline" // Your actual Calendly URL
              onUpgrade={() => {
                // Optionally refresh the page or update state after upgrade request
                console.log("User booked upgrade meeting");
              }}
            />
          )}

          <CreditsAddonCard variant="standard" currentCredits={credits} lowCreditsThreshold={20} />
        </div>

        {hasError ? (
          // Error State UI
          <div className="pricing-details-error">
            <div className="pricing-details-error-content">
              <div className="pricing-details-error-icon">⚠️</div>
              <h3 className="pricing-details-error-title">Unable to Load Pricing Details</h3>
              <p className="pricing-details-error-message">
                We're having trouble loading the pricing information. This could be due to a network issue or temporary
                service disruption.
              </p>
              <button className="pricing-details-error-retry" onClick={handleRetryAll}>
                <span>Try Again</span>
              </button>
            </div>
          </div>
        ) : viewMode === "grid" ? (
          <div className="pricing-details-grid">
            {isLoadingPricing ? (
              // Show skeleton loaders while data is loading
              <>
                <PricingCardSkeleton />
                <PricingCardSkeleton />
                <PricingCardSkeleton />
                <PricingCardSkeleton />
              </>
            ) : pricingPlans.length === 0 ? (
              <div className="pricing-details-error">
                <div className="pricing-details-error-content">
                  <p className="pricing-details-error-message">No pricing plans available at this time.</p>
                </div>
              </div>
            ) : (
              pricingPlans.map((plan, index) => {
                const isOnTrial = planData?.is_trail_plan || false;

                return (
                  <PricingCard
                    key={index}
                    plan={plan}
                    currentPlan={
                      ["starter", "growth", "professional", "enterprise"].includes(effectivePlanName.toLowerCase())
                        ? (effectivePlanName.toLowerCase() as "starter" | "growth" | "professional" | "enterprise")
                        : null
                    }
                    isPopular={plan.name === "Professional"}
                    isEnterprise={plan.name === "Enterprise"}
                    isOnTrial={isOnTrial}
                    expiryDate={planData?.end_date || undefined}
                  />
                );
              })
            )}
          </div>
        ) : isLoadingPricing ? (
          <PricingComparisonTableSkeleton />
        ) : (
          <PricingComparisonTable />
        )}
      </div>

      <div className="pricing-details-footer-container">
        <CreditsInfo />

        {/* <FAQ /> */}

        <PricingDetailsFooter
          supportText="Enterprise plans include dedicated support"
          ctaText="Questions about pricing?"
          buttonText="Talk to sales"
          showIcon={true}
        />
      </div>
    </div>
  );
};

export default PricingDetails;
