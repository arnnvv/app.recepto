import type { Lead } from "@app/types";

export type OutreachStatusIconKey = "sent" | "pending" | "replied" | "completed" | "paused" | "bounced" | "skipped";

export type OutreachStatusTone = "brand" | "warning" | "success" | "neutral" | "error";

export type OutreachStatusPresentation = {
  value: string;
  normalizedValue: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: OutreachStatusIconKey;
  tone: OutreachStatusTone;
  isSkipped: boolean;
  isLeadLevelTag: boolean;
};

export type OutreachStatusSummaryItem = OutreachStatusPresentation & {
  count: number;
  badgeLabel: string;
};

export type OutreachAvatar = {
  id?: string;
  name: string;
  image?: string;
};

export type OutreachAvatarWithStatus = OutreachAvatar & {
  outreachStatus?: OutreachStatusPresentation | null;
};

type KnownOutreachStatusMeta = Omit<OutreachStatusPresentation, "value" | "normalizedValue">;

const OUTREACH_STATUS_META: Record<string, KnownOutreachStatusMeta> = {
  sent: {
    label: "Sent",
    shortLabel: "Sent",
    description: "Outreach has been sent.",
    icon: "sent",
    tone: "brand",
    isSkipped: false,
    isLeadLevelTag: false,
  },
  pending: {
    label: "Pending",
    shortLabel: "Pending",
    description: "Outreach is queued or waiting to be sent.",
    icon: "pending",
    tone: "warning",
    isSkipped: false,
    isLeadLevelTag: false,
  },
  replied: {
    label: "Replied",
    shortLabel: "Replied",
    description: "This prospect has replied.",
    icon: "replied",
    tone: "success",
    isSkipped: false,
    isLeadLevelTag: false,
  },
  completed: {
    label: "Completed",
    shortLabel: "Completed",
    description: "The outreach flow has completed.",
    icon: "completed",
    tone: "success",
    isSkipped: false,
    isLeadLevelTag: false,
  },
  paused: {
    label: "Paused",
    shortLabel: "Paused",
    description: "Outreach is paused.",
    icon: "paused",
    tone: "neutral",
    isSkipped: false,
    isLeadLevelTag: false,
  },
  bounced: {
    label: "Bounced",
    shortLabel: "Bounced",
    description: "The last outreach bounced.",
    icon: "bounced",
    tone: "error",
    isSkipped: false,
    isLeadLevelTag: false,
  },
  skipped: {
    label: "Skipped",
    shortLabel: "Skipped",
    description: "Outreach was skipped.",
    icon: "skipped",
    tone: "warning",
    isSkipped: true,
    isLeadLevelTag: false,
  },
  skipped_no_drip_assigned: {
    label: "Skipped: No drip assigned",
    shortLabel: "No drips assigned",
    description: "Skipped because no drip is assigned.",
    icon: "skipped",
    tone: "warning",
    isSkipped: true,
    isLeadLevelTag: false,
  },
  skipped_customer_or_competitor: {
    label: "Skipped: Customer or competitor",
    shortLabel: "Customer/competitor",
    description: "Skipped because the account is a customer or competitor.",
    icon: "skipped",
    tone: "error",
    isSkipped: true,
    isLeadLevelTag: true,
  },
  skipped_already_contacted: {
    label: "Skipped: Already contacted",
    shortLabel: "Already contacted",
    description: "Skipped because the prospect was already contacted.",
    icon: "skipped",
    tone: "warning",
    isSkipped: true,
    isLeadLevelTag: false,
  },
  skipped_manually_outreached: {
    label: "Skipped: Manually outreached",
    shortLabel: "Manually outreached",
    description: "Skipped because outreach was handled manually.",
    icon: "skipped",
    tone: "warning",
    isSkipped: true,
    isLeadLevelTag: false,
  },
};

const GENERIC_SKIPPED_REASON: KnownOutreachStatusMeta = {
  label: "Skipped",
  shortLabel: "Skipped",
  description: "Outreach was skipped.",
  icon: "skipped",
  tone: "warning",
  isSkipped: true,
  isLeadLevelTag: false,
};

const DEFAULT_UNKNOWN_STATUS: KnownOutreachStatusMeta = {
  label: "Outreach updated",
  shortLabel: "Updated",
  description: "Outreach status has been updated.",
  icon: "pending",
  tone: "neutral",
  isSkipped: false,
  isLeadLevelTag: false,
};

const humanizeStatus = (value: string) =>
  value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export const normalizeOutreachStatus = (value?: string | null) => {
  return (value ?? "").trim().toLowerCase();
};

export const getOutreachStatusPresentation = (value?: string | null): OutreachStatusPresentation | null => {
  const normalizedValue = normalizeOutreachStatus(value);

  if (!normalizedValue) {
    return null;
  }

  const knownMeta =
    OUTREACH_STATUS_META[normalizedValue] ??
    (normalizedValue.startsWith("skipped_")
      ? {
          ...GENERIC_SKIPPED_REASON,
          label: `Skipped: ${humanizeStatus(normalizedValue.replace(/^skipped_/, "")).toLowerCase()}`,
          shortLabel: humanizeStatus(normalizedValue.replace(/^skipped_/, "")),
        }
      : null);

  const meta = knownMeta ?? {
    ...DEFAULT_UNKNOWN_STATUS,
    label: humanizeStatus(normalizedValue),
    shortLabel: humanizeStatus(normalizedValue),
    description: `Outreach status: ${humanizeStatus(normalizedValue)}.`,
  };

  return {
    value: value ?? normalizedValue,
    normalizedValue,
    ...meta,
  };
};

export const getOutreachStatusEntries = (outreachStatus?: Lead["outreach_status"] | null) => {
  if (!outreachStatus) {
    return [];
  }

  return Object.entries(outreachStatus)
    .map(([personaId, statusValue]) => {
      const status = getOutreachStatusPresentation(statusValue);
      if (!status) {
        return null;
      }

      return {
        personaId,
        status,
      };
    })
    .filter((entry): entry is { personaId: string; status: OutreachStatusPresentation } => Boolean(entry));
};

export const summarizeOutreachStatuses = (
  outreachStatus?: Lead["outreach_status"] | null
): OutreachStatusSummaryItem[] => {
  const groupedStatuses = new Map<string, OutreachStatusSummaryItem>();

  for (const { status } of getOutreachStatusEntries(outreachStatus)) {
    const existing = groupedStatuses.get(status.normalizedValue);

    if (existing) {
      existing.count += 1;
      existing.badgeLabel = `${existing.count} ${existing.shortLabel}`;
      continue;
    }

    groupedStatuses.set(status.normalizedValue, {
      ...status,
      count: 1,
      badgeLabel: status.shortLabel,
    });
  }

  return Array.from(groupedStatuses.values());
};

/** Merges outreach summary into a single tag, e.g. "1 sent" or "1 sent, 2 pending". */
export const getMergedOutreachStatusSummary = (
  outreachStatus?: Lead["outreach_status"] | null
): OutreachStatusSummaryItem | null => {
  const groupedStatuses = new Map<string, OutreachStatusSummaryItem>();
  for (const { status } of getOutreachStatusEntries(outreachStatus)) {
    const existing = groupedStatuses.get(status.normalizedValue);
    if (existing) {
      existing.count += 1;
      existing.badgeLabel = `${existing.count} ${existing.shortLabel}`;
      continue;
    }
    groupedStatuses.set(status.normalizedValue, {
      ...status,
      count: 1,
      badgeLabel: status.shortLabel,
    });
  }
  const items = Array.from(groupedStatuses.values());
  if (items.length === 0) return null;

  const formatPart = (item: OutreachStatusSummaryItem) => {
    const label = item.shortLabel.toLowerCase();
    return `${item.count} ${label}`;
  };

  if (items.length === 1) {
    const item = items[0];
    return {
      ...item,
      badgeLabel: formatPart(item),
    };
  }

  const mergedLabel = items.map(formatPart).join(", ");
  return {
    ...items[0],
    normalizedValue: "merged",
    count: items.reduce((sum, i) => sum + i.count, 0),
    badgeLabel: mergedLabel,
  };
};

export const getLeadLevelOutreachTags = (outreachStatus?: Lead["outreach_status"] | null) => {
  const seen = new Set<string>();

  return getOutreachStatusEntries(outreachStatus)
    .map(({ status }) => status)
    .filter((status) => {
      if (!status.isLeadLevelTag || seen.has(status.normalizedValue)) {
        return false;
      }

      seen.add(status.normalizedValue);
      return true;
    });
};

export const attachOutreachStatusesToAvatars = (
  avatars: OutreachAvatar[],
  outreachStatus?: Lead["outreach_status"] | null
): {
  avatars: OutreachAvatarWithStatus[];
  unassignedStatuses: OutreachStatusPresentation[];
} => {
  const statusEntries = getOutreachStatusEntries(outreachStatus);

  if (!avatars.length || !statusEntries.length) {
    return {
      avatars: avatars.map((avatar) => ({ ...avatar, outreachStatus: null })),
      unassignedStatuses: statusEntries.map((entry) => entry.status),
    };
  }

  const hasAvatarIds = avatars.some((avatar) => Boolean(avatar.id));

  if (hasAvatarIds) {
    const statusByPersonaId = new Map(statusEntries.map((entry) => [entry.personaId, entry.status] as const));
    const matchedPersonaIds = new Set<string>();

    const avatarsWithStatus = avatars.map((avatar) => {
      if (!avatar.id) {
        return { ...avatar, outreachStatus: null };
      }

      const matchedStatus = statusByPersonaId.get(avatar.id) ?? null;

      if (matchedStatus) {
        matchedPersonaIds.add(avatar.id);
      }

      return {
        ...avatar,
        outreachStatus: matchedStatus,
      };
    });

    return {
      avatars: avatarsWithStatus,
      unassignedStatuses: statusEntries
        .filter((entry) => !matchedPersonaIds.has(entry.personaId))
        .map((entry) => entry.status),
    };
  }

  const avatarsWithFallbackStatus = avatars.map((avatar, index) => ({
    ...avatar,
    outreachStatus: statusEntries[index]?.status ?? null,
  }));

  return {
    avatars: avatarsWithFallbackStatus,
    unassignedStatuses: statusEntries.slice(avatars.length).map((entry) => entry.status),
  };
};
