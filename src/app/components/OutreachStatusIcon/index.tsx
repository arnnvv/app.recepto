import { AlertTriangle, CheckCheck, Clock3, Pause, Reply, Send, SkipForward } from "lucide-react";
import type { OutreachStatusIconKey } from "@utils/outreach-status";

type OutreachStatusIconProps = {
  icon: OutreachStatusIconKey;
  size?: number;
  strokeWidth?: number;
  className?: string;
};

const OutreachStatusIcon = ({ icon, size = 14, strokeWidth = 2.1, className }: OutreachStatusIconProps) => {
  const iconProps = {
    size,
    strokeWidth,
    className,
  };

  switch (icon) {
    case "sent":
      return <Send {...iconProps} />;
    case "pending":
      return <Clock3 {...iconProps} />;
    case "replied":
      return <Reply {...iconProps} />;
    case "completed":
      return <CheckCheck {...iconProps} />;
    case "paused":
      return <Pause {...iconProps} />;
    case "bounced":
      return <AlertTriangle {...iconProps} />;
    case "skipped":
      return <SkipForward {...iconProps} />;
    default:
      return <Clock3 {...iconProps} />;
  }
};

export default OutreachStatusIcon;
