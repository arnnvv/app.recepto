import React, { useState, useRef, useEffect } from "react";
import { CreditCard, Trash2, MoreVertical, Star } from "lucide-react";
import { showToast } from "@app/components/CustomToast";
import { useDeletePaymentMethodMutation, useSetDefaultPaymentMethodMutation } from "@app/services/api/backend/credits";
import MandateStatusIndicator, { type MandateStatus } from "@app/components/MandateStatusIndicator";
import Styles from "./index.module.scss";

interface PaymentMethod {
  id: string;
  entity: string;
  name: string;
  last4: string;
  network: string;
  type: string;
  issuer: string;
  international: boolean;
  expiry_month: string;
  expiry_year: string;
  is_default: boolean;
  used_at: string;
  created_at: string;
  expired_at: string;
  mandate_id?: string; // Optional field for mandate support
  mandate_status?: MandateStatus; // Optional field for mandate status
}

interface PaymentMethodCardProps {
  method: PaymentMethod;
  onDelete?: () => void;
}

const PaymentMethodCard: React.FC<PaymentMethodCardProps> = ({ method, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [deletePaymentMethod, { isLoading: deletingPaymentMethod }] = useDeletePaymentMethodMutation();
  const [setDefaultPaymentMethod, { isLoading: settingDefault }] = useSetDefaultPaymentMethodMutation();

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSetDefault = async () => {
    try {
      await setDefaultPaymentMethod({ paymentMethodId: method.id }).unwrap();
      showToast.success("Default payment method updated successfully.", "Updated");
      setShowMenu(false);
    } catch (error) {
      console.error("Failed to set default payment method:", error);
      showToast.error("Failed to set as default payment method. Please try again.", "Update Failed");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this payment method?")) {
      return;
    }

    try {
      await deletePaymentMethod({ paymentMethodId: method.id }).unwrap();
      showToast.success("Payment method deleted successfully.", "Deleted");
      setShowMenu(false);
      onDelete?.();
    } catch (error) {
      console.error("Failed to delete payment method:", error);
      showToast.error("Failed to delete payment method. Please try again.", "Delete Failed");
    }
  };

  return (
    <div className={Styles.paymentMethodCard}>
      <div className={Styles.cardInfo}>
        <div className={Styles.cardIcon}>
          <CreditCard size={20} />
        </div>
        <div className={Styles.cardDetails}>
          <div className={Styles.cardBrand}>
            {method.network?.toUpperCase()} •••• {method.last4}
          </div>
          <div className={Styles.cardExpiry}>
            Expires {method.expiry_month}/{method.expiry_year}
          </div>
          {method.mandate_id && (
            <MandateStatusIndicator status={method.mandate_status || "active"} mandateId={method.mandate_id} />
          )}
        </div>
      </div>
      <div className={Styles.cardActions}>
        {method.is_default && <span className={Styles.defaultBadge}>Default</span>}
        <div className={Styles.menuContainer} ref={menuRef}>
          <button className={Styles.menuButton} onClick={() => setShowMenu(!showMenu)} title="More options">
            <MoreVertical size={16} />
          </button>
          {showMenu && (
            <div className={Styles.menuDropdown}>
              {!method.is_default && (
                <button className={Styles.menuItem} onClick={handleSetDefault} disabled={settingDefault}>
                  <Star size={14} />
                  {settingDefault ? "Setting..." : "Set as Default"}
                </button>
              )}
              <button
                className={`${Styles.menuItem} ${Styles.menuItemDanger}`}
                onClick={handleDelete}
                disabled={deletingPaymentMethod}
              >
                <Trash2 size={14} />
                {deletingPaymentMethod ? "Deleting..." : "Delete"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentMethodCard;
