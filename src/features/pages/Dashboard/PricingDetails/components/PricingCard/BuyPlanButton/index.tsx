import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useBuyPlanMutation } from "@services/api/backend/credits";
import { useFetchUserQuery } from "@services/api/backend/auth";
import { useBookMeeting } from "@hooks/use-book-meeting";
import { useCurrencyDetection } from "@hooks/useCurrencyDetection";
import { useUpdateBillingDataMutation } from "@services/api/backend/billing";
import CalendarBookingModal from "@components/CalendarBookingModal";
import RenderRazorpay from "@components/RenderRazorpay";
import PhoneNumberModal from "@components/PhoneNumberModal";
import BillingAddressModal from "@components/BillingAddressModal";
import { showToast } from "@components/CustomToast";
import { track } from "@services/analytics/mixpanel";
import { PurchaseEvent } from "@utils/constants/mixpanel-events";
import { RAZORPAY_KEY } from "@utils/constants/environment";
import { BillingData } from "@services/api/backend/billing";

type Props = {
  plan: string; // Plan name to purchase
  currency?: string;
  className?: string; // Optional className prop from PricingCard
  disabled?: boolean; // Optional disabled prop from PricingCard
  isOnTrial?: boolean; // Whether user is on trial
  currentPlan?: string; // Current plan name
  buttonText?: string; // Custom button text
};

const BuyPlanButton = (props: Props) => {
  const {
    plan: plan,
    currency: overrideCurrency,
    className = "",
    disabled: externalDisabled = false,
    isOnTrial = false,
    currentPlan,
    buttonText = "Get started",
  } = props;

  const [displayRazorpay, setDisplayRazorpay] = useState(false);
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [orderDetails, setOrderDetails] = useState<{
    orderId: string | null;
    customerId: string | null;
    amount: number | null;
  }>({
    orderId: null,
    customerId: null,
    amount: null,
  });

  // Use currency detection hook
  const { currency, hasBillingAddress } = useCurrencyDetection();

  // Fetch user data to check for phone number
  const { data: user } = useFetchUserQuery();

  // Use override currency if provided, otherwise use detected currency
  const finalCurrency = overrideCurrency || currency;

  // Use the new buyPlan mutation
  const [
    buyPlan,
    { data: buyPlanData, isSuccess: isBuyPlanSuccess, isLoading: isBuyPlanLoading, error: buyPlanError },
  ] = useBuyPlanMutation();

  // Use billing data mutation
  const [updateBillingData, { isLoading: isUpdatingBilling }] = useUpdateBillingDataMutation();

  // Log errors for debugging
  useEffect(() => {
    if (buyPlanError) {
      console.error("BuyPlan error:", buyPlanError);
      // If it's a FetchBaseQueryError, log the data
      if ("data" in buyPlanError) {
        console.error("Error details:", buyPlanError.data);
      }
    }
  }, [buyPlanError]);

  // Simplified logic - only Enterprise requires booking
  const isCurrentPlan = plan.toLowerCase() === currentPlan?.toLowerCase();
  const isEnterprise = plan === "Enterprise";

  // Updated button text logic
  const getButtonText = () => {
    if (isBuyPlanLoading) return "Processing...";
    if (isEnterprise) return "Book a Demo";
    return buttonText;
  };

  // Fix: Enhanced plan name mapping
  const getPlanName = (planName: string) => {
    const planMap: { [key: string]: string } = {
      starter: "starter",
      growth: "growth",
      professional: "professional",
      enterprise: "enterprise",
    };
    return planMap[planName.toLowerCase()] || planName.toLowerCase();
  };

  useEffect(() => {
    console.log("BuyPlan success:", isBuyPlanSuccess, "Loading:", isBuyPlanLoading, "Data:", buyPlanData);
    if (isBuyPlanSuccess && !isBuyPlanLoading && buyPlanData) {
      setOrderDetails({
        orderId: buyPlanData.order_id,
        customerId: buyPlanData.customer_id,
        amount: buyPlanData.amount,
      });

      setDisplayRazorpay(true);
    }
  }, [isBuyPlanSuccess, isBuyPlanLoading, buyPlanData]);

  // Use the shared booking hook
  const { showCalendar, handleBookMeeting, handleCloseCalendar, handleMeetingBooked, calendlyUrl } = useBookMeeting({
    calendlyUrl: "https://calendly.com/vibha-kamath-recepto/15min?embed_type=Inline",
    onMeetingBooked: () => {
      track(PurchaseEvent.MeetingBooked, {
        plan: plan,
        source: "buy_plan_button",
        context: plan === "Enterprise" ? "demo" : "upgrade",
      });
    },
  });

  // Prevent body scroll when any modal is open and handle ESC key
  useEffect(() => {
    if (showCalendar || showBillingModal || showPhoneModal) {
      document.body.style.overflow = "hidden";

      // Handle ESC key press
      const handleEscKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          if (showCalendar) handleCloseCalendar();
          if (showPhoneModal) setShowPhoneModal(false);
          if (showBillingModal) setShowBillingModal(false);
        }
      };

      document.addEventListener("keydown", handleEscKey);

      return () => {
        document.body.style.overflow = "unset";
        document.removeEventListener("keydown", handleEscKey);
      };
    } else {
      document.body.style.overflow = "unset";
    }

    // Cleanup function to restore scroll when component unmounts
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showCalendar, showBillingModal, showPhoneModal, handleCloseCalendar]);

  const handleBuyPlan = async () => {
    console.log("handleBuyPlan called with:", {
      plan,
      currentPlan,
      isCurrentPlan,
      isEnterprise,
      isOnTrial,
      hasBillingAddress,
      finalCurrency,
      userPhone: user?.contact?.phone,
    });

    // Handle Enterprise plans - use calendar booking
    if (isEnterprise) {
      console.log("Opening calendar for Enterprise demo");
      handleBookMeeting();
      return;
    }

    // Check if user has phone number for mandate setup
    if (!user?.contact?.phone) {
      console.log("Phone number required for mandate setup");
      setShowPhoneModal(true);
      return;
    }

    // Check if billing address is required for purchase
    if (!hasBillingAddress) {
      console.log("Billing address required, showing modal");
      setShowBillingModal(true);
      return;
    }

    // Continue with normal purchase flow
    await proceedWithPurchase();
  };

  const proceedWithPurchase = async () => {
    console.log("Proceeding with mandate purchase:", { plan, finalCurrency });
    track(PurchaseEvent.ProceedToPayment, {
      plan: plan,
      source: "buy_plan_button",
      context: plan === "Enterprise" ? "demo" : "mandate_purchase",
      currency: finalCurrency,
    });

    const mappedPlanName = getPlanName(plan);

    try {
      await buyPlan({
        plan: mappedPlanName,
        currency: finalCurrency,
      }).unwrap();
    } catch (error) {
      console.error("Plan purchase failed:", error);
      showToast.error("There was an error processing your purchase. Please try again.", "Purchase Failed");
    }
  };

  const handlePhoneSubmitSuccess = () => {
    // After phone number is successfully added, continue with purchase
    console.log("Phone number added, continuing with purchase");
    proceedWithPurchase();
  };

  const handleBillingAddressSubmit = async (billingData: Partial<BillingData>) => {
    try {
      await updateBillingData(billingData).unwrap();
      showToast.success("Billing address saved successfully!");
      // After billing address is saved, continue with purchase
      await proceedWithPurchase();
    } catch (error) {
      console.error("Failed to save billing address:", error);
      showToast.error("Failed to save billing address. Please try again.");
    }
  };

  // Get context for calendar modal
  const getBookingContext = () => {
    if (isEnterprise) return "demo";
    return "consultation";
  };

  const getBookingTitle = () => {
    if (isEnterprise) return "Schedule Your Enterprise Demo";
    return "Schedule Your Consultation";
  };

  const getBookingDescription = () => {
    if (isEnterprise)
      return "Book a personalized demo to see how Enterprise features can transform your sales process.";
    return "Book a quick call with our team to get started.";
  };

  // Simplified button disabled logic - only respect loading states and external disabled
  const isButtonDisabled = isBuyPlanLoading || externalDisabled;

  return (
    <>
      <button className={`buy-credit-button ${className}`} onClick={handleBuyPlan} disabled={isButtonDisabled}>
        {getButtonText()}
      </button>

      {/* Phone Number Modal */}
      <PhoneNumberModal
        isOpen={showPhoneModal}
        onClose={() => setShowPhoneModal(false)}
        onSuccess={handlePhoneSubmitSuccess}
        currentName={user?.name || ""}
      />

      {/* Calendar Booking Modal - Portal to document body */}
      {showCalendar &&
        createPortal(
          <CalendarBookingModal
            showCalendar={showCalendar}
            calendlyUrl={calendlyUrl}
            onClose={handleCloseCalendar}
            onMeetingBooked={handleMeetingBooked}
            title={getBookingTitle()}
            description={getBookingDescription()}
            context={getBookingContext()}
          />,
          document.body
        )}

      {/* Billing Address Modal */}
      <BillingAddressModal
        isOpen={showBillingModal}
        onClose={() => setShowBillingModal(false)}
        onSubmit={handleBillingAddressSubmit}
        isLoading={isUpdatingBilling}
        title="Billing Address Required"
        description="Please provide your billing address to complete your subscription setup."
        submitButtonText="Save & Continue"
      />

      {/* Razorpay integration with mandate support */}
      {displayRazorpay && orderDetails.orderId && (
        <RenderRazorpay
          amount={orderDetails.amount ?? 0}
          currency={finalCurrency}
          orderId={orderDetails.orderId}
          customerId={orderDetails.customerId || undefined}
          keyId={RAZORPAY_KEY}
          isMandate={true} // Always mandate for subscription model
          setOrderDetails={setOrderDetails}
          setDisplayRazorpay={setDisplayRazorpay}
        />
      )}
    </>
  );
};

export default BuyPlanButton;
