import type { Lead } from "@app/types/model/base";
import { extractLinkedInUsername } from "./leads";

const MAX_DECISION_MAKERS = 3;

/** Contact with optional verified social profiles (accepts API EnrichedContact shape) */
type ContactWithSocial = {
  verified_social_profiles?: Array<{ platform?: string | null; url?: string | null; username?: string | null }>;
} | null;

/**
 * Returns up to 3 unique LinkedIn usernames from the lead's decision makers.
 * For infuse: first LinkedIn of each of the first 3 personas.
 * For ctas: first LinkedIn of each of the first 3 people ctas.
 */
type PersonaWithLinkedIn = {
  profile?: { contact?: ContactWithSocial } | null;
  information?: { contact?: ContactWithSocial } | null;
};

export function getLeadDecisionMakerLinkedInUsernames(
  leadDetails: Lead | undefined,
  EnrichedDetails: { persona?: PersonaWithLinkedIn[] } | undefined,
  addDetailsDataPersona?: PersonaWithLinkedIn[] | undefined
): string[] {
  if (!leadDetails) return [];

  const usernames: string[] = [];
  const seen = new Set<string>();

  if (leadDetails.enrichment_type === "infuse" && EnrichedDetails?.persona) {
    const personas = EnrichedDetails.persona.slice(0, MAX_DECISION_MAKERS);
    for (const persona of personas) {
      const linkedinProfile = persona.profile?.contact?.verified_social_profiles?.find(
        (p) => p.platform?.toLowerCase() === "linkedin"
      );
      const url = linkedinProfile?.url ?? null;
      const rawUsername = linkedinProfile?.username ?? null;
      const username = url ? extractLinkedInUsername(url) : rawUsername?.trim() || null;
      if (username && !seen.has(username)) {
        seen.add(username);
        usernames.push(username);
      }
    }
  } else if (leadDetails.enrichment_type === "ctas" && leadDetails.ctas) {
    const peopleCtas = leadDetails.ctas.filter((c) => c.type === "people").slice(0, MAX_DECISION_MAKERS);
    for (const cta of peopleCtas) {
      const url = cta.linkedin ?? null;
      const username = url ? extractLinkedInUsername(url) : null;
      if (username && !seen.has(username)) {
        seen.add(username);
        usernames.push(username);
      }
    }
  }

  if (usernames.length === 0 && addDetailsDataPersona?.length) {
    const personas = addDetailsDataPersona.slice(0, MAX_DECISION_MAKERS);
    for (const persona of personas) {
      const contact = persona.information?.contact ?? persona.profile?.contact;
      const linkedinProfile = contact?.verified_social_profiles?.find((p) => p.platform?.toLowerCase() === "linkedin");
      const url = linkedinProfile?.url ?? null;
      const rawUsername = linkedinProfile?.username ?? null;
      const username = url ? extractLinkedInUsername(url) : rawUsername?.trim() || null;
      if (username && !seen.has(username)) {
        seen.add(username);
        usernames.push(username);
      }
    }
  }

  return usernames;
}
