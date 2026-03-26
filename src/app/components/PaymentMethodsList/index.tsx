import React, { useState } from "react";
import { CreditCard, Plus } from "lucide-react";
import {
  useFetchPaymentMethodsQuery,
  useAddPaymentMethodMutation,
  useDeletePaymentMethodMutation,
} from "@app/services/api/backend/credits";
import { showToast } from "@app/components/CustomToast";
import PaymentMethodCard from "@app/components/PaymentMethodCard";
import RenderRazorpay from "@app/components/RenderRazorpay";
import { RAZORPAY_KEY } from "@utils/constants/environment";
import { useCurrencyDetection } from "@hooks/useCurrencyDetection";
import Styles from "./index.module.scss";

const PaymentMethodsList: React.FC = () => {
  // State for Razorpay integration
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

  // Payment Methods hooks
  const { data: paymentMethods = [], isLoading: paymentMethodsLoading } = useFetchPaymentMethodsQuery();
  const [addPaymentMethod, { isLoading: addingPaymentMethod }] = useAddPaymentMethodMutation();
  const [deletePaymentMethod] = useDeletePaymentMethodMutation();

  // Payment method handlers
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
        showToast.success("Payment method setup initiated. Please complete verification.", "Setup Started");
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error("Failed to add payment method:", error);
      showToast.error("Failed to start payment method setup. Please try again.", "Setup Failed");
    }
  };

  const handleDeletePaymentMethod = async (paymentMethodId: string) => {
    if (!confirm("Are you sure you want to delete this payment method?")) {
      return;
    }

    try {
      await deletePaymentMethod({ paymentMethodId }).unwrap();
      showToast.success("Payment method deleted successfully.", "Deleted");
    } catch (error) {
      console.error("Failed to delete payment method:", error);
      showToast.error("Failed to delete payment method. Please try again.", "Delete Failed");
    }
  };

  return (
    <>
      <div className={Styles.paymentCard}>
        {paymentMethodsLoading ? (
          <div className={Styles.paymentCardContent}>
            <div className={Styles.loading}>Loading payment methods...</div>
          </div>
        ) : paymentMethods.length === 0 ? (
          <>
            <div className={Styles.paymentCardContent}>
              <div className={Styles.noPaymentMethods}>
                <div className={Styles.noPaymentIcon}>
                  <CreditCard size={16} />
                  <p>No payment methods</p>
                </div>
              </div>
            </div>
            <div className={Styles.paymentCardFooter}>
              <div className={Styles.paymentCardActions}>
                <button className={Styles.addCardBtn} onClick={handleAddPaymentMethod} disabled={addingPaymentMethod}>
                  <Plus size={16} />
                  <span>{addingPaymentMethod ? "Setting up..." : "Add new card"}</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={Styles.paymentCardContent}>
              <div className={Styles.paymentMethodsList}>
                {paymentMethods.map((method) => (
                  <PaymentMethodCard
                    key={method.id}
                    method={method}
                    onDelete={() => handleDeletePaymentMethod(method.id)}
                  />
                ))}
              </div>
            </div>
            <div className={Styles.paymentCardFooter}>
              <div className={Styles.paymentCardActions}>
                <button className={Styles.addCardBtn} onClick={handleAddPaymentMethod} disabled={addingPaymentMethod}>
                  <Plus size={16} />
                  <span>{addingPaymentMethod ? "Setting up..." : "Add new card"}</span>
                </button>
              </div>
            </div>
          </>
        )}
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

export default PaymentMethodsList;
