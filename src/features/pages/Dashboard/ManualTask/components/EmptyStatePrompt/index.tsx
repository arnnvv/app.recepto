import { Calendar, Phone } from "lucide-react";
import Button from "@app/components/Button";
import CalendarBookingModal from "@components/CalendarBookingModal";
import { useBookMeeting } from "@hooks/use-book-meeting";
import { usePostHelpdeskMessageMutation } from "@services/api/backend/helpdesk";
import Styles from "./index.module.scss";

const CALENDLY_URL = "https://calendly.com/vibha-kamath-recepto/15min?embed_type=Inline";
const SLACK_MANUAL_TASK_MESSAGE =
  "Request a feature: Manual Task (Phone enrichment add-on) - user wants to book a meeting";

const EmptyStatePrompt = () => {
  const {
    showCalendar,
    handleBookMeeting: openCalendar,
    handleCloseCalendar,
    handleMeetingBooked,
    calendlyUrl,
  } = useBookMeeting({
    calendlyUrl: CALENDLY_URL,
  });
  const [postHelpdeskMessage] = usePostHelpdeskMessageMutation();

  const handleBookMeeting = () => {
    postHelpdeskMessage({ message: SLACK_MANUAL_TASK_MESSAGE });
    openCalendar();
  };

  return (
    <>
      <div className={Styles.emptyStatePrompt}>
        <div className={Styles.emptyStatePromptIconWrapper}>
          <Phone size={24} strokeWidth={2.5} />
        </div>

        <h2 className={Styles.emptyStatePromptTitle}>Manual Task Feature</h2>

        <p className={Styles.emptyStatePromptText}>
          Manual Tasks is available as an add-on. To enable it for your account, schedule a short call with our team.
        </p>

        <div className={Styles.emptyStatePromptAddonNotice}>
          This add-on is not enabled for your account. Schedule a call below to request access.
        </div>

        <div className={Styles.emptyStatePromptActions}>
          <Button variant="primary" onClick={handleBookMeeting} className={Styles.emptyStatePromptBookMeetingBtn}>
            <Calendar size={18} strokeWidth={2.5} />
            Schedule a call
          </Button>
        </div>
      </div>

      <CalendarBookingModal
        showCalendar={showCalendar}
        calendlyUrl={calendlyUrl}
        onClose={handleCloseCalendar}
        onMeetingBooked={handleMeetingBooked}
        title="Request Manual Tasks add-on"
        description="Book a short call with our team to learn about Manual Tasks and get the add-on enabled for your account."
        context="consultation"
      />
    </>
  );
};

export default EmptyStatePrompt;
