import React, { useState, useEffect, useCallback } from "react";
import Dropdown, { DropdownItem } from "@features/layouts/DashboardLayout/components/BasicDropdown";
import { ClockFading, DollarSign, IndianRupee, Lock, ArrowLeft } from "lucide-react";
import "./index.scss";
import Button from "@app/components/Button";
import CreditsSlider from "./components/CreditSlider";
import Tracker from "@assets/icons/new/tracker.svg";
import TrackerTerminator from "@assets/icons/new/tracker-terminator.svg";
import CreditIcon from "@/app/assets/icons/new/credit-icon.svg";
import { useLazyFetchCreditsCostQuery } from "@services/api";
import { useDebounce } from "@hooks/debounce";
import BuyCreditsButton from "./components/BuyCreditButton";
import SubscriptionCard from "@app/components/SubscriptionCard";
import { VALIDITY_ENUM } from "@utils/constants/enums";
import RazorpayIcon from "@assets/images/razorpay.png";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchTeamQuery } from "@app/services/api/backend/company";
import { useFetchActivePlanQuery } from "@app/services/api/backend/plan";
import { useNavigate } from "react-router-dom";

const MIN_CREDITS = 30;
const MAX_CREDITS = 1200;
const CREDIT_STEP = 1;
const MARKER_STEP = 100;

type CurrencyCode = "USD" | "INR";

interface CurrencyItem extends DropdownItem {
  value: CurrencyCode;
  symbol: string;
}

type InfoCellItem = {
  title: string;
  description: string;
  value: React.ReactNode;
  isLast?: boolean;
};

type Props = {};

const PurchaseCredits: React.FC<Props> = () => {
  const [buyCreditsQty, setBuyCreditsQty] = useState<number>(130);
  const currencyOptions: CurrencyItem[] = [
    {
      label: "USD - US Dollar",
      value: "USD",
      symbol: "$",
      icon: <DollarSign size={16} />,
      index: 0,
    },
    {
      label: "INR - Indian Rupee",
      value: "INR",
      symbol: "₹",
      icon: <IndianRupee size={16} />,
      index: 1,
    },
  ];
  // const [selectedValidity, setSelectedValidity] = useState<VALIDITY_ENUM>(
  //   VALIDITY_ENUM.VALIDITY_60_DAYS
  // );
  const selectedValidity = VALIDITY_ENUM.VALIDITY_30_DAYS; // Default to 30 days for simplicity
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyItem>(currencyOptions[1]);

  const [fetchCreditsCost, { data: creditsCostData }] = useLazyFetchCreditsCostQuery();

  const subtotal = creditsCostData?.amount ?? 0;
  const gstAmount = creditsCostData?.gst ?? 0;
  const totalWithGST = creditsCostData?.total_amount ?? 0;
  const conversionRate = creditsCostData?.rate ?? 0;
  const costPerCredit = creditsCostData?.cost_per_credit ?? 1;

  const updateCreditQuantity = (value: number) => {
    const constrainedValue = Math.min(Math.max(value, MIN_CREDITS), MAX_CREDITS);
    setBuyCreditsQty(constrainedValue);
  };

  const navigate = useNavigate();
  const company = useAppSelector(selectActiveCompany);
  const { data: teamMembers = [] } = useFetchTeamQuery(company);

  // Fetch plan data to get current credits and plan details
  const { data: planData } = useFetchActivePlanQuery({
    companyId: company?.id,
  });

  const handleUpgradePlan = () => {
    navigate("/dashboard/pricing");
  };

  // Get total plan credits from plan data instead of hardcoded values
  const totalPlanCredits = planData?.features?.find((f) => f.type === "credits")?.limit || 0;

  const fetchCreditsCostCallback = useCallback(() => {
    fetchCreditsCost({
      credits: buyCreditsQty,
      currency: selectedCurrency.value,
      days: selectedValidity,
    });
  }, [buyCreditsQty, selectedCurrency.value, selectedValidity, fetchCreditsCost]);

  const debouncedFetchCreditsCost = useDebounce(fetchCreditsCostCallback, 500);

  useEffect(() => {
    fetchCreditsCost({
      credits: buyCreditsQty,
      currency: selectedCurrency.value,
      days: selectedValidity,
    });
  }, [selectedCurrency.value, selectedValidity]);

  const handleCurrencyChange = (item: DropdownItem): void => {
    setSelectedCurrency(item as CurrencyItem);
  };

  const handleCreditSliderChange = (value: number) => {
    updateCreditQuantity(value);
    debouncedFetchCreditsCost();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value)) {
      updateCreditQuantity(value);
      debouncedFetchCreditsCost();
    }
  };

  // const handleValidityChange = (validity: VALIDITY_ENUM) => {
  //   setSelectedValidity(validity);
  // };

  const infoCellItems: InfoCellItem[] = [
    {
      title: "Add-On Credits",
      description: `Validity of ${selectedValidity} days`,
      value: (
        <>
          <img src={CreditIcon} alt="" /> {buyCreditsQty}
        </>
      ),
    },
    {
      title: "Price Per Credit",
      description: "Amount",
      value: `$ ${costPerCredit}.00`,
    },
    {
      title: "Subtotal",
      description: "Amount",
      value: `${selectedCurrency.symbol}${subtotal.toFixed(2)}`,
    },
  ];
  if (selectedCurrency.value === "INR") {
    infoCellItems.push({
      title: "GST (18%)",
      description: "Amount",
      value: `${selectedCurrency.symbol}${gstAmount.toFixed(2)}`,
    });
  }
  // const validityOptions = Object.values(VALIDITY_ENUM).filter(
  //   (value): value is VALIDITY_ENUM => typeof value === "number"
  // );
  // const hasDiscount = (days: number) => {
  //   return days === 30 || days === 90;
  // };

  return (
    <div className="buy-credits-page">
      <div className="buy-credits-page-header">
        <div className="buy-credits-page-header-left">
          <Button
            variant="whiteOutline"
            onClick={() => navigate(-1)}
            className="buy-credits-page-header-back-button"
            title="Go back"
          >
            <ArrowLeft size={18} />
          </Button>
          <div className="buy-credits-page-header-title">
            <span className="main-title">Purchase Add-On Credits</span>
            <span className="description">
              Shared among all team members. Choose the number of credits to add for your team below.
            </span>
          </div>
        </div>
        <div className="buy-credits-page-header-currency">
          Select your currency
          <Dropdown
            className="currency-options"
            trigger={
              <div className="currency-options-trigger">
                {selectedCurrency.icon && <span className="currency-icon">{selectedCurrency.icon}</span>}
                {selectedCurrency.label}
              </div>
            }
            items={currencyOptions}
            onSelect={handleCurrencyChange}
            width="230px"
          />
        </div>
      </div>
      <div className="buy-credits-page-content">
        <div className="buy-credits-page-content-left-container">
          <div className="buy-credits-page-content-left">
            {/* <div className="buy-credits-page-content-left-validity-container">
              <span className="description">Validity</span>
              <div className="validity-toggle-buttons">
                {validityOptions.map((validityValue) => (
                  <div className="validity-button-wrapper" key={validityValue}>
                    {hasDiscount(validityValue) && (
                      <div className="discount-badge">
                        20% {validityValue === 30 ? "off" : "more"}
                      </div>
                    )}
                    <button
                      className={`validity-button ${
                        selectedValidity === validityValue ? "active" : ""
                      }`}
                      onClick={() => handleValidityChange(validityValue)}
                    >
                      {validityValue} days
                    </button>
                  </div>
                ))}
              </div>
            </div> */}
            <div className="buy-credits-page-content-left-header">
              <div className="buy-credits-page-content-left-header-info">
                <span className="main-title">Add On Credits</span>
                <span className="description">
                  Choose how many credits you want to purchase. Each credit costs
                  {` $ ${costPerCredit}.00`}.
                </span>
              </div>
              <input
                type="number"
                className="buy-credits-page-content-left-header-input"
                value={buyCreditsQty}
                onChange={handleInputChange}
                min={MIN_CREDITS}
                max={MAX_CREDITS}
              />
            </div>
            <CreditsSlider
              value={buyCreditsQty}
              onChange={handleCreditSliderChange}
              min={MIN_CREDITS}
              max={MAX_CREDITS}
              step={CREDIT_STEP}
              markerStep={MARKER_STEP}
            />
            <div className="buy-credits-page-content-left-credit-amount-container">
              <span className="buy-credits-page-content-left-credit-amount">
                {buyCreditsQty} credits x {`$ ${costPerCredit}.00`} per add-on credit
              </span>
              <div>
                <span className="total-amount">Total Amount</span>
                <span className="buy-credits-page-content-left-credit-amount">
                  {selectedCurrency.symbol}
                  {subtotal.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="buy-credits-page-content-left-expire-message">
              <ClockFading size={20} strokeWidth={2} />
              Credits expire {selectedValidity} days from purchase. Make sure to use them before they expire.
            </div>
          </div>
          {company && (
            <SubscriptionCard
              plan={company.plan}
              onTrial={company.on_trial}
              planExpiryDate={company.plan_expiry_date}
              credits={planData?.remaining_credits ?? 0}
              totalPlanCredits={totalPlanCredits}
              price="$0.00"
              teamMembers={teamMembers}
              maxUsers={15}
              onUpgrade={handleUpgradePlan}
            />
          )}
        </div>
        <div className="buy-credits-page-content-right-container">
          <div className="buy-credits-page-content-right">
            <div className="summary">Summary</div>
            <div className="information">
              {infoCellItems.map((item, index) => (
                <div className="information-cell" key={index}>
                  <img src={index + 1 === infoCellItems.length ? TrackerTerminator : Tracker} alt="" />
                  <div className="information-cell-container">
                    <div className="information-cell-container-info">
                      <span className="info-title">{item.title}</span>
                      <span className="info-description">{item.description}</span>
                    </div>
                    <div className="info-value">{item.value}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="total">
              <span>Total</span>
              <div className="total-amount">
                <span>
                  {selectedCurrency.symbol}
                  {totalWithGST.toFixed(2)}
                </span>
                {selectedCurrency.value === "INR" && <span className="conversion-rate">1 USD = {conversionRate}</span>}
              </div>
            </div>
          </div>
          <div className="buy-credits-page-content-right-button">
            <div className="powered-by">
              <Lock size={14} /> Powered by <img src={RazorpayIcon} alt="Razorpay" />
            </div>
            <BuyCreditsButton
              credits={creditsCostData?.credits ?? 0}
              currency={creditsCostData?.currency ?? "USD"}
              validity={selectedValidity}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PurchaseCredits;
