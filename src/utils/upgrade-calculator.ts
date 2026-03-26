// Utility for calculating upgrade pricing and prorations

export interface PlanDetails {
  name: string;
  price: number; // Monthly price in dollars
  period: string;
}

export interface UpgradeCalculation {
  currentPlan: PlanDetails;
  newPlan: PlanDetails;
  daysRemaining: number;
  totalDaysInPeriod: number;
  creditAmount: number;
  upgradeAmount: number;
  totalDue: number;
  savings: number;
}

export const PLAN_PRICES = {
  starter: 99,
  growth: 249,
  professional: 499,
  enterprise: 0, // Custom pricing
};

export const calculateUpgrade = (
  currentPlanName: string,
  newPlanName: string,
  daysRemaining: number,
  totalDaysInPeriod: number = 30
): UpgradeCalculation | null => {
  const currentPrice = PLAN_PRICES[currentPlanName.toLowerCase() as keyof typeof PLAN_PRICES];
  const newPrice = PLAN_PRICES[newPlanName.toLowerCase() as keyof typeof PLAN_PRICES];

  if (!currentPrice || !newPrice || newPrice <= currentPrice) {
    return null; // Not an upgrade or invalid plan
  }

  // Calculate prorated credit from current plan
  const creditAmount = (currentPrice / totalDaysInPeriod) * daysRemaining;

  // Calculate prorated cost for new plan for remaining period
  const upgradeAmount = (newPrice / totalDaysInPeriod) * daysRemaining;

  // Total due = upgrade amount - credit amount
  const totalDue = upgradeAmount - creditAmount;

  // Calculate monthly savings (difference in monthly prices)
  const savings = newPrice - currentPrice;

  return {
    currentPlan: {
      name: currentPlanName,
      price: currentPrice,
      period: "month",
    },
    newPlan: {
      name: newPlanName,
      price: newPrice,
      period: "month",
    },
    daysRemaining,
    totalDaysInPeriod,
    creditAmount,
    upgradeAmount,
    totalDue: Math.max(0, totalDue), // Ensure non-negative
    savings,
  };
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const getDaysRemaining = (expiryDate: string): number => {
  const expiry = new Date(expiryDate);
  const now = new Date();
  const timeDiff = expiry.getTime() - now.getTime();
  return Math.max(0, Math.ceil(timeDiff / (1000 * 3600 * 24)));
};
