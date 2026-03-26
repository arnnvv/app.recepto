import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFetchUserQuery, useUpdateUserSubscriptionMutation } from "@services/api";
import GeneralWrapper from "./Sources/components/GeneralWrapper";

import LogoutConfirmation from "@features/layouts/DashboardLayout/components/LogoutConfirmation";
import { LogOut } from "lucide-react";
import Sources from "@features/layouts/DashboardLayout/components/RightSideBar/components/Sources";
import Switch from "@components/Switch";
import PersonalInfo from "./Sources/components/PersonalInfo";
import { useLogout } from "@hooks/logout";
import { formatString } from "@utils/pretty-functions";
import { UserOptInState } from "@app/types";
import { LeadTriggerFrequency, Platform } from "@utils/constants/enums";
import { Slider } from "@mui/material";
import Styles from "./index.module.scss";
import { useDebounce } from "@hooks/debounce";
import { track } from "@services/analytics/mixpanel";
import { ConfigurationEvent } from "@utils/constants/mixpanel-events";
import OptOutConfirmationDialog, { OptOutConfirmationDialogProps } from "@components/OptOut";

const Settings = () => {
  const navigate = useNavigate();
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const [showOptConfirmation, setShowOptConfirmation] = useState(false);
  const [optConfirmationData, setOptConfirmationData] = useState<OptOutConfirmationDialogProps["data"]>({
    platform: Platform.WHATSAPP,
    isOptIn: true,
  });

  const { logout } = useLogout();

  const [updateUserSubscription] = useUpdateUserSubscriptionMutation();
  const { data: user } = useFetchUserQuery();

  const [scoreThreshold, setScoreThreshold] = useState(user?.lead_trigger_optin_state?.min_score ?? 70);
  const handleLogoutClick = () => {
    track(ConfigurationEvent.LogoutClicked, {
      source: "settings_page",
    });

    setShowLogoutConfirmation(true);
  };

  const handleLogoutConfirm = () => {
    track(ConfigurationEvent.LogoutConfirmed, {
      source: "settings_page_confirmation",
    });

    logout();
  };

  const handleUserSubscription = async () => {
    const newSubscriptionState = !user?.is_email_subscribed;
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "daily_digest_emails",
      newValue: newSubscriptionState,
      source: "settings_page",
    });

    await updateUserSubscription({
      is_email_subscribed: newSubscriptionState,
    });
  };

  const handleLeadTriggerSubscription = async () => {
    const newSubscriptionState = !user?.lead_trigger_optin_state.subscribed;
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "score_based_notifications",
      newValue: newSubscriptionState,
      source: "settings_page",
    });

    await updateUserSubscription({
      email_trigger_optin: newSubscriptionState,
    });
  };

  const handleLeadTriggerFrequency = async (value: LeadTriggerFrequency) => {
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "notification_frequency",
      newValue: value,
      source: "settings_page",
    });

    await updateUserSubscription({
      email_trigger_optin_frequency: value,
    });
  };

  const handleLeadTriggerMinScore = async (value: number) => {
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "minimum_score_threshold",
      newValue: value,
      source: "settings_page",
    });

    await updateUserSubscription({
      lead_min_score: value,
    });
  };

  // debounce calls to the server for threshold score updates
  const debouncedHandleLeadTriggerMinScore = useDebounce(handleLeadTriggerMinScore, 500);

  const handleSliderChange = async (value: number) => {
    setScoreThreshold(value);
    debouncedHandleLeadTriggerMinScore(value);
  };

  return (
    <div className={Styles.settingsContainer}>
      <h2>Settings</h2>
      <p className={Styles.settingsDescription}>Manage your personal information, sources, and email notifications.</p>
      <div className={Styles.settingsSections}>
        <GeneralWrapper heading="Personal Information" className="personal-info-container">
          <PersonalInfo name={user?.name || ""} email={user?.email || ""} role={user?.role || ""} />
        </GeneralWrapper>
        <GeneralWrapper heading="Email Notification" className="email-notification-container">
          <div className={Styles.emailNotificationContainerConfiguration}>
            <div>
              <Switch checked={user?.is_email_subscribed} onChange={handleUserSubscription} className="email-toggle" />
            </div>
            <div className={Styles.emailNotificationContainerInfo}>
              <h1 className={Styles.subHeading}>Daily Digest Emails</h1>
              <p className={Styles.subHeadingDescription}>
                You will be notified the summary of the leads on daily basis.
              </p>
            </div>
          </div>
          <div className={Styles.emailNotificationContainerItem}>
            <div className={Styles.emailNotificationContainerConfiguration}>
              <div>
                <Switch
                  checked={user?.lead_trigger_optin_state?.subscribed}
                  onChange={handleLeadTriggerSubscription}
                  className="email-toggle"
                />
              </div>
              <div className={Styles.emailNotificationContainerInfo}>
                <h1 className={Styles.subHeading}>Score-based Notifications</h1>
                <p className={Styles.subHeadingDescription}>
                  Receive notifications for all the leads that match or exceed a certain score.
                </p>
              </div>
            </div>
            {user?.lead_trigger_optin_state?.subscribed && (
              <div className={Styles.emailNotificationContainerItemInfo}>
                <div className={Styles.emailNotificationContainerItemInfoHeader}>
                  <div className={Styles.emailNotificationContainerItemInfoHeaderTitle}>
                    Minimum Lead Score Threshold
                  </div>
                  <div className={Styles.emailNotificationContainerItemInfoHeaderValue}>{scoreThreshold}+</div>
                </div>
                <div className={Styles.emailNotificationContainerItemInfoSlider}>
                  <Slider
                    defaultValue={scoreThreshold}
                    sx={{
                      color: "#2859df",
                      "& .MuiSlider-root": {
                        padding: "0.5rem 0",
                      },
                      "& .MuiSlider-thumb": {
                        backgroundColor: "white",
                      },
                      "& .MuiSlider-rail": {
                        backgroundColor: "#2859df33",
                      },
                      "& .MuiSlider-valueLabel": {
                        backgroundColor: "#2859df",
                        borderRadius: "0.45rem",
                        fontSize: "1rem",
                        fontWeight: 700,
                        padding: "0.25rem 0.5rem",
                      },
                    }}
                    valueLabelDisplay="auto"
                    step={10}
                    marks
                    min={0}
                    max={100}
                    onChange={(_, value) => {
                      handleSliderChange(value as number);
                    }}
                  />
                  <div className={Styles.emailNotificationContainerItemInfoSliderMarks}>
                    {Array.from({ length: 12 }).map((_, index) =>
                      index % 2 === 0 ? (
                        <div className={Styles.emailNotificationContainerItemInfoSliderMarksLabel} key={index}>
                          <div className={Styles.emailNotificationContainerItemInfoSliderMarksLabelIndicator} />
                          <div className={Styles.emailNotificationContainerItemInfoSliderMarksLabelText}>
                            {index * 10}
                          </div>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
                <div className={Styles.emailNotificationContainerItemInfoFrequency}>
                  <div className={Styles.emailNotificationContainerItemInfoFrequencyTitle}>Frequency</div>
                  <div className={Styles.emailNotificationContainerItemInfoFrequencyDescription}>
                    Set your preferred frequency and time for receiving lead notifications.
                  </div>
                  <div className={Styles.emailNotificationContainerItemInfoFrequencyOptions}>
                    <div className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItem}>
                      <input
                        className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItemInput}
                        type="radio"
                        value={LeadTriggerFrequency.EVERY_THREE_HOURS}
                        name="frequency"
                        id="three_hours"
                        onChange={() => {
                          handleLeadTriggerFrequency(LeadTriggerFrequency.EVERY_THREE_HOURS);
                        }}
                        checked={user?.lead_trigger_optin_state?.frequency === LeadTriggerFrequency.EVERY_THREE_HOURS}
                      />
                      <label
                        className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItemLabel}
                        htmlFor="three_hours"
                      >
                        Once in 3 hours
                      </label>
                    </div>
                    <div className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItem}>
                      <input
                        className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItemInput}
                        type="radio"
                        value={LeadTriggerFrequency.EVERY_HOUR}
                        name="frequency"
                        id="one_hour"
                        onChange={() => {
                          handleLeadTriggerFrequency(LeadTriggerFrequency.EVERY_HOUR);
                        }}
                        checked={user?.lead_trigger_optin_state?.frequency === LeadTriggerFrequency.EVERY_HOUR}
                      />
                      <label
                        className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItemLabel}
                        htmlFor="one_hour"
                      >
                        Every Hour
                      </label>
                    </div>
                    <div className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItem}>
                      <input
                        className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItemInput}
                        type="radio"
                        value={LeadTriggerFrequency.REALTIME}
                        name="frequency"
                        id="real_time"
                        onChange={() => {
                          handleLeadTriggerFrequency(LeadTriggerFrequency.REALTIME);
                        }}
                        checked={user?.lead_trigger_optin_state?.frequency === LeadTriggerFrequency.REALTIME}
                      />
                      <label
                        className={Styles.emailNotificationContainerItemInfoFrequencyOptionsItemLabel}
                        htmlFor="real_time"
                      >
                        Real Time
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </GeneralWrapper>
        <GeneralWrapper heading="Your Sources">
          <Sources showHeading={false} />
        </GeneralWrapper>
        <GeneralWrapper heading="Opt out" className="optout-container">
          {(Object.keys(user?.optin_state || {}) as Array<keyof UserOptInState>).map((source) => {
            const optInState = user?.optin_state[source];
            const optNextState = optInState ? "Opt out" : "Opt in";
            const optStateTitle = optInState ? "Opt out of" : "Opt in to";
            const optMessage = optInState
              ? "You'll stop sharing leads wtih ReceptoNet"
              : "You'll share irrelevant leads with ReceptoNet";

            return (
              <div className={Styles.optoutContainerItem} key={source}>
                <div className={Styles.optoutContainerInfo}>
                  <h1 className={Styles.subHeading}>
                    {optStateTitle} {formatString(source)}
                  </h1>
                  <p className={Styles.subHeadingDescription}>{optMessage}</p>
                </div>

                <div
                  className={Styles.optoutContainerLink}
                  onClick={() => {
                    if (optInState) {
                      setOptConfirmationData({
                        platform: source,
                        isOptIn: false,
                      });
                      setShowOptConfirmation(true);
                    } else {
                      setOptConfirmationData({
                        platform: source,
                        isOptIn: true,
                      });
                      setShowOptConfirmation(true);
                    }
                  }}
                >
                  {optNextState}
                </div>
              </div>
            );
          })}
        </GeneralWrapper>
        <GeneralWrapper heading="Billing Details" className="billing-details-container">
          <div className={Styles.billingDetailsContainerInfo}>
            <h1 className={Styles.subHeading}>Manage billing and subscription</h1>
            <p className={Styles.subHeadingDescription}>
              View and manage your billing information, payment methods, and subscription details.
            </p>
          </div>
          <div className={Styles.billingDetailsContainerBtn} onClick={() => navigate("/dashboard/billing")}>
            View Billing Details
          </div>
        </GeneralWrapper>
        <GeneralWrapper heading="Logout" className="logout-container">
          <div className={Styles.logoutContainerInfo}>
            <h1 className={Styles.subHeading}>Logout the current session</h1>
            <p className={Styles.subHeadingDescription}>Sign out of your current session</p>
          </div>

          <div className={Styles.logoutContainerBtn} onClick={handleLogoutClick}>
            <LogOut color="#667085" size={16} strokeWidth={2} />
            Log out
          </div>
        </GeneralWrapper>
      </div>
      {showLogoutConfirmation && (
        <LogoutConfirmation onConfirm={handleLogoutConfirm} onCancel={() => setShowLogoutConfirmation(false)} />
      )}
      {showOptConfirmation && (
        <OptOutConfirmationDialog onClose={() => setShowOptConfirmation(false)} data={optConfirmationData} />
      )}
    </div>
  );
};
export default Settings;
