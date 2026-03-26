// import { Platform } from "./constants/enums";
import { DAY, HOUR, MINUTE, MONTH, WEEK, YEAR } from "./constants/time";

export const timeDuration = (start: Date, end: Date) => {
  const duration = end.getTime() - start.getTime();
  if (duration > YEAR) {
    return `${Math.floor(duration / YEAR)}y ago`;
  } else if (duration > MONTH) {
    return `${Math.floor(duration / MONTH)}mo ago`;
  } else if (duration > WEEK) {
    return `${Math.floor(duration / WEEK)}w ago`;
  } else if (duration > DAY) {
    return `${Math.floor(duration / DAY)}d ago`;
  } else if (duration > HOUR) {
    return `${Math.floor(duration / HOUR)}h ago`;
  } else if (duration > MINUTE) {
    return `${Math.floor(duration / MINUTE)}m ago`;
  } else {
    return "Just Now";
  }
};

export function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInSeconds = Math.floor(diffInMs / 1000);
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);
  const diffInMonths = Math.floor(diffInDays / 30);
  const diffInYears = Math.floor(diffInDays / 365);

  if (diffInSeconds < 60) {
    return "Just now";
  } else if (diffInMinutes < 60) {
    return `${diffInMinutes} min${diffInMinutes >= 1 ? "s" : ""} ago`;
  } else if (diffInHours < 24) {
    return `${diffInHours} hr${diffInHours > 1 ? "s" : ""} ago`;
    // } else if (diffInDays === 1) {
    //   return "Yesterday";
  } else if (diffInDays < 30) {
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  } else if (diffInMonths < 12) {
    return `${diffInMonths} mon${diffInMonths > 1 ? "" : ""} ago`;
  } else {
    return `${diffInYears} yr${diffInYears > 1 ? "" : ""} ago`;
  }
}

export function formatFutureDate(date: Date): string {
  const now = new Date();
  const diffInMs = date.getTime() - now.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInHours < 1) {
    return `In ${diffInMinutes} minute${diffInMinutes !== 1 ? "s" : ""}`;
  } else if (diffInHours < 24) {
    return `In ${diffInHours} hour${diffInHours !== 1 ? "s" : ""}`;
  } else if (diffInDays === 1) {
    return "Tomorrow";
  } else {
    return `In ${diffInDays} day${diffInDays !== 1 ? "s" : ""}`;
  }
}

const HAS_TIMEZONE_SUFFIX = /([zZ]|[+-]\d{2}:?\d{2})$/;
const HAS_UTC_TIMEZONE_SUFFIX = /(?:utc|gmt)$/i;
const ISO_LIKE_TIMESTAMP = /^\d{4}-\d{2}-\d{2}[t\s]/i;

const normalizeIsoTimestamp = (timestamp: string): string => {
  const normalizedTimestamp = timestamp.trim().replace(" ", "T");
  const [basePart, fractionalPart] = normalizedTimestamp.split(".");

  if (!fractionalPart) {
    return HAS_TIMEZONE_SUFFIX.test(normalizedTimestamp) ? normalizedTimestamp : `${normalizedTimestamp}Z`;
  }

  const timezoneMatch = fractionalPart.match(/([zZ]|[+-]\d{2}:?\d{2})$/);
  const timezoneSuffix = timezoneMatch?.[0] ?? "";
  const rawFractional = fractionalPart.slice(0, timezoneSuffix ? -timezoneSuffix.length : undefined);
  const milliseconds = (rawFractional + "000").slice(0, 3);
  const safeTimezoneSuffix = timezoneSuffix || "Z";

  return `${basePart}.${milliseconds}${safeTimezoneSuffix}`;
};

export const handleLeadTime = (timestamp: string) => {
  const normalizedTimestamp = timestamp?.trim();
  if (!normalizedTimestamp) {
    return new Date(Number.NaN);
  }

  if (!ISO_LIKE_TIMESTAMP.test(normalizedTimestamp) || HAS_UTC_TIMEZONE_SUFFIX.test(normalizedTimestamp)) {
    return new Date(normalizedTimestamp);
  }

  return new Date(normalizeIsoTimestamp(normalizedTimestamp));
};

/** Shapes that carry play “last update” — history list is newest-first (index 0). */
export type PlayUpdateMetadataInput = {
  updated_at?: string;
  updated_by_users?: Array<{ updated_at?: string }>;
};

/**
 * Canonical instant for “last play update” UI: prefer newest history event, then play-level `updated_at`.
 */
export function getLatestPlayUpdateTimestamp(meta: PlayUpdateMetadataInput | null | undefined): string | undefined {
  if (!meta) return undefined;
  const fromHistory = meta.updated_by_users?.[0]?.updated_at;
  if (fromHistory) return fromHistory;
  return meta.updated_at;
}

export const isSameDayLocalTime = (date1: Date, date2: Date): boolean =>
  date1.getFullYear() === date2.getFullYear() &&
  date1.getMonth() === date2.getMonth() &&
  date1.getDate() === date2.getDate();

export const formatUnlockedDate = (timestamp: string): string => {
  const unlockedTime = handleLeadTime(timestamp);
  const currentTime = new Date();

  if (isSameDayLocalTime(unlockedTime, currentTime)) {
    const diffInMs = currentTime.getTime() - unlockedTime.getTime();
    const diffInSeconds = Math.floor(diffInMs / 1000);
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    const diffInHours = Math.floor(diffInMinutes / 60);

    if (diffInSeconds < 60) {
      return `Just now`;
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes > 1 ? "s" : ""} ago`;
    } else {
      return `${diffInHours} hour${diffInHours > 1 ? "s" : ""} ago`;
    }
  } else {
    const day = unlockedTime.toLocaleString("en-GB", { day: "2-digit" });
    const month = unlockedTime.toLocaleString("en-GB", {
      month: "long",
    });
    const year = String(unlockedTime.getFullYear()).slice(-2);

    return `${day} ${month} ’${year}`;
  }
};

export const getHoursElapsed = (timestamp: string): number => {
  const leadTime = handleLeadTime(timestamp);
  const currentTime = new Date();
  const diffInMs = currentTime.getTime() - leadTime.getTime();
  const diffInHours = diffInMs / (1000 * 60 * 60);
  return diffInHours;
};

export const formatDurationMinutes = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? "" : "s"}`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
};

export const formatDate = (datestring: string): string => {
  const date = new Date(datestring);
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };
  return Intl.DateTimeFormat(undefined, options).format(date);
};

export const getDaysLeft = (date: Date): number => {
  const today = new Date();
  const diffTime = date.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const formatDateDayMonthTime = (dateString: string) => {
  const date = new Date(dateString);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${day} ${month} ${hours}:${minutes}`;
};

/** Format for activity log timeline: "23 Feb, 07:52 pm" */
export const formatDayMonthTime = (dateString: string): string => {
  const date = new Date(dateString);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-GB", { month: "short" });
  const time = date
    .toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();
  return `${day} ${month}, ${time}`;
};

const formatReadableTime = (date: Date): string =>
  date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

const formatReadableDate = (date: Date, includeYear: boolean): string =>
  date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
  });

/** Format for outreach timeline: "Today at 3:45 PM", "Yesterday at 9:10 AM", "24 Mar at 5:30 PM" */
export const formatOutreachTimelineTime = (timestamp: string): string => {
  const timelineDate = handleLeadTime(timestamp);
  if (Number.isNaN(timelineDate.getTime())) {
    return timestamp;
  }

  const currentDate = new Date();
  const previousDate = new Date(currentDate);
  previousDate.setDate(currentDate.getDate() - 1);

  const timeLabel = formatReadableTime(timelineDate);

  if (isSameDayLocalTime(timelineDate, currentDate)) {
    return `Today at ${timeLabel}`;
  }

  if (isSameDayLocalTime(timelineDate, previousDate)) {
    return `Yesterday at ${timeLabel}`;
  }

  const includeYear = timelineDate.getFullYear() !== currentDate.getFullYear();
  const dateLabel = formatReadableDate(timelineDate, includeYear);

  return `${dateLabel} at ${timeLabel}`;
};

export const formatExactLocalDateTime = (timestamp: string): string => {
  const exactDate = handleLeadTime(timestamp);
  if (Number.isNaN(exactDate.getTime())) {
    return timestamp;
  }

  return exactDate.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const formatDateDayMonthYear = (datestring: string): string => {
  const date = new Date(datestring);
  const day = date.toLocaleString("en-GB", { day: "2-digit" });
  const month = date.toLocaleString("en-GB", { month: "short" });
  const year = String(date.getFullYear()).slice(-2);

  return `${day} ${month} '${year}`;
};

/** Format for new-lead time tag: "Found X days ago", "Found just now", etc. */
export function formatFoundDaysAgo(date: Date): string {
  const relative = formatRelativeDate(date);
  return `Found ${relative.charAt(0).toLowerCase() + relative.slice(1)}`;
}

/** Format for qualified lead card header: "Qualified X days ago", "Qualified just now", etc. */
export function formatQualifiedTimeAgo(date: Date): string {
  const relative = formatRelativeDate(date);
  return `Qualified ${relative.charAt(0).toLowerCase() + relative.slice(1)}`;
}
