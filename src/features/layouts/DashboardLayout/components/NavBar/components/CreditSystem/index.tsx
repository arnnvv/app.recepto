import CreditIcon from "@/app/assets/icons/new/credit-icon.svg";
import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import { useRef, useState } from "react";
import LoadingIcons from "react-loading-icons";
import { useAppDispatch, useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useAddCreditsMutation, useFetchActiveCreditsQuery, useUpdateCreditsMutation } from "@services/api";
import { useFetchActivePlanQuery } from "@services/api/backend/plan";
import Lottie from "lottie-react";
import doneAnimation from "@assets/animations/done.json";
import { selectCreditModalState, setCreditModalState } from "@store/slices/credit";
import { Link, useNavigate } from "react-router-dom";
import { History, ExternalLink, Plus } from "lucide-react";

const CreditSystem = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);
  const isSuperAdmin = useAppSelector((state) => state.superadmin.is_superadmin);
  const creditModalState = useAppSelector(selectCreditModalState);
  const creditAmount = useRef(0);
  const [creditValidity, setCredityValidity] = useState<number | undefined>(14);

  const [updateCredit, { isLoading: isCreditUpdateLoading }] = useUpdateCreditsMutation();
  const [addCredit, { isLoading: isAddCreditLoading }] = useAddCreditsMutation();

  const { data: activeCompanyCredits } = useFetchActiveCreditsQuery(
    {
      companyId: activeCompany?.id,
    },
    { skip: !activeCompany?.id }
  );
  // Fetch plan data to get total credits
  const { data: planData } = useFetchActivePlanQuery({
    companyId: activeCompany?.id,
  });

  // Get current credits from plan data instead of company
  const creditCount = planData?.remaining_credits ?? activeCompanyCredits?.total_balance ?? 0;

  // Calculate total plan credits from plan data
  const totalPlanCredits =
    planData?.features?.find((f) => f.type === "credits")?.limit || (activeCompanyCredits?.total_balance ?? 0);

  // Get plan period - for now defaulting to "Month" but can be enhanced based on API
  const planPeriod = "Month";

  // Calculate progress percentage for visual indicator
  const progressPercentage = totalPlanCredits > 0 ? (creditCount / totalPlanCredits) * 100 : 0;

  const [isInvalidCredit, setIsInvalidCredit] = useState(creditAmount.current <= 0);
  const [isInvalidValidity, setIsInvalidValidity] = useState((creditValidity ?? 0) <= 0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [hideTimeout, setHideTimeout] = useState<NodeJS.Timeout | null>(null);
  const handleAddCredits = async () => {
    if (creditModalState === "add") {
      if (!isSuperAdmin) {
        navigate("/dashboard/pricing");
        dispatch(setCreditModalState("close"));
      }
      if (creditAmount.current > 0) {
        if (isSuperAdmin && activeCompany?.id) {
          await addCredit({
            companyId: activeCompany?.id,
            credits: creditAmount.current,
            validity: creditValidity,
          }).unwrap();
        } else {
          await updateCredit({
            credits: creditAmount.current,
          });
        }
        creditAmount.current = 0;
        dispatch(setCreditModalState("done"));
      } else {
        console.log("Please enter a valid number of credits");
      }
    } else {
      dispatch(setCreditModalState("close"));
    }
  };

  const handleCreditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value === "") {
      creditAmount.current = 0;
      setIsInvalidCredit(true);
    } else {
      creditAmount.current = parseInt(e.target.value);
      if (creditAmount.current <= 0) {
        setIsInvalidCredit(true);
      } else {
        setIsInvalidCredit(false);
      }
    }
  };

  const handleCreditValidityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value === "") {
      setCredityValidity(undefined);
      setIsInvalidCredit(true);
    } else {
      setCredityValidity(parseInt(e.target.value));
      if (creditValidity && creditValidity <= 0) {
        setIsInvalidValidity(true);
      } else {
        setIsInvalidValidity(false);
      }
    }
  };

  const handleGetMoreClick = () => {
    if (isSuperAdmin) {
      dispatch(setCreditModalState("add"));
    } else {
      navigate("/dashboard/pricing");
    }
  };

  const handleMouseEnter = () => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      setHideTimeout(null);
    }
    setShowDropdown(true);
  };

  const handleMouseLeave = () => {
    const timeout = setTimeout(() => {
      setShowDropdown(false);
    }, 300); // 300ms delay
    setHideTimeout(timeout);
  };

  return (
    <div className={Styles.creditSystemContainer}>
      <div className={Styles.creditSystem} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
        <div className={Styles.creditIconContainer}>
          <img className={Styles.creditSystemIcon} src={CreditIcon} alt="credits" />
          {totalPlanCredits > 0 && (
            <svg className={Styles.circularProgress} viewBox="0 0 42 42">
              <circle
                className={Styles.progressBackground}
                cx="21"
                cy="21"
                r="18"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="3"
              />
              <circle
                className={Styles.progressCircle}
                cx="21"
                cy="21"
                r="18"
                fill="none"
                stroke="#10b981"
                strokeWidth="3"
                strokeDasharray="113"
                strokeDashoffset={progressPercentage >= 100 ? 0 : 113 - (progressPercentage / 100) * 113}
                transform="rotate(-90 21 21)"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>

        <div className={Styles.creditSystemDetails}>
          <div className={Styles.creditSystemDetailsTitle}>
            <span className={Styles.creditCount}>{creditCount}</span>
            {totalPlanCredits > 0 && (
              <>
                <span className={Styles.separator}>/</span>
                <span className={Styles.totalCredits}>{totalPlanCredits}</span>
              </>
            )}
            <span className={Styles.planPeriod}>{planPeriod}</span>
          </div>
        </div>
      </div>
      <button className={Styles.creditSystemCredits} onClick={handleGetMoreClick}>
        <span className={Styles.creditSystemCreditsText}>{isSuperAdmin ? "Add Credits" : "Upgrade"}</span>
      </button>

      {/* Hover Dropdown */}
      {showDropdown && (
        <div className={Styles.creditDropdown} onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
          <div className={Styles.creditDropdownHeader}>
            <div className={Styles.workspaceInfo}>
              <div className={Styles.workspaceAvatar}>
                <Avatar
                  name={activeCompany?.name || "Your Workspace"}
                  src={activeCompany?.photo_url}
                  size="md"
                  className={Styles.workspaceLogo}
                />
              </div>
              <p className={Styles.workspaceName}>{activeCompany?.name || "Your Workspace"}</p>
            </div>
            <div className={Styles.creditUsageInfo}>
              <div className={Styles.creditUsageText}>
                <p className={Styles.creditAvailable}>
                  {creditCount} available / {totalPlanCredits || 100}
                </p>
                <div className={Styles.progressBarContainer}>
                  <div
                    className={Styles.progressBarFilled}
                    style={{ width: `${Math.min(progressPercentage, 100)}%` }}
                  ></div>
                  <div
                    className={Styles.progressBarRemaining}
                    style={{ width: `${Math.max(100 - progressPercentage, 0)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Warning Alert */}
          {creditCount > totalPlanCredits && (
            <div className={Styles.creditAlert} role="alert">
              <div className={Styles.alertContent}>
                <ExternalLink className={Styles.alertIcon} size={16} />
                <div className={Styles.alertText}>
                  <p className={Styles.alertMessage}>
                    You're {creditCount - 2 * totalPlanCredits} credits over the rollover limit - use them before your
                    plan renews.
                  </p>
                  <a href="https://www.recepto.ai/faqs" target="_blank" rel="noreferrer" className={Styles.alertLink}>
                    Learn more about credit rollover.
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className={Styles.dropdownActions}>
            <button type="button" className={Styles.actionButton} onClick={() => navigate("/settings/billing")}>
              <p className={Styles.actionButtonText}>Edit plan & billing settings</p>
            </button>
            <Link to="/settings/usage" className={Styles.actionButton}>
              <History className={Styles.actionButtonIcon} size={16} />
              <p className={Styles.actionButtonText}>Credit usage</p>
            </Link>
          </div>
        </div>
      )}

      {/* Only show modal for super admin */}
      {isSuperAdmin && creditModalState !== "close" && (
        <Dialog open={true} onOpenChange={(open) => !open && dispatch(setCreditModalState("close"))}>
          <DialogContent className={Styles.creditModalContent}>
            <DialogHeader>
              {creditModalState === "add" && (
                <DialogTitle icon={<img className={Styles.creditModalHeaderIcon} src={CreditIcon} alt="credits" />}>
                  Add more credits
                </DialogTitle>
              )}
            </DialogHeader>
            <DialogBody className={Styles.creditModalBody}>
              {creditModalState === "add" ? (
                <>
                  <div className={Styles.creditModalContentEntryContainer}>
                    <div className={Styles.creditModalContentEntry}>
                      <div className={Styles.creditModalContentEntryTitle}>Company</div>
                      <div className={Styles.creditModalContentEntryValue}>{activeCompany?.name}</div>
                    </div>
                    <div className={Styles.creditModalContentEntry}>
                      <div className={Styles.creditModalContentEntryTitle}>Available credits</div>
                      <div className={Styles.creditModalContentEntryValue}>{creditCount}</div>
                    </div>
                  </div>
                  {isSuperAdmin && (
                    <div className={Styles.creditModalContentAddition}>
                      <div className={Styles.creditModalContentAdditionTitle}>Credits needed</div>
                      <input
                        className={Styles.creditModalContentAdditionInput}
                        type="number"
                        onChange={handleCreditChange}
                      />
                    </div>
                  )}
                  {isSuperAdmin && (
                    <div className={Styles.creditModalContentAddition}>
                      <div className={Styles.creditModalContentAdditionTitle}>Validity (in days)</div>
                      <input
                        className={Styles.creditModalContentAdditionInput}
                        type="number"
                        name="validity"
                        value={creditValidity}
                        onChange={handleCreditValidityChange}
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <Lottie size={250} style={{ height: "250px", width: "100%" }} animationData={doneAnimation} />
                  <div className={Styles.creditModalContentDone}>
                    <div className={Styles.creditModalContentDoneTitle}>
                      {isSuperAdmin ? "Credits Added for  the company" : "We've received your credit purchase request"}
                    </div>
                    <div className={Styles.creditModalContentDoneDescription}>
                      {isSuperAdmin
                        ? "We've informed the users through email."
                        : "Our team will get back to you within 24 hours with custom pricing options."}
                    </div>
                  </div>
                </>
              )}
            </DialogBody>
            <DialogFooter className={Styles.creditModalContentAdditionFooter}>
              <Link
                className={Styles.creditModalContentAdditionButton + " " + Styles.history}
                to={"/settings/usage"}
                onClick={() => {
                  dispatch(setCreditModalState("close"));
                }}
              >
                <History strokeWidth={2} size={18} /> View History
              </Link>
              <button
                type="submit"
                className={Styles.creditModalContentAdditionButton + " " + Styles.addNowButton}
                onClick={handleAddCredits}
                disabled={isInvalidCredit && isInvalidValidity}
              >
                {creditModalState === "add" && <Plus strokeWidth={2} size={18} />}
                {creditModalState === "add" ? (isSuperAdmin ? "Add Credits" : "Purchase Credits") : "Done"}
                {(isCreditUpdateLoading || isAddCreditLoading) && (
                  <LoadingIcons.TailSpin
                    className={Styles.creditModalContentAdditionButtonLoader}
                    stroke="#fff"
                    strokeWidth={3}
                    width={20}
                    height={20}
                  />
                )}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default CreditSystem;
