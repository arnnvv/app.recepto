import React, { useState } from "react";
import { CreditCard, X, ArrowRight } from "lucide-react";
import { useAddPaymentMethodMutation } from "@app/services/api/backend/credits";
import { showToast } from "@app/components/CustomToast";
import RenderRazorpay from "@app/components/RenderRazorpay";
import { RAZORPAY_KEY } from "@utils/constants/environment";
import { useCurrencyDetection } from "@hooks/useCurrencyDetection";
import Styles from "./index.module.scss";

interface PaymentMethodNudgeProps {
  onDismiss?: () => void;
  onAddPaymentMethod?: () => void;
  className?: string;
}

const PaymentMethodNudge: React.FC<PaymentMethodNudgeProps> = ({ onDismiss, onAddPaymentMethod, className = "" }) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [displayRazorpay, setDisplayRazorpay] = useState(false);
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
  const { currency } = useCurrencyDetection();

  const [addPaymentMethod, { isLoading: addingPaymentMethod }] = useAddPaymentMethodMutation();

  const handleDismiss = () => {
    setIsDismissed(true);
    onDismiss?.();
  };

  const handleAddPaymentMethod = async () => {
    try {
      const result = await addPaymentMethod({ currency }).unwrap();

      // Extract order details from response (data is already unwrapped by transformResponse)
      if (result?.order_id && result?.customer_id) {
        setOrderDetails({
          orderId: result.order_id,
          customerId: result.customer_id,
          amount: 5, // ₹5 verification amount
        });
        setDisplayRazorpay(true);
        showToast.success("Payment setup initiated successfully", "Setup Started");
        onAddPaymentMethod?.();
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error("Failed to add payment method:", error);
      showToast.error("Failed to start payment method setup. Please try again.", "Setup Failed");
    }
  };

  if (isDismissed) {
    return null;
  }

  return (
    <>
      <div className={`${Styles.nudgeContainer} ${className}`}>
        <div className={Styles.nudgeCard}>
          <div className={Styles.nudgeIcon}>
            <CreditCard size={20} />
          </div>

          <div className={Styles.nudgeInfo}>
            <h3 className={Styles.nudgeTitle}>Add payment method</h3>
            <p className={Styles.nudgeDescription}>Enable auto-billing for seamless renewals</p>
          </div>

          <div className={Styles.nudgeActions}>
            <button className={Styles.primaryBtn} onClick={handleAddPaymentMethod} disabled={addingPaymentMethod}>
              {addingPaymentMethod ? "Setting up..." : "Add Card"}
              <ArrowRight size={14} />
            </button>
          </div>

          <button className={Styles.dismissBtn} onClick={handleDismiss} title="Dismiss">
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Razorpay integration for payment method verification */}
      {displayRazorpay && orderDetails.orderId && (
        <RenderRazorpay
          amount={orderDetails.amount ?? 5}
          currency={currency}
          orderId={orderDetails.orderId}
          customerId={orderDetails.customerId || undefined}
          keyId={RAZORPAY_KEY}
          isMandate={true}
          setOrderDetails={setOrderDetails}
          setDisplayRazorpay={setDisplayRazorpay}
        />
      )}
    </>
  );
};

export default PaymentMethodNudge;
