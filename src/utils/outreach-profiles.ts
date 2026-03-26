import { EmailAccount } from "@app/services/api/backend/email-accounts";
import { LinkedinAccount } from "@app/services/api/backend/linkedin-accounts";

export interface Profile {
  outreach_config_id: string;
  name: string;
  slug?: string; // Optional, can be generated from name if needed
  emailAccounts: EmailAccount[];
  linkedinAccounts: LinkedinAccount[];
  metrics: {
    emailCount: number;
    linkedinCount: number;
    totalSentToday: number;
  };
}

/**
 * Normalizes a name for comparison (case-insensitive, trimmed)
 */
const normalizeName = (name: string): string => {
  return name.trim().toLowerCase();
};

/**
 * Generates a URL-friendly slug from a name
 */
export const generateSlug = (name: string): string => {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/**
 * Gets the profile name from an email account
 */
const getEmailAccountName = (account: EmailAccount): string => {
  return account.from_name?.trim() || "";
};

/**
 * Gets the profile name from a LinkedIn account
 */
const getLinkedinAccountName = (account: LinkedinAccount): string => {
  const firstName = account.firstName?.trim() || "";
  const lastName = account.lastName?.trim() || "";
  return `${firstName} ${lastName}`.trim();
};

/**
 * Groups email and LinkedIn accounts by matching profile names
 * Accounts are matched case-insensitively by name
 * Accounts without matches are grouped under "Unassigned"
 */
export const groupAccountsByProfile = (
  emailAccounts: EmailAccount[],
  linkedinAccounts: LinkedinAccount[]
): Profile[] => {
  const profileMap = new Map<string, Profile>();
  const unassignedEmailAccounts: EmailAccount[] = [];
  const unassignedLinkedinAccounts: LinkedinAccount[] = [];

  // Process email accounts
  emailAccounts.forEach((account) => {
    const name = getEmailAccountName(account);
    if (!name) {
      unassignedEmailAccounts.push(account);
      return;
    }

    const normalizedName = normalizeName(name);
    if (!profileMap.has(normalizedName)) {
      profileMap.set(normalizedName, {
        outreach_config_id: `name-based-${generateSlug(name)}`, // Temporary ID for name-based grouping
        name,
        slug: generateSlug(name),
        emailAccounts: [],
        linkedinAccounts: [],
        metrics: {
          emailCount: 0,
          linkedinCount: 0,
          totalSentToday: 0,
        },
      });
    }
    profileMap.get(normalizedName)!.emailAccounts.push(account);
  });

  // Process LinkedIn accounts
  linkedinAccounts.forEach((account) => {
    const name = getLinkedinAccountName(account);
    if (!name) {
      unassignedLinkedinAccounts.push(account);
      return;
    }

    const normalizedName = normalizeName(name);
    if (!profileMap.has(normalizedName)) {
      profileMap.set(normalizedName, {
        outreach_config_id: `name-based-${generateSlug(name)}`, // Temporary ID for name-based grouping
        name,
        slug: generateSlug(name),
        emailAccounts: [],
        linkedinAccounts: [],
        metrics: {
          emailCount: 0,
          linkedinCount: 0,
          totalSentToday: 0,
        },
      });
    }
    profileMap.get(normalizedName)!.linkedinAccounts.push(account);
  });

  // Calculate metrics for each profile
  profileMap.forEach((profile) => {
    profile.metrics.emailCount = profile.emailAccounts.length;
    profile.metrics.linkedinCount = profile.linkedinAccounts.length;
    profile.metrics.totalSentToday = profile.emailAccounts.reduce(
      (sum, account) => sum + (account.daily_sent_count || 0),
      0
    );
  });

  // Add unassigned accounts if any exist
  if (unassignedEmailAccounts.length > 0 || unassignedLinkedinAccounts.length > 0) {
    profileMap.set("unassigned", {
      outreach_config_id: "name-based-unassigned", // Temporary ID for unassigned accounts
      name: "Unassigned",
      slug: "unassigned",
      emailAccounts: unassignedEmailAccounts,
      linkedinAccounts: unassignedLinkedinAccounts,
      metrics: {
        emailCount: unassignedEmailAccounts.length,
        linkedinCount: unassignedLinkedinAccounts.length,
        totalSentToday: unassignedEmailAccounts.reduce((sum, account) => sum + (account.daily_sent_count || 0), 0),
      },
    });
  }

  // Convert map to array and sort (Unassigned last, then alphabetically)
  const profiles = Array.from(profileMap.values());
  profiles.sort((a, b) => {
    if (a.slug === "unassigned") return 1;
    if (b.slug === "unassigned") return -1;
    return a.name.localeCompare(b.name);
  });

  return profiles;
};

/**
 * Finds a profile by slug
 */
export const findProfileBySlug = (profiles: Profile[], slug: string): Profile | undefined => {
  return profiles.find((profile) => profile.slug === slug);
};
