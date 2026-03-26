import { useMemo } from "react";
import { useFetchBillingDataQuery } from "@app/services/api/backend/billing";

// Price conversion factors (you might want to fetch these from an API in production)
// We currently only accept payments in USD or INR
const CURRENCY_CONVERSION_FACTORS: Record<string, number> = {
  USD: 1, // Base currency
  INR: 88, // 1 USD = 88 INR (approximate)
};

interface UseCurrencyDetectionResult {
  currency: string;
  isLoading: boolean;
  hasBillingAddress: boolean;
  billingData: any;
  convertPrice: (usdPrice: number) => number;
  formatPrice: (price: number) => string;
  isInitialLoad: boolean;
}

export const useCurrencyDetection = (): UseCurrencyDetectionResult => {
  const { data: billingData, isLoading } = useFetchBillingDataQuery();

  const currency = useMemo(() => {
    if (!billingData?.country) {
      return "USD"; // Default to USD if no billing address
    }
    // Only India gets INR, all other countries get USD
    return billingData.country === "IN" ? "INR" : "USD";
  }, [billingData?.country]);

  const hasBillingAddress = useMemo(() => {
    return !!(
      billingData?.name &&
      billingData?.address_line_1 &&
      billingData?.city &&
      billingData?.state &&
      billingData?.postal_code &&
      billingData?.country
    );
  }, [billingData]);

  const convertPrice = useMemo(() => {
    return (usdPrice: number): number => {
      const conversionFactor = CURRENCY_CONVERSION_FACTORS[currency] || 1;
      return Math.round(usdPrice * conversionFactor * 100) / 100; // Round to 2 decimal places
    };
  }, [currency]);

  const formatPrice = useMemo(() => {
    return (price: number): string => {
      const formatter = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: currency === "INR" ? 0 : 2,
        maximumFractionDigits: currency === "INR" ? 0 : 2,
      });

      return formatter.format(price);
    };
  }, [currency]);

  return {
    currency,
    isLoading,
    hasBillingAddress,
    billingData,
    convertPrice,
    formatPrice,
    isInitialLoad: isLoading, // Simple: if still loading data, it's initial load
  };
};

export default useCurrencyDetection;
