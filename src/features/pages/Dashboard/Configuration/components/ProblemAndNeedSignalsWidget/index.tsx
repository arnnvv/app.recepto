import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import BuyingSignalsImage from "@assets/images/config/problem_need.png";
import { useFetchIntentDataQuery, useUpdateIntentDataMutation, useFetchUserQuery, SignalItem } from "@services/api";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage } from "@utils/error";
import SignalConfigModal from "@components/SignalConfigModal";
import styles from "./index.module.scss";

const ProblemAndNeedSignalsWidget = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: intent, isLoading: isIntentLoading } = useFetchIntentDataQuery(activeCompany?.id);
  const signal_classification = intent?.signal_classification?.problem_and_need || [];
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
            problem_and_need: signals,
            active_buying: intent?.signal_classification?.active_buying || [],
            vendor_dissatisfaction: intent?.signal_classification?.vendor_dissatisfaction || [],
          },
          companyId: user?.company.id,
        }).unwrap();

        showToast.success("Problem and need signals saved successfully", "Success");
      } catch (error: unknown) {
        console.error("Failed to save problem and need signals:", error);
        const errorMessage = getErrorMessage(error) ?? "Failed to save problem and need signals. Please try again.";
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
          problem_and_need: signals,
          active_buying: intent?.signal_classification?.active_buying || [],
          vendor_dissatisfaction: intent?.signal_classification?.vendor_dissatisfaction || [],
        },
        companyId: user?.company.id,
      }).unwrap();

      showToast.success("Problem and need signals saved successfully", "Success");
      setIsModalOpen(false);
    } catch (error: unknown) {
      console.error("Failed to save problem and need signals:", error);
      const errorMessage = getErrorMessage(error) ?? "Failed to save problem and need signals. Please try again.";
      showToast.error(errorMessage, "Save Failed");
    }
  };

  const signalCount = intent?.signal_classification?.problem_and_need?.length || 0;

  return (
    <>
      <div className={styles.problemAndNeedSignalsWidget} onClick={() => setIsModalOpen(true)}>
        <div className={styles.problemAndNeedSignalsWidgetVisual}>
          <div className={styles.problemAndNeedSignalsWidgetImage}>
            <img src={BuyingSignalsImage} alt="Problem and Need Signals" />
          </div>
        </div>
        <div className={styles.problemAndNeedSignalsWidgetContent}>
          <div className={styles.problemAndNeedSignalsWidgetHeader}>
            <h4 className={styles.problemAndNeedSignalsWidgetTitle}>Expressing Problems or Needs</h4>
            <span className={styles.problemAndNeedSignalsWidgetCount}>{isIntentLoading ? "..." : signalCount}</span>
          </div>
          <p className={styles.problemAndNeedSignalsWidgetDescription}>
            Configure problem and need signals to identify leads with specific challenges or growth needs.
          </p>
          <button className={styles.problemAndNeedSignalsWidgetButton}>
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
        title="Problem and Need Signals"
        description="Add problem and need signal examples"
        subtitle={
          'Press \"Add Signal\" or Enter key to add multiple intent signals. Each signal helps us identify potential leads with specific challenges or growth needs.'
        }
        placeholder="e.g., 'How can I grow faster' or 'My inbound isn't working'"
        addButtonText="Add +"
        imageSrc={BuyingSignalsImage}
        imageAlt="Problem and Need Signals"
        tipTitle="Pro Tip:"
        tipText="Focus on specific pain points to identify high-intent leads."
      />
    </>
  );
};

export default ProblemAndNeedSignalsWidget;
