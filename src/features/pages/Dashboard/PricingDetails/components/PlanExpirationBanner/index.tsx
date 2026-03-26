import React from "react";
import { AlertTriangle, Calendar, Check } from "lucide-react";
import Button from "@components/Button";
import { useBookMeeting } from "@hooks/use-book-meeting";
import CalendarBookingModal from "@components/CalendarBookingModal";
import "./index.scss";

interface PlanExpirationBannerProps {
  daysUntilExpiration: number;
  planName: string;
  isOnTrial: boolean;
  calendlyUrl?: string; // Add Calendly URL prop
  onUpgrade?: () => void;
}

const PlanExpirationBanner: React.FC<PlanExpirationBannerProps> = ({
  daysUntilExpiration,
  planName,
  isOnTrial,
  calendlyUrl = "https://calendly.com/vibha-kamath-recepto/15min?embed_type=Inline",
  onUpgrade,
}) => {
  const { showCalendar, isBooked, handleBookMeeting, handleCloseCalendar, handleMeetingBooked } = useBookMeeting({
    calendlyUrl,
    onMeetingBooked: onUpgrade,
  });

  const getBannerColor = () => {
    if (daysUntilExpiration <= 3) return "critical";
    if (daysUntilExpiration <= 7) return "warning";
    return "info";
  };

  // If already booked, show success state
  if (isBooked) {
    return (
      <div className="plan-expiration-banner plan-expiration-banner--success">
        <div className="plan-expiration-banner-content">
          <div className="plan-expiration-banner-icon">
            <Check size={16} className="plan-expiration-banner-check-icon" />
          </div>
          <div className="plan-expiration-banner-text">
            <strong>Meeting scheduled!</strong> We'll help you upgrade your {planName} plan before it expires.
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`plan-expiration-banner plan-expiration-banner--${getBannerColor()}`}>
        <div className="plan-expiration-banner-content">
          <div className="plan-expiration-banner-icon">
            <AlertTriangle size={16} className="plan-expiration-banner-alert-icon" />
          </div>
          <div className="plan-expiration-banner-text">
            Your <strong>{planName.charAt(0).toUpperCase() + planName.slice(1)} plan</strong>{" "}
            {isOnTrial && <strong>trial</strong>} is expiring in{" "}
            <strong>
              {daysUntilExpiration} day{daysUntilExpiration !== 1 ? "s" : ""}
            </strong>
            .
          </div>
          <Button
            variant="whiteOutline"
            size="small"
            onClick={handleBookMeeting}
            className="plan-expiration-banner-button"
          >
            <Calendar size={16} />
            Book a meeting
          </Button>
        </div>
      </div>

      <CalendarBookingModal
        showCalendar={showCalendar}
        calendlyUrl={calendlyUrl}
        onClose={handleCloseCalendar}
        onMeetingBooked={handleMeetingBooked}
        title="Schedule Your Upgrade Consultation"
        description="Book a quick 15-minute call with our team to upgrade your plan and ensure uninterrupted service."
        context="upgrade"
      />
    </>
  );
};

export default PlanExpirationBanner;
