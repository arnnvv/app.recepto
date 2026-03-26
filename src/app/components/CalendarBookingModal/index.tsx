import React from "react";
import { Check, Clock } from "lucide-react";
import ModalWrapper from "@components/Modal";
import "./index.scss";

interface CalendarBookingModalProps {
  showCalendar: boolean;
  calendlyUrl: string;
  onClose: () => void;
  onMeetingBooked: () => void;
  title?: string;
  description?: string;
  context?: "upgrade" | "demo" | "consultation";
}

const CalendarBookingModal: React.FC<CalendarBookingModalProps> = ({
  showCalendar,
  calendlyUrl,
  onClose,
  onMeetingBooked,
  title = "Schedule Your Consultation",
  description = "Book a quick 15-minute call with our team.",
  context = "consultation",
}) => {
  const getContextBenefits = () => {
    switch (context) {
      case "upgrade":
        return ["Instant plan upgrade", "No service interruption", "Pricing options discussion"];
      case "demo":
        return ["Live product demonstration", "Custom use case discussion", "Implementation guidance"];
      default:
        return ["Personalized consultation", "Expert guidance", "Custom solutions"];
    }
  };

  if (!showCalendar) return null;

  return (
    <ModalWrapper onClose={onClose} title={title} className="calendar-booking-modal">
      <div className="calendar-booking-container">
        <div className="calendar-booking-header">
          <div className="calendar-booking-icon">
            <Clock size={24} />
          </div>
          <h3 className="calendar-booking-title">Let's Get You Started</h3>
          <p className="calendar-booking-description">{description}</p>
        </div>

        <div className="calendar-booking-benefits">
          {getContextBenefits().map((benefit, index) => (
            <div key={index} className="calendar-benefit">
              <Check size={16} />
              <span>{benefit}</span>
            </div>
          ))}
        </div>

        <div className="calendar-embed-container">
          <iframe
            src={`${calendlyUrl}?embed_domain=${window.location.hostname}&embed_type=Inline`}
            width="100%"
            height="600"
            frameBorder="0"
            title={title}
            onLoad={() => {
              window.addEventListener("message", (e) => {
                if (e.data.event === "calendly.event_scheduled") {
                  onMeetingBooked();
                }
              });
            }}
          />
        </div>

        <div className="calendar-booking-footer">
          <p className="calendar-booking-note">
            Can't find a suitable time? <a href="mailto:support@recepto.ai">Email us</a> and we'll arrange a custom
            time.
          </p>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default CalendarBookingModal;
