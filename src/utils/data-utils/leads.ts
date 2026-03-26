import { EnrichedProfile, Organization, ParsedMessage } from "@app/types";
import { formatString } from "@utils/pretty-functions";

export const generateLinkedInUrl = (type: "company" | "profile", linkedin?: string) => {
  if (!linkedin) return undefined;
  if (linkedin.includes("linkedin")) {
    return linkedin;
  }
  if (type === "company") {
    return `https://www.linkedin.com/company/${linkedin}`;
  } else {
    return `https://www.linkedin.com/in/${linkedin}`;
  }
};

export const getEmployeeCount = (employeeCount: number): string => {
  if (employeeCount < 100) {
    return `${Math.ceil(employeeCount / 5) * 5}+`;
  } else if (employeeCount < 1000) {
    return `${Math.ceil(employeeCount / 50) * 50}+`;
  } else {
    return `${Math.ceil(employeeCount / 100) * 100}+`;
  }
};

export const getFirstName = (name: string): string => {
  return name.split(".")[0];
};

export const getCountInThousands = (count: number): string => {
  if (count < 1000) {
    return `${count}`;
  } else {
    const thousands = count / 1000;
    if (thousands % 1 === 0) {
      return `${thousands}K`;
    }
    return `${thousands.toFixed(1)}K`;
  }
};

export function mapOrganizationToCardProps(org?: Organization) {
  if (!org) return null;
  const { name, industries, contact, number_of_employees, funding } = org;

  const linkedinProfile = contact?.verified_company_profiles?.find(
    (profile) => profile.platform.toLowerCase() === "linkedin"
  );

  const recentRound = funding?.funding_rounds?.at(0)?.round_type;

  return {
    name: name || undefined,
    domain: contact?.website_domain,
    linkedin: linkedinProfile?.url,
    number_of_employees: number_of_employees || undefined,
    industry_tag: industries?.[0],
    funding_round: recentRound,
  };
}

export function extractLinkedInUsername(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // Don't treat emails as bare usernames
  if (trimmed.includes("@")) return null;

  // If it looks like a bare username (no slashes, no "linkedin"), use as-is
  if (!trimmed.includes("/") && !trimmed.toLowerCase().includes("linkedin")) {
    return trimmed;
  }

  // Regex fallback: extract username from /in/username or /pub/username or /company/username
  const pathMatch = trimmed.match(/\/(?:in|pub|company)\/([^/?#]+)/i);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  try {
    // Normalize protocol-less URLs (e.g. "linkedin.com/in/username") for URL constructor
    const urlToParse = trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : `https://${trimmed}`;
    const parsedUrl = new URL(urlToParse);
    const pathname = parsedUrl.pathname;

    const match = pathname.match(/^\/(in|pub|company)\/([^/?#]+)/);

    if (match && match[2]) {
      return match[2];
    }

    return null;
  } catch (error) {
    console.error("Invalid URL:", JSON.stringify(error));
    return null;
  }
}

export function extractXUsername(url?: string): string | null {
  if (!url) return null;
  try {
    const parsedUrl = new URL(url);
    const pathname = parsedUrl.pathname;

    // Handle various Twitter URL formats:
    // twitter.com/username
    // x.com/username
    // twitter.com/@username
    // x.com/@username
    const match = pathname.match(/^\/(?:@)?([^/?#]+)/);

    if (match && match[1]) {
      return match[1];
    }

    return null;
  } catch (error) {
    console.error("Invalid URL:", JSON.stringify(error));
    return null;
  }
}

export const generateXUrl = (username: string) => {
  if (!username) return undefined;
  if (username.includes("x")) {
    return username;
  }
  return `https://x.com/${username}`;
};

export const getDisplayName = (profile: {
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  linkedin?: string | null;
  x?: string | null;
}): string => {
  const firstName = profile.first_name?.trim();
  const middleName = profile.middle_name?.trim();
  const lastName = profile.last_name?.trim();
  const linkedin = profile.linkedin?.trim();
  const x = profile.x?.trim();
  if (firstName || middleName || lastName) {
    return `${firstName ? firstName : ""} ${middleName ? middleName + " " : ""}${lastName ? lastName : ""}`;
  } else if (linkedin) {
    const linkedinLink = generateLinkedInUrl("profile", linkedin);
    const username = extractLinkedInUsername(linkedinLink);
    if (username) return formatString(username);
  } else if (x) {
    const xLink = generateXUrl(x);
    const username = extractXUsername(xLink);
    if (username) return formatString(username);
  }

  return "Unknown Person";
};

export const getLinkedinFromEnrichedPersona = (profile?: EnrichedProfile): string | undefined => {
  if (!profile) return undefined;

  const linkedinProfile = profile.contact?.verified_social_profiles?.find(
    (profile) => profile.platform?.toLowerCase() === "linkedin"
  );

  return linkedinProfile?.username || undefined;
};

export function parseMessage(message: string): ParsedMessage {
  try {
    const defaultResult: ParsedMessage = {
      tag: "",
      unparsed: message,
    };

    if (!message || typeof message !== "string") {
      return defaultResult;
    }

    const hashtagMatch = message.match(/#(\w+)/);
    const tag = hashtagMatch ? hashtagMatch[1] : "";

    if (!tag) {
      return defaultResult;
    }

    const result: ParsedMessage = { tag };

    const lines = message.split("\n");

    let currentKey = "";

    for (const line of lines) {
      const colonIndex = line.indexOf(":");

      if (colonIndex > 0) {
        const key = line.substring(0, colonIndex).trim();
        const value = line.substring(colonIndex + 1).trim();

        const snakeCaseKey = key
          .toLowerCase()
          .replace(/\s+/g, "_")
          .replace(/[^a-z0-9_]/g, "");

        if (snakeCaseKey && value) {
          result[snakeCaseKey] = value;
          currentKey = snakeCaseKey;
        }
      } else if (currentKey && line.trim()) {
        result[currentKey] += " " + line.trim();
      }
    }

    if (Object.keys(result).length <= 1) {
      result.unparsed = message;
    }

    return result;
  } catch (_error) {
    return {
      tag: "",
      unparsed: message,
    };
  }
}

export function formatParsedMessageKey(key: string): string {
  if (!key || typeof key !== "string") return "";

  return key
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function extractNames(fullName: string): {
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
} {
  if (!fullName || typeof fullName !== "string") {
    return {
      firstName: null,
      middleName: null,
      lastName: null,
    };
  }

  const nameParts = fullName.trim().split(/\s+/);

  if (nameParts.length === 0) {
    return {
      firstName: null,
      middleName: null,
      lastName: null,
    };
  }

  if (nameParts.length === 1) {
    return {
      firstName: nameParts[0],
      middleName: null,
      lastName: null,
    };
  }

  const firstName = nameParts[0];
  const lastName = nameParts[nameParts.length - 1];
  const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : null;

  return {
    firstName,
    middleName,
    lastName,
  };
}
