import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Info, X } from "lucide-react";
import { useFetchTeamQuery } from "@app/services/api/backend/company";
import {
  BillingData,
  useFetchBillingDataQuery,
  useUpdateBillingDataMutation,
  useUpdateRecipientEmailsMutation,
} from "@app/services/api/backend/billing";
import { useFetchActivePlanQuery } from "@app/services/api/backend/plan";
import { useAppSelector } from "@app/store";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import SubscriptionCard from "@app/components/SubscriptionCard";
import BillingAddressForm from "@app/components/BillingAddressForm";
import PaymentMethodsList from "@app/components/PaymentMethodsList";
import BillingDateNudge from "@app/components/BillingDateNudge";
import InfoIcon from "@app/components/InfoIcon";
import EnhancedErrorBoundary from "@app/components/EnhancedErrorBoundary";
import { useFetchPaymentMethodsQuery } from "@app/services/api/backend/credits";
import Styles from "./index.module.scss";
import CreditIcon from "@/app/assets/icons/new/credit-icon.svg";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage, hasStatus } from "@utils/error";

const BillingSettings = () => {
  const navigate = useNavigate();
  const [billingEmail, setBillingEmail] = useState("");
  const [additionalEmails, setAdditionalEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [showEmailInput, setShowEmailInput] = useState(false);

  // API hooks
  const { data: billingData, isLoading: isBillingDataLoading } = useFetchBillingDataQuery();
  const [updateBillingData, { isLoading: updateLoading }] = useUpdateBillingDataMutation();
  const [updateRecipientEmails, { isLoading: updateEmailsLoading }] = useUpdateRecipientEmailsMutation();

  // Fetch active plan data
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: planData, isLoading: planLoading } = useFetchActivePlanQuery({
    companyId: activeCompany?.id,
  });

  // Fetch payment methods to determine if nudge should be shown
  const { data: paymentMethods = [] } = useFetchPaymentMethodsQuery();

  // Fetch team data for avatar display
  const { data: teamMembers = [] } = useFetchTeamQuery(activeCompany);

  // Update local state when billing data is fetched
  useEffect(() => {
    if (billingData) {
      setAdditionalEmails(billingData.recepient_emails || []);
      setBillingEmail(billingData.billing_email || "");
    }
  }, [billingData]);

  // Handle form submission with enhanced error handling
  const handleUpdateBilling = async (data: Partial<BillingData>) => {
    try {
      await updateBillingData(data).unwrap();

      // Show success toast
      showToast.success(
        "Your billing address and tax information have been updated successfully.",
        "Billing Settings Saved"
      );
    } catch (error: unknown) {
      console.error("Failed to update billing data:", error);

      let errorMessage =
        getErrorMessage(error) ?? "There was an error updating your billing settings. Please try again.";
      let errorTitle = "Update Failed";

      if (hasStatus(error) && typeof error.status === "number") {
        const s = error.status;
        if (s === 401) {
          errorMessage = "Your session has expired. Please log in again.";
          errorTitle = "Authentication Required";
        } else if (s === 403) {
          errorMessage = "You don't have permission to update billing settings.";
          errorTitle = "Access Denied";
        } else if (s === 422) {
          errorMessage = "Please check your input and ensure all required fields are filled correctly.";
          errorTitle = "Invalid Data";
        } else if (s >= 500) {
          errorMessage = "Our servers are experiencing issues. Please try again in a few minutes.";
          errorTitle = "Server Error";
        }
      }

      showToast.error(errorMessage, errorTitle);
    }
  };

  // Handle email recipient updates with enhanced error handling
  const handleUpdateEmails = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateRecipientEmails({
        recepient_emails: additionalEmails,
        billing_email: billingEmail,
      }).unwrap();

      // Show success toast
      showToast.success("Your email recipients have been updated successfully.", "Email Settings Saved");
    } catch (error: unknown) {
      console.error("Failed to update recipient emails:", error);

      let errorMessage = getErrorMessage(error) ?? "There was an error updating your email settings. Please try again.";
      let errorTitle = "Update Failed";

      if (hasStatus(error) && typeof error.status === "number") {
        const s = error.status;
        if (s === 401) {
          errorMessage = "Your session has expired. Please log in again.";
          errorTitle = "Authentication Required";
        } else if (s === 422) {
          errorMessage = "Please check that all email addresses are valid.";
          errorTitle = "Invalid Email Format";
        } else if (s >= 500) {
          errorMessage = "Our servers are experiencing issues. Please try again in a few minutes.";
          errorTitle = "Server Error";
        }
      }

      showToast.error(errorMessage, errorTitle);
    }
  };

  const handleAddEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (newEmail && emailRegex.test(newEmail) && !additionalEmails.includes(newEmail)) {
      setAdditionalEmails([...additionalEmails, newEmail]);
      setNewEmail("");
      setShowEmailInput(false);
    }
  };

  const handleRemoveEmail = (emailToRemove: string) => {
    setAdditionalEmails(additionalEmails.filter((email) => email !== emailToRemove));
  };

  const isEmailFormChanged = (() => {
    const originalEmails = billingData?.recepient_emails || [];
    const originalBillingEmail = billingData?.billing_email || "";
    return (
      JSON.stringify([...additionalEmails].sort()) !== JSON.stringify([...originalEmails].sort()) ||
      billingEmail !== originalBillingEmail
    );
  })();

  // Navigation handlers
  const handleUpgradePlan = () => navigate("/dashboard/pricing");
  const handleGetMoreCredits = () => navigate("/dashboard/purchase-credits");

  // Calculate days until billing
  const calculateDaysUntilBilling = (endDate: string) => {
    const today = new Date();
    const billingDate = new Date(endDate);
    const timeDiff = billingDate.getTime() - today.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24));
  };

  // Helper function to handle adding payment method from nudges
  const handleAddPaymentMethodFromNudge = () => window.location.reload();

  // Calculate total plan credits from plan data
  const { totalPlanCredits, basePlanCredits, extraCredits } = (() => {
    if (!planData) return { totalPlanCredits: 0, basePlanCredits: 0, extraCredits: 0 };

    // Get base credits from features
    const baseCredits = planData.features.find((f) => f.type === "credits")?.limit || 0;

    // Add extra credits from active add-ons
    const extraCreds = planData.add_ons
      .filter((addon) => addon.feature === "credits" && addon.status !== "expired")
      .reduce((total, addon) => total + addon.extra_limit, 0);

    return {
      totalPlanCredits: baseCredits + extraCreds,
      basePlanCredits: baseCredits,
      extraCredits: extraCreds,
    };
  })();

  // Get max users from plan data
  const maxUsers = planData?.features.find((f) => f.type === "users")?.limit || 1;

  // Helper function to format price with currency
  const formatPlanPrice = (cost: number, currency: string) => {
    const formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return formatter.format(cost);
  };

  // SubscriptionCard props (plain object — avoid nested IIFE that produced a function instead of props)
  const subscriptionCardProps = {
    plan: planData?.type ? planData.type.charAt(0).toUpperCase() + planData.type.slice(1) : "Free",
    onTrial: planData?.is_trail_plan || false,
    planExpiryDate: planData?.end_date || undefined,
    credits: planData?.remaining_credits || 0,
    totalPlanCredits,
    basePlanCredits,
    extraCredits,
    addOn: planData?.add_ons || [],
    price: planData?.cost && planData?.currency ? formatPlanPrice(planData.cost, planData.currency) : "$0.00",
    teamMembers,
    maxUsers,
    onUpgrade: handleUpgradePlan,
  };

  const billingAddressFormKey = JSON.stringify({
    name: billingData?.name || "",
    addressLine1: billingData?.address_line_1 || "",
    addressLine2: billingData?.address_line_2 || "",
    city: billingData?.city || "",
    state: billingData?.state || "",
    postalCode: billingData?.postal_code || "",
    country: billingData?.country || "",
    taxId: billingData?.tax_id || "",
  });

  return (
    <EnhancedErrorBoundary>
      <div className={Styles.billingSettings}>
        {planData?.end_date && (
          <div className={Styles.nudgeAtTop}>
            <BillingDateNudge
              nextBillingDate={planData.end_date}
              daysUntilBilling={calculateDaysUntilBilling(planData.end_date)}
              hasPaymentMethod={paymentMethods.length > 0}
              planType={planData.type}
              onAddPaymentMethod={handleAddPaymentMethodFromNudge}
            />
          </div>
        )}

        <div className={Styles.billingSettingsInner}>
          <div className={Styles.pageHeader}>
            <h1>Billing Details</h1>
            <p>Manage your billing information, payment methods, and subscription details.</p>
          </div>

          {/* Subscription Plan Section */}
          <div className={Styles.settingsSection}>
            <div className={Styles.sectionCard}>
              <div className={Styles.sectionInfo}>
                <div className={Styles.sectionHeader}>
                  <h3 className={Styles.sectionTitle}>Subscription Plan</h3>
                  <p className={Styles.sectionDescription}>
                    Each organization has it's own subscription plan, billing cycle, payment methods and usage quotas.
                  </p>
                </div>
              </div>
              <div className={Styles.sectionContent}>
                <SubscriptionCard {...subscriptionCardProps} />
              </div>
            </div>
          </div>

          {/* Cost Control Section
      <div className={Styles.settingsSection}>
        <div className={Styles.sectionCard}>
          <div className={Styles.sectionInfo}>
            <div className={Styles.sectionHeader}>
              <h3 className={Styles.sectionTitle}>Cost Control</h3>
              <p className={Styles.sectionDescription}>
                <span>Allow scaling beyond your plan's </span>
                <a href="#" className={Styles.link}>
                  included quota
                </a>
                <span>.</span>
              </p>
            </div>
            <div className={Styles.moreInfo}>
              <p>More information</p>
              <div className={Styles.externalLink}>
                <a
                  href="https://supabase.com/docs/guides/platform/cost-control#spend-cap"
                  target="_blank"
                  rel="noreferrer"
                >
                  <div className={Styles.linkContent}>
                    <p>Spend cap</p>
                    <ExternalLink size={16} />
                  </div>
                </a>
              </div>
            </div>
          </div>
          <div className={Styles.sectionContent}>
            <div className={Styles.costControlCard}>
              <p className={Styles.costControlDescription}>
                If you need to go beyond the included quota, simply switch off your spend cap to pay for additional
                usage.
              </p>
              <div className={Styles.spendCapInfo}>
                <div className={Styles.spendCapImage}>
                  <img
                    src="https://supabase.com/dashboard/_next/image?url=%2Fdashboard%2Fimg%2Fspend-cap-on.png%3Fv%3D3&w=256&q=75"
                    alt="Spend Cap"
                    width={160}
                    height={96}
                    className={Styles.spendCapImg}
                  />
                </div>
                <div className={Styles.spendCapDetails}>
                  <p className={Styles.spendCapStatus}>
                    <span>Spend cap is </span>
                    <span>enabled</span>
                  </p>
                  <p className={Styles.spendCapExplanation}>
                    You won't be charged any extra for usage. However, your projects could become unresponsive or enter
                    read only mode if you exceed the included quota.
                  </p>
                  <button className={Styles.secondaryBtn}>Change spend cap</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div> */}

          {/* Past Invoices Section */}
          {/* <div className={Styles.settingsSection}>
        <div className={Styles.sectionCard}>
          <div className={Styles.sectionInfo}>
            <div className={Styles.sectionHeader}>
              <h3 className={Styles.sectionTitle}>Past Invoices</h3>
              <p className={Styles.sectionDescription}>
                You get an invoice every time you change your plan or when your monthly billing cycle resets.
              </p>
            </div>
          </div>
          <div className={Styles.sectionContent}>
            <div className={Styles.invoicesTable}>
              <table className={Styles.table}>
                <thead className={Styles.tableHeader}>
                  <tr>
                    <th className={Styles.tableHeaderCell}></th>
                    <th className={Styles.tableHeaderCell}>Date</th>
                    <th className={Styles.tableHeaderCell}>Amount</th>
                    <th className={Styles.tableHeaderCell}>Invoice number</th>
                    <th className={Styles.tableHeaderCell}>Status</th>
                    <th className={Styles.tableHeaderCell}></th>
                  </tr>
                </thead>
                <tbody>
                  <tr className={Styles.tableRow}>
                    <td className={Styles.tableCell}>
                      <FileText size={24} />
                    </td>
                    <td className={Styles.tableCell}>
                      <p>Jul 27, 2025</p>
                    </td>
                    <td className={Styles.tableCell}>
                      <p>$0.00</p>
                    </td>
                    <td className={Styles.tableCell}>
                      <p>ISDCXZ-00001</p>
                    </td>
                    <td className={Styles.tableCell}>
                      <div className={Styles.statusBadge}>
                        <div className={Styles.paidBadge}>Paid</div>
                      </div>
                    </td>
                    <td className={Styles.tableCell}>
                      <div className={Styles.actions}>
                        <button className={Styles.iconBtn} title="Download">
                          <Download size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr className={Styles.tableFooter}>
                    <td colSpan={6} className={Styles.tableFooterCell}>
                      <div className={Styles.pagination}>
                        <p className={Styles.paginationInfo}>Showing 1 to 1 out of 1 invoices</p>
                        <div className={Styles.paginationControls}>
                          <button className={Styles.paginationBtn} disabled>
                            <ChevronLeft size={24} />
                          </button>
                          <button className={Styles.paginationBtn} disabled>
                            <ChevronRight size={24} />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div> */}

          {/* Payment Methods Section */}
          <div className={Styles.settingsSection}>
            <div className={Styles.sectionCard}>
              <div className={Styles.sectionInfo}>
                <div className={Styles.sectionHeader}>
                  <div className={Styles.sectionTitleWithIndicator}>
                    <h3 className={Styles.sectionTitle}>Payment Methods</h3>
                    {paymentMethods.length === 0 && (
                      <InfoIcon
                        header="Add payment method"
                        description="Enable auto-billing for seamless renewals"
                        placement="top"
                        size={18}
                        className={Styles.paymentMethodIndicator}
                      />
                    )}
                  </div>
                  <p className={Styles.sectionDescription}>
                    Manage your payment methods for subscription billing and mandate payments.
                  </p>
                </div>
              </div>
              <div className={Styles.sectionContent}>
                <PaymentMethodsList />
              </div>
            </div>
          </div>

          {/* Credit Balance Section */}
          <div className={Styles.settingsSection}>
            <div className={Styles.sectionCard}>
              <div className={Styles.sectionInfo}>
                <div className={Styles.sectionHeader}>
                  <h3 className={Styles.sectionTitle}>Add On Credits</h3>
                  <p className={Styles.sectionDescription}>
                    Unused add-on credits will roll over to next month's balance, up to your rollover limit.
                  </p>
                </div>
              </div>
              <div className={Styles.sectionContent}>
                <div className={Styles.creditCard}>
                  <div className={Styles.creditCardContent}>
                    <div className={Styles.creditBalance}>
                      <span className={Styles.balanceLabel}>Balance</span>
                      <div className={Styles.balanceAmount}>
                        <img src={CreditIcon} alt="credits" />
                        <h1 className={Styles.amount}>{planLoading ? "..." : planData?.remaining_credits || 0}</h1>
                      </div>
                    </div>
                  </div>
                  <div className={Styles.creditCardFooter}>
                    <div className={Styles.creditCardActions}>
                      <button className={Styles.primaryBtn} onClick={handleGetMoreCredits}>
                        Get More
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Email Recipient Section */}
          <div className={Styles.settingsSection}>
            <div className={Styles.sectionCard}>
              <div className={Styles.sectionInfo}>
                <div className={Styles.sectionHeader}>
                  <h3 className={Styles.sectionTitle}>Email Recipient</h3>
                  <p className={Styles.sectionDescription}>All billing correspondence will go to this email</p>
                </div>
              </div>
              <div className={Styles.sectionContent}>
                <form className={Styles.emailForm} onSubmit={handleUpdateEmails}>
                  <div className={Styles.formCard}>
                    <div className={Styles.formContent}>
                      <div className={Styles.formField}>
                        <label className={Styles.fieldLabel}>Email address</label>
                        <input
                          type="email"
                          value={billingEmail}
                          onChange={(e) => setBillingEmail(e.target.value)}
                          className={Styles.input}
                          placeholder="Email"
                        />
                      </div>
                      <div className={Styles.formField}>
                        <label className={Styles.fieldLabel}>
                          <div className={Styles.labelWithIcon}>
                            <span>Additional emails</span>
                            <button type="button" className={Styles.infoBtn}>
                              <Info size={16} />
                            </button>
                          </div>
                        </label>
                        <div className={Styles.multiSelect}>
                          {additionalEmails.length > 0 && (
                            <div className={Styles.emailTags}>
                              {additionalEmails.map((email, index) => (
                                <div key={index} className={Styles.emailTag}>
                                  <span>{email}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveEmail(email)}
                                    className={Styles.removeEmailBtn}
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          {showEmailInput ? (
                            <div className={Styles.emailInputContainer}>
                              <input
                                type="email"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                onKeyPress={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleAddEmail();
                                  }
                                }}
                                className={Styles.emailInput}
                                placeholder="Enter email address"
                                autoFocus
                              />
                              <div className={Styles.emailInputActions}>
                                <button
                                  type="button"
                                  onClick={handleAddEmail}
                                  className={Styles.addEmailBtn}
                                  disabled={!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)}
                                >
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowEmailInput(false);
                                    setNewEmail("");
                                  }}
                                  className={Styles.cancelEmailBtn}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className={Styles.multiSelectBtn}
                              onClick={() => setShowEmailInput(true)}
                            >
                              <div className={Styles.multiSelectContent}>
                                <span className={Styles.placeholder}>Add additional recipients</span>
                              </div>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className={Styles.formFooter}>
                      <div className={Styles.formActions}>
                        <button
                          type="button"
                          className={Styles.cancelBtn}
                          disabled={!isEmailFormChanged}
                          onClick={() => {
                            setAdditionalEmails(billingData?.recepient_emails || []);
                            setBillingEmail(billingData?.billing_email || "");
                            setShowEmailInput(false);
                            setNewEmail("");
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className={Styles.saveBtn}
                          disabled={!isEmailFormChanged || updateEmailsLoading}
                        >
                          {updateEmailsLoading ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Billing Address Section */}
          <div className={Styles.settingsSection}>
            <div className={Styles.sectionCard}>
              <div className={Styles.sectionInfo}>
                <div className={Styles.sectionHeader}>
                  <h3 className={Styles.sectionTitle}>Billing Address & Tax ID</h3>
                  <p className={Styles.sectionDescription}>
                    This will be reflected in every upcoming invoice, past invoices are not affected
                  </p>
                </div>
              </div>
              <div className={Styles.sectionContent}>
                <div className={Styles.addressCard}>
                  {!isBillingDataLoading && (
                    <BillingAddressForm
                      key={billingAddressFormKey}
                      initialData={billingData}
                      onSubmit={handleUpdateBilling}
                      isLoading={updateLoading}
                      submitButtonText="Save"
                      cancelButtonText="Cancel"
                      showTaxIdField={true}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </EnhancedErrorBoundary>
  );
};

export default BillingSettings;
