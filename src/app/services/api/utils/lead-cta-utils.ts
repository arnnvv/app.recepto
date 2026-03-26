import { EnrichedPersona, SalesLeadCTA } from "@app/types";

export const populateCtas = (ctas?: SalesLeadCTA[]): SalesLeadCTA[] | undefined => {
  return ctas?.map((cta) => {
    return {
      ...cta,
      is_cta_available: !!(cta.email?.length || cta.phone?.length || cta.linkedin),
      is_enrichment_pending: false,
    };
  });
};

export const popluateInfusePersona = (person: EnrichedPersona): EnrichedPersona => {
  return {
    ...person,
    is_cta_available: !!(
      person?.profile?.contact?.verified_emails?.length ||
      person?.profile?.contact?.unverified_emails?.length ||
      person?.profile?.contact?.verified_phone_numbers?.length ||
      person?.profile?.contact?.unverified_phone_numbers?.length ||
      person?.profile?.contact?.verified_social_profiles?.filter(
        (profile) => profile.platform && ["linkedin", "X", "slack"].includes(profile.platform)
      ).length
    ),
    is_enrichment_pending: !person?.ondemand_enrichment_processed,
  };
};

export const populateInfusedPersonas = (persona: EnrichedPersona[]): EnrichedPersona[] => {
  return persona?.map((person) => {
    return popluateInfusePersona(person);
  });
};
