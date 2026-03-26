import { useState } from "react";

interface UseBookMeetingProps {
  calendlyUrl?: string;
  onMeetingBooked?: () => void;
}

export const useBookMeeting = ({
  calendlyUrl = "https://calendly.com/vibha-kamath-recepto/15min?embed_type=Inline",
  onMeetingBooked,
}: UseBookMeetingProps = {}) => {
  const [showCalendar, setShowCalendar] = useState(false);
  const [isBooked, setIsBooked] = useState(false);

  const handleBookMeeting = () => {
    setShowCalendar(true);
  };

  const handleCloseCalendar = () => {
    setShowCalendar(false);
  };

  const handleMeetingBooked = () => {
    setIsBooked(true);
    setShowCalendar(false);
    if (onMeetingBooked) {
      onMeetingBooked();
    }
  };

  return {
    showCalendar,
    isBooked,
    handleBookMeeting,
    handleCloseCalendar,
    handleMeetingBooked,
    calendlyUrl,
  };
};
