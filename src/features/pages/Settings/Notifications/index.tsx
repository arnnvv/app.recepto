import { useState } from "react";
import { useFetchUserQuery, useUpdateUserSubscriptionMutation } from "@services/api";
import Switch from "@components/Switch";
import { LeadTriggerFrequency } from "@utils/constants/enums";
import { Slider } from "@mui/material";
import { useDebounce } from "@hooks/debounce";
import { track } from "@services/analytics/mixpanel";
import { ConfigurationEvent } from "@utils/constants/mixpanel-events";
import Styles from "./index.module.scss";

const NotificationsSettings = () => {
  const [updateUserSubscription] = useUpdateUserSubscriptionMutation();
  const { data: user } = useFetchUserQuery();
  const [scoreThreshold, setScoreThreshold] = useState(user?.lead_trigger_optin_state?.min_score ?? 70);

  const handleUserSubscription = async () => {
    const newSubscriptionState = !user?.is_email_subscribed;
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "daily_digest_emails",
      newValue: newSubscriptionState,
      source: "settings_notifications_page",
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
      source: "settings_notifications_page",
    });

    await updateUserSubscription({
      email_trigger_optin: newSubscriptionState,
    });
  };

  const handleLeadTriggerFrequency = async (value: LeadTriggerFrequency) => {
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "notification_frequency",
      newValue: value,
      source: "settings_notifications_page",
    });

    await updateUserSubscription({
      email_trigger_optin_frequency: value,
    });
  };

  const handleLeadTriggerMinScore = async (value: number) => {
    track(ConfigurationEvent.NotificationSettingsChanged, {
      settingType: "minimum_score_threshold",
      newValue: value,
      source: "settings_notifications_page",
    });

    await updateUserSubscription({
      lead_min_score: value,
    });
  };

  const debouncedHandleLeadTriggerMinScore = useDebounce(handleLeadTriggerMinScore, 500);

  const handleSliderChange = async (value: number) => {
    setScoreThreshold(value);
    debouncedHandleLeadTriggerMinScore(value);
  };

  return (
    <div className={Styles.notificationsSettings}>
      <div className={Styles.pageHeader}>
        <h1>Email Notifications</h1>
        <p>Manage your email notification preferences and lead scoring settings.</p>
      </div>

      <div className={Styles.settingsSection}>
        <div className={Styles.sectionCard}>
          <div className={Styles.settingItem}>
            <div className={Styles.settingToggle}>
              <Switch checked={user?.is_email_subscribed} onChange={handleUserSubscription} />
            </div>
            <div className={Styles.settingInfo}>
              <h3>Daily Digest Emails</h3>
              <p>You will be notified with a summary of leads on a daily basis.</p>
            </div>
          </div>
        </div>

        <div className={Styles.sectionCard}>
          <div className={Styles.settingItem}>
            <div className={Styles.settingToggle}>
              <Switch checked={user?.lead_trigger_optin_state?.subscribed} onChange={handleLeadTriggerSubscription} />
            </div>
            <div className={Styles.settingInfo}>
              <h3>Score-based Notifications</h3>
              <p>Receive notifications for all leads that match or exceed a certain score.</p>
            </div>
          </div>

          {user?.lead_trigger_optin_state?.subscribed && (
            <div className={Styles.scoreSettings}>
              <div className={Styles.scoreHeader}>
                <div className={Styles.scoreTitle}>Minimum Lead Score Threshold</div>
                <div className={Styles.scoreValue}>{scoreThreshold}+</div>
              </div>

              <div className={Styles.sliderContainer}>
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
                <div className={Styles.sliderMarks}>
                  {Array.from({ length: 12 }).map((_, index) =>
                    index % 2 === 0 ? (
                      <div className={Styles.markLabel} key={index}>
                        <div className={Styles.markIndicator} />
                        <div className={Styles.markText}>{index * 10}</div>
                      </div>
                    ) : null
                  )}
                </div>
              </div>

              <div className={Styles.frequencySettings}>
                <div className={Styles.frequencyTitle}>Frequency</div>
                <div className={Styles.frequencyDescription}>
                  Set your preferred frequency for receiving lead notifications.
                </div>
                <div className={Styles.frequencyOptions}>
                  <div className={Styles.frequencyOption}>
                    <input
                      type="radio"
                      value={LeadTriggerFrequency.EVERY_THREE_HOURS}
                      name="frequency"
                      id="three_hours"
                      onChange={() => {
                        handleLeadTriggerFrequency(LeadTriggerFrequency.EVERY_THREE_HOURS);
                      }}
                      checked={user?.lead_trigger_optin_state?.frequency === LeadTriggerFrequency.EVERY_THREE_HOURS}
                    />
                    <label htmlFor="three_hours">Once in 3 hours</label>
                  </div>
                  <div className={Styles.frequencyOption}>
                    <input
                      type="radio"
                      value={LeadTriggerFrequency.EVERY_HOUR}
                      name="frequency"
                      id="one_hour"
                      onChange={() => {
                        handleLeadTriggerFrequency(LeadTriggerFrequency.EVERY_HOUR);
                      }}
                      checked={user?.lead_trigger_optin_state?.frequency === LeadTriggerFrequency.EVERY_HOUR}
                    />
                    <label htmlFor="one_hour">Every Hour</label>
                  </div>
                  <div className={Styles.frequencyOption}>
                    <input
                      type="radio"
                      value={LeadTriggerFrequency.REALTIME}
                      name="frequency"
                      id="real_time"
                      onChange={() => {
                        handleLeadTriggerFrequency(LeadTriggerFrequency.REALTIME);
                      }}
                      checked={user?.lead_trigger_optin_state?.frequency === LeadTriggerFrequency.REALTIME}
                    />
                    <label htmlFor="real_time">Real Time</label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsSettings;
