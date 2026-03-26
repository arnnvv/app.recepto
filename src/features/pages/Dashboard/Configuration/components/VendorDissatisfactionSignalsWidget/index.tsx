import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import BuyingSignalsImage from "@assets/images/config/vendor-dissatifed.png";
import { useFetchIntentDataQuery, useUpdateIntentDataMutation, useFetchUserQuery, SignalItem } from "@services/api";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage } from "@utils/error";
import SignalConfigModal from "@components/SignalConfigModal";
import styles from "./index.module.scss";

const VendorDissatisfactionSignalsWidget = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: intent, isLoading: isIntentLoading } = useFetchIntentDataQuery(activeCompany?.id);
  const signal_classification = intent?.signal_classification?.vendor_dissatisfaction || [];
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
            vendor_dissatisfaction: signals,
            active_buying: intent?.signal_classification?.active_buying || [],
            problem_and_need: intent?.signal_classification?.problem_and_need || [],
          },
          keywords: intent?.keywords || [],
          triggers: intent?.triggers || [],
          deep_triggers: intent?.deep_triggers || [],
          icp_definition: intent?.icp_definition,
          companyId: user?.company.id,
        }).unwrap();

        showToast.success("Vendor dissatisfaction signals saved successfully", "Success");
      } catch (error: unknown) {
        console.error("Failed to save vendor dissatisfaction signals:", error);
        const errorMessage =
          getErrorMessage(error) ?? "Failed to save vendor dissatisfaction signals. Please try again.";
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
          vendor_dissatisfaction: signals,
          active_buying: intent?.signal_classification?.active_buying || [],
          problem_and_need: intent?.signal_classification?.problem_and_need || [],
        },
        companyId: user?.company.id,
      }).unwrap();
      showToast.success("Vendor dissatisfaction signals saved successfully", "Success");
      setIsModalOpen(false);
    } catch (error: unknown) {
      console.error("Failed to save vendor dissatisfaction signals:", error);
      const errorMessage = getErrorMessage(error) ?? "Failed to save vendor dissatisfaction signals. Please try again.";
      showToast.error(errorMessage, "Save Failed");
    }
  };

  const signalCount = intent?.signal_classification?.vendor_dissatisfaction?.length || 0;

  return (
    <>
      <div className={styles.vendorDissatisfactionSignalsWidget} onClick={() => setIsModalOpen(true)}>
        <div className={styles.vendorDissatisfactionSignalsWidgetVisual}>
          <div className={styles.vendorDissatisfactionSignalsWidgetImage}>
            <img src={BuyingSignalsImage} alt="Vendor Dissatisfaction Signals" />
          </div>
        </div>
        <div className={styles.vendorDissatisfactionSignalsWidgetContent}>
          <div className={styles.vendorDissatisfactionSignalsWidgetHeader}>
            <h4 className={styles.vendorDissatisfactionSignalsWidgetTitle}>Competitor Dissatisfaction Signals</h4>
            <span className={styles.vendorDissatisfactionSignalsWidgetCount}>
              {isIntentLoading ? "..." : signalCount}
            </span>
          </div>
          <p className={styles.vendorDissatisfactionSignalsWidgetDescription}>
            Configure vendor dissatisfaction signals to identify leads looking to switch vendors or solutions.
          </p>
          <button className={styles.vendorDissatisfactionSignalsWidgetButton}>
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
        title="Vendor Dissatisfaction Signals"
        description="Add vendor dissatisfaction signal examples"
        subtitle={
          'Press "Add Signal" or Enter key to add multiple intent signals. Each signal helps us identify potential leads looking to switch vendors or solutions.'
        }
        placeholder="e.g., 'looking for alternatives' or 'current solution not working'"
        addButtonText="Add +"
        imageSrc={BuyingSignalsImage}
        imageAlt="Vendor Dissatisfaction Signals"
        tipTitle="Pro Tip:"
        tipText="Look for signals indicating frustration with current solutions."
      />
    </>
  );
};

export default VendorDissatisfactionSignalsWidget;
