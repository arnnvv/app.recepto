import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import BuyingSignalsImage from "@assets/images/config/solution-search.png";
import { useFetchIntentDataQuery, useUpdateIntentDataMutation, useFetchUserQuery, SignalItem } from "@services/api";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage } from "@utils/error";
import styles from "./index.module.scss";
import SignalConfigModal from "@components/SignalConfigModal";

const ActiveBuyingSignalsWidget = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: intent, isLoading: isIntentLoading } = useFetchIntentDataQuery(activeCompany?.id);
  const signal_classification = intent?.signal_classification?.active_buying || [];
  const { data: user } = useFetchUserQuery();
  const [updateIntent, { isLoading: isUpdatingIntent }] = useUpdateIntentDataMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [signals, setSignals] = useState<SignalItem[]>([]);

  useEffect(() => {
    if (isIntentLoading) return;
    setSignals(signal_classification);
    if (isModalOpen) {
      setSignals(signal_classification);
    }
  }, [intent, isIntentLoading, isModalOpen]);

  useEffect(() => {
    if (isModalOpen && !isIntentLoading) {
      setSignals(signal_classification);
    }
  }, [isModalOpen, isIntentLoading, intent]);

  const handleCloseModal = async () => {
    // Check if there are changes
    const hasChanges =
      signals.length !== signal_classification.length ||
      signals.some((item) => !signal_classification.includes(item)) ||
      signal_classification.some((item) => !signals.includes(item));

    if (hasChanges) {
      try {
        await updateIntent({
          signal_classification: {
            active_buying: signals,
            problem_and_need: intent?.signal_classification?.problem_and_need || [],
            vendor_dissatisfaction: intent?.signal_classification?.vendor_dissatisfaction || [],
          },
          companyId: user?.company.id,
        }).unwrap();

        showToast.success("Active buying signals saved successfully", "Success");
      } catch (error: unknown) {
        console.error("Failed to save active buying signals:", error);
        const errorMessage = getErrorMessage(error) ?? "Failed to save active buying signals. Please try again.";
        showToast.error(errorMessage, "Save Failed");
        // Don't close modal if save failed
        return;
      }
    }

    setIsModalOpen(false);
  };

  const handleSave = async () => {
    try {
      await updateIntent({
        signal_classification: {
          active_buying: signals,
          problem_and_need: intent?.signal_classification?.problem_and_need || [],
          vendor_dissatisfaction: intent?.signal_classification?.vendor_dissatisfaction || [],
        },
        companyId: user?.company.id,
      }).unwrap();

      showToast.success("Active buying signals saved successfully", "Success");
      setIsModalOpen(false);
    } catch (error: unknown) {
      console.error("Failed to save active buying signals:", error);
      const errorMessage = getErrorMessage(error) ?? "Failed to save active buying signals. Please try again.";
      showToast.error(errorMessage, "Save Failed");
    }
  };

  const signalCount = intent?.signal_classification?.active_buying?.length || 0;

  return (
    <>
      <div className={styles.activeBuyingSignalsWidget} onClick={() => setIsModalOpen(true)}>
        <div className={styles.activeBuyingSignalsWidgetVisual}>
          <div className={styles.activeBuyingSignalsWidgetImage}>
            <img src={BuyingSignalsImage} alt="Active Buying Signals" />
          </div>
        </div>
        <div className={styles.activeBuyingSignalsWidgetContent}>
          <div className={styles.activeBuyingSignalsWidgetHeader}>
            <h4 className={styles.activeBuyingSignalsWidgetTitle}>Asking for your Solution</h4>
            <span className={styles.activeBuyingSignalsWidgetCount}>{isIntentLoading ? "..." : signalCount}</span>
          </div>
          <p className={styles.activeBuyingSignalsWidgetDescription}>
            Configure active buying signals to identify leads actively looking to purchase.
          </p>
          <button className={styles.activeBuyingSignalsWidgetButton}>
            Edit signals <ArrowRight size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      <SignalConfigModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSave}
        signals={signals.map((item) => item.signal)}
        onSignalsChange={(signals) =>
          setSignals(
            signals.map(
              (item) => ({ signal: item, classified_by: "user", sub_category: "other", confidence: 0 }) as SignalItem
            )
          )
        }
        isLoading={isUpdatingIntent || isIntentLoading}
        imageSrc={BuyingSignalsImage}
        imageAlt="Buying Signals Illustration"
        title="Active Buying Signals"
        description="Define intent signals"
        subtitle="Add keywords or phrases that indicate high purchasing intent. These signals help identify leads ready to buy."
        placeholder="e.g., 'looking for enterprise solution'"
        addButtonText="Add"
        tipTitle="Pro Tip:"
        tipText="Be specific with your signals to get higher quality leads."
      />
    </>
  );
};

export default ActiveBuyingSignalsWidget;
