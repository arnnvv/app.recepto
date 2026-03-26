import { UNLOCKED_CONTACT_STATUS } from "@utils/constants/enums";
import { CtaOverview } from "@app/types";
import LinkedinIcon from "@assets/icons/new/linkedin-dark-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-dark-blue.svg";
import XIcon from "@assets/icons/new/x-dark-blue.svg";
import SlackIcon from "@assets/icons/new/slack-dark-blue.svg";
import EmailIcon from "@assets/icons/new/email-dark-blue.svg";

export type ContactType = {
  key: keyof CtaOverview;
  icon: string;
  alt: string;
  count: number;
};

export const getStatus = (contactCounts: CtaOverview | null, is_refunded?: boolean): UNLOCKED_CONTACT_STATUS => {
  if (contactCounts === null) {
    return UNLOCKED_CONTACT_STATUS.PROCESSING;
  }

  const totalContacts = Object.values(contactCounts).reduce((sum, count) => sum + (count || 0), 0);

  if (is_refunded) {
    return UNLOCKED_CONTACT_STATUS.REFUNDED;
  }

  if (totalContacts === 0) {
    return UNLOCKED_CONTACT_STATUS.PROCESSING;
  }

  return UNLOCKED_CONTACT_STATUS.ENRICHED;
};

export const getAvailableContacts = (contactCounts: CtaOverview | null): ContactType[] => {
  const contactTypes = [
    { key: "linkedins", icon: LinkedinIcon, alt: "LinkedIn" },
    { key: "emails", icon: EmailIcon, alt: "Email" },
    { key: "phones", icon: PhoneIcon, alt: "Phone" },
    { key: "twitters", icon: XIcon, alt: "Twitter" },
    { key: "slacks", icon: SlackIcon, alt: "Slack" },
  ] as const;

  return contactTypes
    .map((type) => ({
      ...type,
      count: contactCounts?.[type.key as keyof CtaOverview] || 0,
    }))
    .filter((contact) => contact.count > 0);
};

export const getTotalContacts = (availableContacts: ContactType[]): number => {
  return availableContacts.reduce((sum, contact) => sum + contact.count, 0);
};

// New utility function for ExportFlow component
export interface ContactMeta {
  totalContacts: number;
  emails: number;
  phones: number;
  linkedins: number;
}

export const getContactMeta = (selectedRows: { cta_overview: CtaOverview | null }[]): ContactMeta => {
  // Initialize counters
  let totalContacts = 0;
  let emails = 0;
  let phones = 0;
  let linkedins = 0;

  // Process each selected row that has cta_overview
  selectedRows.forEach((row) => {
    if (row?.cta_overview) {
      const ctaOverview = row.cta_overview;

      // Add to specific contact type counts
      emails += ctaOverview.emails || 0;
      phones += ctaOverview.phones || 0;
      linkedins += ctaOverview.linkedins || 0;

      // Add to total contacts for this row
      totalContacts += Object.values(ctaOverview).reduce((sum: number, count: number) => sum + (count || 0), 0);
    }
  });

  return {
    totalContacts,
    emails,
    phones,
    linkedins,
  };
};
