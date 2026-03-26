import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import KeywordsImage from "@assets/images/config/keywords.png";
import { useFetchIntentDataQuery, useUpdateIntentDataMutation, useFetchUserQuery } from "@services/api";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage } from "@utils/error";
import SignalConfigModal from "@components/SignalConfigModal";
import styles from "./index.module.scss";

const IndustryDomainKeywordsWidget = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: intent, isLoading: isIntentLoading } = useFetchIntentDataQuery(activeCompany?.id);
  const { data: user } = useFetchUserQuery();
  const [updateIntent, { isLoading: isUpdatingIntent }] = useUpdateIntentDataMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [initialKeywords, setInitialKeywords] = useState<string[]>([]);

  useEffect(() => {
    if (isIntentLoading) return;
    const intentKeywords = intent?.keywords || [];
    setKeywords(intentKeywords);
    if (isModalOpen) {
      setInitialKeywords(intentKeywords);
    }
  }, [intent, isIntentLoading]);

  useEffect(() => {
    if (isModalOpen && !isIntentLoading) {
      const intentKeywords = intent?.keywords || [];
      setInitialKeywords(intentKeywords);
    }
  }, [isModalOpen, isIntentLoading, intent]);

  const handleCloseModal = async () => {
    // Check if there are changes
    const hasChanges =
      keywords.length !== initialKeywords.length ||
      keywords.some((item) => !initialKeywords.includes(item)) ||
      initialKeywords.some((item) => !keywords.includes(item));

    if (hasChanges) {
      try {
        await updateIntent({
          keywords: keywords,
          companyId: user?.company.id,
        }).unwrap();

        showToast.success("Keywords saved successfully", "Success");
      } catch (error: unknown) {
        console.error("Failed to save keywords:", error);
        const errorMessage = getErrorMessage(error) ?? "Failed to save keywords. Please try again.";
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
        keywords: keywords,
        companyId: user?.company.id,
      }).unwrap();

      setInitialKeywords([...keywords]);
      showToast.success("Keywords saved successfully", "Success");
      setIsModalOpen(false);
    } catch (error: unknown) {
      console.error("Failed to save keywords:", error);
      const errorMessage = getErrorMessage(error) ?? "Failed to save keywords. Please try again.";
      showToast.error(errorMessage, "Save Failed");
    }
  };

  return (
    <>
      <div className={styles.industryKeywordsWidget} onClick={() => setIsModalOpen(true)}>
        <div className={styles.industryKeywordsWidgetVisual}>
          <div className={styles.industryKeywordsWidgetImage}>
            <img src={KeywordsImage} alt="Industry, Domain Keywords" />
          </div>
        </div>
        <div className={styles.industryKeywordsWidgetContent}>
          <div className={styles.industryKeywordsWidgetHeader}>
            <h4 className={styles.industryKeywordsWidgetTitle}>Industry, Domain Keywords</h4>
            <span className={styles.industryKeywordsWidgetCount}>
              {isIntentLoading ? "..." : intent?.keywords?.length || 0}
            </span>
          </div>
          <p className={styles.industryKeywordsWidgetDescription}>
            Add industry and domain-specific keywords to refine your lead targeting.
          </p>
          <button className={styles.industryKeywordsWidgetButton}>
            Edit signals <ArrowRight size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      <SignalConfigModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSave}
        signals={keywords}
        onSignalsChange={setKeywords}
        isLoading={isUpdatingIntent || isIntentLoading}
        title="Industry, Domain Keywords"
        description="Add your Industry or domain keywords"
        subtitle={'Press "Add" or Enter key to add multiple keywords. Each keyword helps us identify potential leads.'}
        placeholder="e.g Enterprise, Healthcare, B2B SaaS"
        addButtonText="Add +"
        imageSrc={KeywordsImage}
        imageAlt="Industry, Domain Keywords"
        tipTitle="Pro Tip:"
        tipText="Use specific industry terms to improve lead quality."
      />
    </>
  );
};

export default IndustryDomainKeywordsWidget;
