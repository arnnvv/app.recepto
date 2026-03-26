import { ContactDetailsPlatforms } from "@app/types";

interface ProfileLinkParams {
  type: ContactDetailsPlatforms;
  email?: string;
  phone?: string;
  url?: string;
  openingNote?: string;
}

export const getProfileLink = ({
  type,
  email,
  phone,
  url,
  openingNote = "",
}: ProfileLinkParams): string | undefined => {
  switch (type) {
    case ContactDetailsPlatforms.EMAIL:
      if (!email) return "";
      return `mailto:${email}?body=${encodeURIComponent(openingNote)}`;

    case ContactDetailsPlatforms.WHATSAPP:
      if (!phone) return "";
      return `https://wa.me/${getOnlyNumbers(phone)}?text=${encodeURIComponent(openingNote)}`;

    case ContactDetailsPlatforms.LINKEDIN:
    case ContactDetailsPlatforms.SLACK:
    case ContactDetailsPlatforms.X:
      if (!url) return "";
      return url;
  }
};

const getOnlyNumbers = (str: string): string => {
  return str.replace(/\D/g, "");
};
