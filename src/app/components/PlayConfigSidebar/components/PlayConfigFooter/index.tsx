import { ChevronLeft, ArrowRight, Plus, Check, Zap } from "lucide-react";
import LoadingIcons from "react-loading-icons";
import Styles from "./index.module.scss";

export type PlayConfigFooterProps = {
  activeTab: "playStrategy" | "configure";
  configStep: 0 | 1 | 2;
  mode: "edit" | "create";
  hasChanges: boolean;
  isRecommended: boolean;
  isInstanceIsActive: boolean;
  isSaving: boolean;
  autoSaveStatus: "idle" | "saving" | "saved";
  isLoadingConfig: boolean;
  onBack: () => void;
  onSave: () => Promise<{ error: unknown }>;
  onNext: () => void;
};

const PlayConfigFooter: React.FC<PlayConfigFooterProps> = ({
  activeTab,
  configStep,
  mode,
  hasChanges,
  isRecommended,
  isInstanceIsActive,
  isSaving,
  autoSaveStatus,
  isLoadingConfig,
  onBack,
  onSave,
  onNext,
}) => {
  const rootClassName = Styles.playConfigFooter;
  const contentClassName = Styles.playConfigFooterContent;

  const showSaveButton = activeTab === "configure" && (mode === "edit" || (mode === "create" && configStep === 2));

  const saveButtonClassName = [
    Styles.playConfigFooterSaveButton,
    hasChanges || isRecommended ? Styles.playConfigFooterSaveButtonActive : Styles.playConfigFooterSaveButtonInactive,
  ]
    .filter(Boolean)
    .join(" ");

  const getSaveButtonLabel = () => {
    if (isSaving) {
      return mode === "create" ? "Creating..." : isRecommended ? "Activating..." : "Saving...";
    }
    return mode === "create" ? "Create Instance" : isRecommended && !isInstanceIsActive ? "Activate" : "Save Changes";
  };

  const getNextButtonLabel = () => {
    if (activeTab === "playStrategy") {
      return mode === "edit" ? "Configure" : "Start Setup";
    }
    return "Save & Next";
  };

  const handleSaveClick = async () => {
    await onSave();
  };

  return (
    <div className={rootClassName}>
      <div className={contentClassName}>
        {activeTab === "configure" && (
          <button
            type="button"
            className={Styles.playConfigFooterPreviousButton}
            onClick={onBack}
            style={{ gap: "6px", display: "flex", alignItems: "center" }}
          >
            <ChevronLeft size={18} />
            {configStep === 0 ? "View Play Strategy" : "Previous step"}
          </button>
        )}

        {showSaveButton && (
          <div className={Styles.playConfigFooterSaveArea}>
            {(autoSaveStatus === "saving" || autoSaveStatus === "saved") && !isSaving && (
              <div className={Styles.playConfigFooterStatus}>
                {autoSaveStatus === "saving" && (
                  <>
                    <LoadingIcons.Oval height="14px" width="14px" stroke="currentColor" strokeWidth={4} />
                    <span className={Styles.playConfigFooterStatusText}>Saving...</span>
                  </>
                )}
                {autoSaveStatus === "saved" && (
                  <>
                    <Check size={14} strokeWidth={2.5} className={Styles.playConfigFooterStatusIcon} />
                    <span className={Styles.playConfigFooterStatusText}>Draft saved</span>
                  </>
                )}
              </div>
            )}
            <button
              type="button"
              className={saveButtonClassName}
              onClick={handleSaveClick}
              disabled={isSaving || isLoadingConfig || (!hasChanges && !isRecommended)}
              style={{ gap: "8px", display: "flex", alignItems: "center" }}
            >
              {isSaving ? (
                <>
                  <LoadingIcons.Oval height="16px" width="16px" stroke="currentColor" strokeWidth={4} />
                  <span>{getSaveButtonLabel()}</span>
                </>
              ) : (
                <>
                  {mode === "create" ? (
                    <Plus size={18} strokeWidth={2.5} />
                  ) : isRecommended && !isInstanceIsActive ? (
                    <Zap size={18} fill="currentColor" strokeWidth={2} />
                  ) : (
                    <Check size={18} strokeWidth={2.5} />
                  )}
                  <span>{getSaveButtonLabel()}</span>
                </>
              )}
            </button>
          </div>
        )}

        {(activeTab === "playStrategy" || configStep < 2) && (
          <button
            type="button"
            className={Styles.playConfigFooterNextButton}
            onClick={onNext}
            style={{ gap: "8px", display: "flex", alignItems: "center" }}
          >
            {getNextButtonLabel()}
            <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
};

export default PlayConfigFooter;
