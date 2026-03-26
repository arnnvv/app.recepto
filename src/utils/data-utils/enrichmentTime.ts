import { Lead } from "@app/types/model";
import { DAY, MINUTE } from "@utils/constants/time";
import { handleLeadTime } from "@utils/date";

interface EnrichmentTimeoutProps {
  lead: Lead | undefined;
}

export const checkEnrichmentTimedOut = ({ lead }: EnrichmentTimeoutProps) => {
  if (lead && lead.is_contacted && lead.enrichment_type === "infuse") {
    const unlockedTime = handleLeadTime(lead.unlocked_at!);
    const currentTime = new Date();
    if (currentTime.getTime() - unlockedTime.getTime() > 5 * MINUTE) {
      return true;
    }
    return false;
  }
  return false;
};

export const checkManualEnrichmentTimeout = ({ lead }: EnrichmentTimeoutProps) => {
  if (lead && lead.is_contacted) {
    const currentTime = new Date();
    const unlockedTime = handleLeadTime(lead.unlocked_at!);
    if (currentTime.getTime() - unlockedTime.getTime() > DAY) {
      return true;
    } else {
      return false;
    }
  }
  return true;
};
