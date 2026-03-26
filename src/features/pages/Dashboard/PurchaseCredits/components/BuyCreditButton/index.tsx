import SendIcon from "@assets/icons/new/send.svg";
import "./index.scss";
import { useBuyCreditsMutation } from "@services/api";
import { useState, useEffect } from "react";
import RenderRazorpay from "@components/RenderRazorpay";
import { RAZORPAY_KEY } from "@utils/constants";
import { VALIDITY_ENUM } from "@utils/constants/enums";
import { track } from "@services/analytics/mixpanel";
import { PurchaseEvent } from "@utils/constants/mixpanel-events";

type Props = {
  credits: number;
  currency: string;
  validity: VALIDITY_ENUM;
};

const BuyCreditsButton = (props: Props) => {
  const { credits, currency, validity } = props;
  const [displayRazorpay, setDisplayRazorpay] = useState(false);
  const [orderDetails, setOrderDetails] = useState<{
    orderId: string | null;
    amount: number | null;
  }>({
    orderId: null,
    amount: null,
  });
  const [buyCredits, { data: buyCreditsData, isSuccess: isBuyCreditsSuccess, isLoading: isBuyCreditsLoading }] =
    useBuyCreditsMutation();

  useEffect(() => {
    if (isBuyCreditsSuccess && !isBuyCreditsLoading && buyCreditsData) {
      setOrderDetails({
        orderId: buyCreditsData.orderId || null,
        amount: buyCreditsData.amount + buyCreditsData.gst || 0,
      });

      setDisplayRazorpay(true);
    }
  }, [isBuyCreditsSuccess, isBuyCreditsLoading, buyCreditsData]);

  const handleBuyCredits = async () => {
    track(PurchaseEvent.ProceedToPayment, {
      credits: credits,
      currency: currency,
      validity: validity,
      source: "buy_credits_button",
    });

    await buyCredits({
      credits: credits,
      currency: currency,
      days: validity,
    }).unwrap();
  };
  return (
    <>
      <button className="buy-credit-button" onClick={handleBuyCredits} disabled={isBuyCreditsLoading}>
        <img src={SendIcon} alt="send" />
        {isBuyCreditsLoading ? "Processing..." : "Proceed to payment"}
      </button>

      {displayRazorpay && orderDetails.orderId && (
        <RenderRazorpay
          amount={orderDetails.amount ?? 0}
          currency={currency}
          orderId={orderDetails.orderId}
          keyId={RAZORPAY_KEY}
          setOrderDetails={setOrderDetails}
          setDisplayRazorpay={setDisplayRazorpay}
        />
      )}
    </>
  );
};

export default BuyCreditsButton;
