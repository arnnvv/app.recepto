import { OutreachConfig } from "@app/services/api/backend";

export type AccountItem = {
  id: string;
  name: string;
  email: string;
  status: "connected" | "disconnected";
  initials: string;
  color: string;
  hasEmail: boolean;
  isEmailConnected: boolean;
  hasLinkedIn: boolean;
  isLinkedInConnected: boolean;
  profilePic?: string | null;
};

export const AVATAR_COLORS = [
  "#0052CC",
  "#00875A",
  "#FF991F",
  "#DE350B",
  "#5243AA",
  "#FF5630",
  "#36B37E",
  "#FFAB00",
  "#2684FF",
];

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

export function mapOutreachConfigsToAccounts(
  configs: OutreachConfig[],
  emailPlatformConnected: Record<string, boolean>,
  linkedInPlatformConnected: Record<string, boolean>,
  emailsByConfigId: Record<string, string[]>,
  isEmail: boolean
): AccountItem[] {
  return configs.map((c, i) => {
    const connected = isEmail ? emailPlatformConnected[c.id] === true : linkedInPlatformConnected[c.id] === true;
    const status = connected ? "connected" : "disconnected";

    const hasEmail = emailsByConfigId[c.id]?.length > 0 || emailPlatformConnected[c.id] !== undefined;
    const isEmailConnected = emailPlatformConnected[c.id] === true || emailsByConfigId[c.id]?.length > 0;

    const hasLinkedIn = c.linkedin_connected !== undefined || linkedInPlatformConnected[c.id] !== undefined;
    const isLinkedInConnected = c.linkedin_connected === true || linkedInPlatformConnected[c.id] === true;

    const emailDisplay =
      isEmail && emailsByConfigId[c.id]?.length
        ? emailsByConfigId[c.id][0]
        : c.linkedin_connected
          ? "LinkedIn"
          : "No accounts";

    return {
      id: c.id,
      name: c.name,
      email: emailDisplay,
      status,
      initials: getInitials(c.name),
      color: AVATAR_COLORS[i % AVATAR_COLORS.length],
      hasEmail,
      isEmailConnected,
      hasLinkedIn,
      isLinkedInConnected,
      profilePic: c.linkedin_profile_picture_url_large,
    };
  });
}
