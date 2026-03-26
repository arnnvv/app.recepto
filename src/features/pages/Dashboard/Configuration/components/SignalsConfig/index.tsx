import { useFetchIntentDataQuery, useUpdateIntentDataMutation, useFetchUserQuery } from "@services/api";
import { useEffect, useState, useMemo, useRef } from "react";
import { useCallbackPrompt } from "@hooks/callback-prompt";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import Signals from "../Signals";
import SaveButton from "../SaveButton";
import UnsavedChangesModal from "../UnsavedChangesModal";
import SignalsIcon from "@assets/icons/config/signals.png";
import styles from "./index.module.scss";

const SignalsConfig = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: intent, isLoading: isIntentLoading } = useFetchIntentDataQuery(activeCompany?.id);
  const { data: user } = useFetchUserQuery();

  const [updateIntent, { isLoading: isUpdatingIntent, isSuccess: isUpdateSuccess }] = useUpdateIntentDataMutation();

  const [signals, setSignals] = useState<string[]>([]);
  const [keywords, setKeywords] = useState<string[]>([]);

  const [showSuccess, setShowSuccess] = useState(false);
  const successTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [initialValues, setInitialValues] = useState({
    signals: [] as string[],
    keywords: [] as string[],
  });

  useEffect(() => {
    if (isIntentLoading) return;

    const intentSignals = intent?.signals || [];
    const intentKeywords = intent?.keywords || [];
    setSignals(intentSignals);
    setKeywords(intentKeywords);
    setInitialValues({
      signals: intentSignals,
      keywords: intentKeywords,
    });
  }, [intent, isIntentLoading]);

  const isIntentModified = useMemo(() => {
    return (
      signals.length !== initialValues.signals.length ||
      keywords.length !== initialValues.keywords.length ||
      signals.some((item) => !initialValues.signals.includes(item)) ||
      keywords.some((item) => !initialValues.keywords.includes(item))
    );
  }, [signals, keywords, initialValues]);

  const { showPrompt, confirmNavigation, cancelNavigation } = useCallbackPrompt({
    skipPrompt: !isIntentModified,
    promptMessage: "ICP configurations are not saved, Are you sure you want to leave this page?",
  });

  useEffect(() => {
    if (isIntentModified && showSuccess) {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      setShowSuccess(false);
    }
  }, [isIntentModified, showSuccess]);

  useEffect(() => {
    if (isUpdateSuccess) {
      setShowSuccess(true);

      setInitialValues({
        signals: [...signals],
        keywords: [...keywords],
      });

      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }

      successTimerRef.current = setTimeout(() => {
        setShowSuccess(false);
        successTimerRef.current = null;
      }, 3000);

      return () => {
        if (successTimerRef.current) {
          clearTimeout(successTimerRef.current);
          successTimerRef.current = null;
        }
      };
    }
  }, [isUpdateSuccess, signals, keywords]);

  const handleSave = async () => {
    const intentResponse = await updateIntent({
      signals: signals,
      keywords: keywords,
      triggers: [],
      deep_triggers: [],
      icp_definition: intent?.icp_definition,
      companyId: user?.company.id,
    });

    return intentResponse;
  };

  return (
    <>
      <div className={styles.signalsConfig}>
        <div className={styles.signalsConfigContainer}>
          <div className={styles.signalsConfigHeader}>
            <div className={styles.headerLeft}>
              <img className={styles.headerIcon} src={SignalsIcon} alt="Signals" />
              <div className={styles.headerText}>
                <h3 className={styles.headerTitle}>Signals & Triggers</h3>
                <p className={styles.headerDescription}>
                  Define signals and keywords that you want your receptor to track for you.
                </p>
              </div>
            </div>
            <SaveButton
              isLoading={isUpdatingIntent}
              showSuccess={showSuccess}
              disabled={!isIntentModified}
              onClick={handleSave}
            />
          </div>
          <div className={styles.signalsConfigContent}>
            <Signals signals={signals} setSignals={setSignals} keywords={keywords} setKeywords={setKeywords} />
          </div>
          <div className={styles.signalsConfigFooter}>
            <SaveButton
              isLoading={isUpdatingIntent}
              showSuccess={showSuccess}
              disabled={!isIntentModified}
              onClick={handleSave}
            />
          </div>
        </div>
      </div>

      <UnsavedChangesModal
        isOpen={showPrompt}
        onClose={cancelNavigation}
        onConfirm={confirmNavigation}
        onSave={handleSave}
        isLoading={isUpdatingIntent}
      />
    </>
  );
};

export default SignalsConfig;
