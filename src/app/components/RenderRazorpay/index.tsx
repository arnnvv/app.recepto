import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { useFetchUserQuery } from "@services/api";
import { showToast } from "@components/CustomToast";
interface RenderRazorpayProps {
  orderId: string;
  customerId?: string | null; // Make optional for backward compatibility
  keyId: string;
  currency: string;
  amount: number;
  isMandate?: boolean; // New field to indicate mandate creation
  setOrderDetails: React.Dispatch<React.SetStateAction<any>>; // Use any for flexibility
  setDisplayRazorpay: React.Dispatch<React.SetStateAction<boolean>>;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name?: string;
  description?: string;
  order_id: string;
  customer_id?: string; // New field for mandate support
  recurring?: string; // New field for mandate support
  image?: string;
  handler?: (response: RazorpayResponse) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayPaymentSubmitResponse {
  method: string;
}

interface RazorpayPaymentFailedResponse {
  error: {
    metadata: {
      payment_id: string;
    };
  };
}

interface RazorpayInstance {
  on: (event: string, callback: (response: any) => void) => void;
  open: () => void;
}

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const loadScript = (src: string): Promise<boolean> =>
  new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => {
      console.log("razorpay loaded successfully");
      resolve(true);
    };
    script.onerror = () => {
      console.log("error in loading razorpay");
      resolve(false);
    };
    document.body.appendChild(script);
  });

const RenderRazorpay: React.FC<RenderRazorpayProps> = ({
  orderId,
  customerId,
  keyId,
  currency,
  amount,
  isMandate = false,
  setOrderDetails,
  setDisplayRazorpay,
}) => {
  const paymentId = useRef<string | null>(null);
  const paymentMethod = useRef<string | null>(null);
  const { data: user } = useFetchUserQuery();

  const displayRazorpay = async (options: RazorpayOptions): Promise<void> => {
    const res = await loadScript("https://checkout.razorpay.com/v1/checkout.js");

    if (!res) {
      console.log("Razorpay SDK failed to load. Are you online?");
      return;
    }

    const rzp1 = new window.Razorpay(options);

    rzp1.on("payment.submit", (response: RazorpayPaymentSubmitResponse) => {
      paymentMethod.current = response.method;
    });

    rzp1.on("payment.failed", (response: RazorpayPaymentFailedResponse) => {
      paymentId.current = response.error.metadata.payment_id;
    });

    rzp1.open();
  };

  useEffect(() => {
    const userPhoneNumber =
      user?.contact && typeof user.contact === "object"
        ? `${user.contact.country_code}${user.contact.phone}`
        : typeof user?.contact === "string"
          ? user.contact
          : "";

    const options: RazorpayOptions = {
      key: keyId,
      amount: amount * 100,
      currency: currency,
      name: user?.company.name,
      description: isMandate ? `${user?.company.description} - Subscription Setup` : user?.company.description,
      order_id: orderId,
      ...(isMandate &&
        customerId && {
          customer_id: customerId,
          recurring: "1",
        }),
      image: user?.company.photo_url,
      handler: function (response: RazorpayResponse) {
        setOrderDetails((prev: any) => ({
          orderId: null,
          amount: null,
          ...(prev.customerId !== undefined && { customerId: null }),
        }));

        const successMessage = isMandate
          ? "Mandate created successfully! Your subscription is now active."
          : "Credits added to your account.";

        showToast.success(successMessage, "Payment successful", {
          duration: 5000,
          position: "bottom-right",
        });
        console.log("Payment successful:", response);
        setDisplayRazorpay(false);
      },
      prefill: {
        name: user?.name,
        email: user?.email,
        contact: userPhoneNumber,
      },
      theme: {
        color: "#2563eb",
      },
    };

    displayRazorpay(options);
  }, [orderId, keyId, amount, isMandate, customerId]);

  return null;
};

RenderRazorpay.propTypes = {
  orderId: PropTypes.string.isRequired,
  customerId: PropTypes.string, // Optional
  keyId: PropTypes.string.isRequired,
  currency: PropTypes.string.isRequired,
  amount: PropTypes.number.isRequired,
  isMandate: PropTypes.bool,
  setOrderDetails: PropTypes.func.isRequired,
  setDisplayRazorpay: PropTypes.func.isRequired,
};

export default RenderRazorpay;
