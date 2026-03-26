import { EnrichedProfile, Organization } from "@app/types";
import { CompanyLeadTab } from "@services/api";

// Home Page
export enum StatusOptionsEnums {
  ALL = "all",
  LIKED = "liked",
  DISLIKED = "disliked",
  NO_DISLIKED = "no-disliked",
}

export enum DurationOptionEnums {
  ALL = "all",
  LAST_YEAR = "year",
  LAST_MONTH = "month",
  LAST_WEEK = "week",
  LAST_DAY = "day",
}

export enum NetworkOptionEnums {
  ALL = "all",
  RIPPLE_NETWORK = "recepto",
  ORG_NETWORK = "personal",
}

export enum ScoreOptionEnums {
  ALL_SCORES = "all",
  EXPLORATIVE = "low",
  GREAT = "medium",
  VERY_HIGH = "high",
}

export enum ScoreValueEnum {
  VERY_HIGH = 70,
  GREAT = 50,
  EXPLORATIVE = 30,
  VERY_LOW = 0,
}
export enum SignalTypeEnum {
  SALES_SIGNAL = "SALES_SIGNAL",
  ICP_TRIGGER = "ICP_TRIGGER",
}

export enum SalesLeadStatusEnum {
  ALL = "all",
  UNLOCKED = "unlocked",
  NOT_INTERESTED = "not_interested",
  PROPOSAL_DONE = "proposal_done",
  MEETING_BOOKED = "meeting_booked",
  CLOSED = "closed",
  LOCKED = "locked",
  AI_SDR = "ai_sdr",
}

export const statusItems = [
  {
    textColor: "#344054",
    backgroundColor: "#F2F4F7",
    borderColor: "#E4E7EC",
    value: "Unlocked",
    label: SalesLeadStatusEnum.UNLOCKED,
  },
  {
    textColor: "#0F766E",
    backgroundColor: "#F0FDFA",
    borderColor: "#99F6E4",
    value: "Agent Unlocked",
    label: SalesLeadStatusEnum.AI_SDR,
  },
  {
    textColor: "#B54708",
    backgroundColor: "#FEF0C7",
    borderColor: "#FEDF89",
    value: "Not Interested",
    label: SalesLeadStatusEnum.NOT_INTERESTED,
  },
  {
    textColor: "#1D4ED8",
    backgroundColor: "#DBEAFE",
    borderColor: "#93C5FD",
    value: "Contacted",
    label: SalesLeadStatusEnum.MEETING_BOOKED,
  },
  {
    textColor: "#0D9488",
    backgroundColor: "#CCFBF1",
    borderColor: "#5EEAD4",
    value: "Proposal Done",
    label: SalesLeadStatusEnum.PROPOSAL_DONE,
  },
  {
    textColor: "#047857",
    backgroundColor: "#D1FAE5",
    borderColor: "#6EE7B7",
    value: "Closed",
    label: SalesLeadStatusEnum.CLOSED,
  },
];

export enum ContactFilterEnum {
  HAS_EMAIL = "email",
  HAS_LINKEDIN = "linkedin",
  HAS_PHONE = "phone",
}

export enum CRMSortByOptions {
  CREATED_AT = "created_at",
  RATING = "rating",
}

export enum CRMSortByOrder {
  ASC = "asc",
  DESC = "desc",
}

export enum WatchlistOptionsEnum {
  MY_NETWORK = "my_network",
  SAVED = "saved",
}
export const watchlistFilterMap = (option: WatchlistOptionsEnum) => {
  switch (option) {
    case WatchlistOptionsEnum.MY_NETWORK:
      return "My Network";
    case WatchlistOptionsEnum.SAVED:
      return "Saved Posts";
    default:
      return "My Network";
  }
};
export const salesLeadStatusMap = (status: SalesLeadStatusEnum) => {
  switch (status) {
    case SalesLeadStatusEnum.UNLOCKED:
      return "Unlocked";
    case SalesLeadStatusEnum.NOT_INTERESTED:
      return "Not Interested";
    case SalesLeadStatusEnum.PROPOSAL_DONE:
      return "Contacted";
    case SalesLeadStatusEnum.MEETING_BOOKED:
      return "Contacted";
    case SalesLeadStatusEnum.CLOSED:
      return "Closed";
    case SalesLeadStatusEnum.ALL:
      return "All Leads";
    case SalesLeadStatusEnum.AI_SDR:
      return "Agent Unlocked";
    default:
      return "Unlocked";
  }
};

export const scoreMap = (option: ScoreOptionEnums) => {
  switch (option) {
    case ScoreOptionEnums.VERY_HIGH:
      return { range: `>${ScoreValueEnum.VERY_HIGH} `, name: "🔥 Very Hot" };
    case ScoreOptionEnums.GREAT:
      return { range: `>${ScoreValueEnum.GREAT} `, name: "High Intent" };
    case ScoreOptionEnums.EXPLORATIVE:
      return { range: `>${ScoreValueEnum.EXPLORATIVE} `, name: "Creative" };
    default:
      return { range: `All` };
  }
};

export const durationMap = (option: DurationOptionEnums) => {
  switch (option) {
    case DurationOptionEnums.LAST_DAY:
      return "Last day";
    case DurationOptionEnums.LAST_WEEK:
      return "Last week";
    case DurationOptionEnums.LAST_MONTH:
      return "Last month";
    case DurationOptionEnums.LAST_YEAR:
      return "Last year";
    default:
      return "All";
  }
};

export const networkMap = (
  option: NetworkOptionEnums
  // activeCompany?: string
) => {
  switch (option) {
    case NetworkOptionEnums.RIPPLE_NETWORK:
      // return "ReceptoNet";
      return "Paid Leads";
    case NetworkOptionEnums.ORG_NETWORK:
      return "Free Leads";
    // return activeCompany ?? "Org Network";
    default:
      return "All";
  }
};

export const statusMap = (option: StatusOptionsEnums) => {
  switch (option) {
    case StatusOptionsEnums.NO_DISLIKED:
      return "Don't show disliked leads";
    case StatusOptionsEnums.LIKED:
      return "Liked";
    case StatusOptionsEnums.DISLIKED:
      return "Disliked";
    default:
      return "All";
  }
};

export const rippleNetworkFeatures = [
  "Access a broader pool of warm, high-intent leads",
  "Grow faster through peer-to-peer lead exchanges",
  "Maintain complete control over who you share with and which leads you receive",
];

export type CountryDefinition = { name: string; code: string };

export const Countries: CountryDefinition[] = [
  { name: "Andorra", code: "AD" },
  { name: "United Arab Emirates", code: "AE" },
  { name: "UAE", code: "AE" },
  { name: "Emirates", code: "AE" },
  { name: "US", code: "US" },
  { name: "Afghanistan", code: "AF" },
  { name: "Antigua & Barbuda", code: "AG" },
  { name: "Antigua and Barbuda", code: "AG" },
  { name: "Anguilla", code: "AI" },
  { name: "Albania", code: "AL" },
  { name: "Armenia", code: "AM" },
  { name: "Angola", code: "AO" },
  { name: "Antarctica", code: "AQ" },
  { name: "Argentina", code: "AR" },
  { name: "Samoa (American)", code: "AS" },
  { name: "Austria", code: "AT" },
  { name: "Australia", code: "AU" },
  { name: "Aruba", code: "AW" },
  { name: "Åland Islands", code: "AX" },
  { name: "Azerbaijan", code: "AZ" },
  { name: "Bosnia & Herzegovina", code: "BA" },
  { name: "Bosnia and Herzegovina", code: "BA" },
  { name: "Bosnia", code: "BA" },
  { name: "BiH", code: "BA" },
  { name: "Barbados", code: "BB" },
  { name: "Bangladesh", code: "BD" },
  { name: "Belgium", code: "BE" },
  { name: "Burkina Faso", code: "BF" },
  { name: "Bulgaria", code: "BG" },
  { name: "Bahrain", code: "BH" },
  { name: "Burundi", code: "BI" },
  { name: "Benin", code: "BJ" },
  { name: "St Barthelemy", code: "BL" },
  { name: "Bermuda", code: "BM" },
  { name: "Brunei", code: "BN" },
  { name: "Bolivia", code: "BO" },
  { name: "Caribbean NL", code: "BQ" },
  { name: "Brazil", code: "BR" },
  { name: "Bahamas", code: "BS" },
  { name: "Bhutan", code: "BT" },
  { name: "Bouvet Island", code: "BV" },
  { name: "Botswana", code: "BW" },
  { name: "Belarus", code: "BY" },
  { name: "Belize", code: "BZ" },
  { name: "Canada", code: "CA" },
  { name: "Cocos (Keeling) Islands", code: "CC" },
  { name: "Congo (Dem. Rep.)", code: "CD" },
  { name: "Democratic Republic of the Congo", code: "CD" },
  { name: "DRC", code: "CD" },
  { name: "DR Congo", code: "CD" },
  { name: "Congo-Kinshasa", code: "CD" },
  { name: "Central African Rep.", code: "CF" },
  { name: "Congo (Rep.)", code: "CG" },
  { name: "Republic of the Congo", code: "CG" },
  { name: "Congo-Brazzaville", code: "CG" },
  { name: "Congo Republic", code: "CG" },
  { name: "Switzerland", code: "CH" },
  { name: "Côte d'Ivoire", code: "CI" },
  { name: "Ivory Coast", code: "CI" },
  { name: "Republic of Côte d'Ivoire", code: "CI" },
  { name: "Cook Islands", code: "CK" },
  { name: "Chile", code: "CL" },
  { name: "Cameroon", code: "CM" },
  { name: "China", code: "CN" },
  { name: "People's Republic of China", code: "CN" },
  { name: "PRC", code: "CN" },
  { name: "Mainland China", code: "CN" },
  { name: "Colombia", code: "CO" },
  { name: "Costa Rica", code: "CR" },
  { name: "Cuba", code: "CU" },
  { name: "Cape Verde", code: "CV" },
  { name: "Cabo Verde", code: "CV" },
  { name: "Republic of Cabo Verde", code: "CV" },
  { name: "Curaçao", code: "CW" },
  { name: "Christmas Island", code: "CX" },
  { name: "Cyprus", code: "CY" },
  { name: "Czech Republic", code: "CZ" },
  { name: "Czechia", code: "CZ" },
  { name: "Germany", code: "DE" },
  { name: "Deutschland", code: "DE" },
  { name: "Federal Republic of Germany", code: "DE" },
  { name: "Djibouti", code: "DJ" },
  { name: "Denmark", code: "DK" },
  { name: "Dominica", code: "DM" },
  { name: "Dominican Republic", code: "DO" },
  { name: "Algeria", code: "DZ" },
  { name: "Ecuador", code: "EC" },
  { name: "Estonia", code: "EE" },
  { name: "Egypt", code: "EG" },
  { name: "Western Sahara", code: "EH" },
  { name: "Eritrea", code: "ER" },
  { name: "Spain", code: "ES" },
  { name: "España", code: "ES" },
  { name: "Kingdom of Spain", code: "ES" },
  { name: "Ethiopia", code: "ET" },
  { name: "Finland", code: "FI" },
  { name: "Fiji", code: "FJ" },
  { name: "Falkland Islands", code: "FK" },
  { name: "Micronesia", code: "FM" },
  { name: "Federated States of Micronesia", code: "FM" },
  { name: "FSM", code: "FM" },
  { name: "Faroe Islands", code: "FO" },
  { name: "France", code: "FR" },
  { name: "French Republic", code: "FR" },
  { name: "République française", code: "FR" },
  { name: "Gabon", code: "GA" },
  { name: "Britain (UK)", code: "GB" },
  { name: "Grenada", code: "GD" },
  { name: "Georgia", code: "GE" },
  { name: "French Guiana", code: "GF" },
  { name: "Guernsey", code: "GG" },
  { name: "Ghana", code: "GH" },
  { name: "Gibraltar", code: "GI" },
  { name: "Greenland", code: "GL" },
  { name: "Gambia", code: "GM" },
  { name: "Guinea", code: "GN" },
  { name: "Guadeloupe", code: "GP" },
  { name: "Equatorial Guinea", code: "GQ" },
  { name: "Greece", code: "GR" },
  { name: "South Georgia & the South Sandwich Islands", code: "GS" },
  { name: "Guatemala", code: "GT" },
  { name: "Guam", code: "GU" },
  { name: "Guinea-Bissau", code: "GW" },
  { name: "Guyana", code: "GY" },
  { name: "Hong Kong", code: "HK" },
  { name: "Heard Island & McDonald Islands", code: "HM" },
  { name: "Honduras", code: "HN" },
  { name: "Croatia", code: "HR" },
  { name: "Haiti", code: "HT" },
  { name: "Hungary", code: "HU" },
  { name: "Indonesia", code: "ID" },
  { name: "Ireland", code: "IE" },
  { name: "Israel", code: "IL" },
  { name: "Isle of Man", code: "IM" },
  { name: "India", code: "IN" },
  { name: "Bharat", code: "IN" },
  { name: "Republic of India", code: "IN" },
  { name: "British Indian Ocean Territory", code: "IO" },
  { name: "Iraq", code: "IQ" },
  { name: "Iran", code: "IR" },
  { name: "Islamic Republic of Iran", code: "IR" },
  { name: "Persia", code: "IR" },
  { name: "Iceland", code: "IS" },
  { name: "Italy", code: "IT" },
  { name: "Italia", code: "IT" },
  { name: "Italian Republic", code: "IT" },
  { name: "Jersey", code: "JE" },
  { name: "Jamaica", code: "JM" },
  { name: "Jordan", code: "JO" },
  { name: "Japan", code: "JP" },
  { name: "Nippon", code: "JP" },
  { name: "Nihon", code: "JP" },
  { name: "Kenya", code: "KE" },
  { name: "Kyrgyzstan", code: "KG" },
  { name: "Cambodia", code: "KH" },
  { name: "Kiribati", code: "KI" },
  { name: "Comoros", code: "KM" },
  { name: "St Kitts & Nevis", code: "KN" },
  { name: "Saint Kitts and Nevis", code: "KN" },
  { name: "St. Kitts and Nevis", code: "KN" },
  { name: "St Kitts and Nevis", code: "KN" },
  { name: "Korea (North)", code: "KP" },
  { name: "Korea (South)", code: "KR" },
  { name: "Kuwait", code: "KW" },
  { name: "Cayman Islands", code: "KY" },
  { name: "Kazakhstan", code: "KZ" },
  { name: "Laos", code: "LA" },
  { name: "Lebanon", code: "LB" },
  { name: "St Lucia", code: "LC" },
  { name: "Saint Lucia", code: "LC" },
  { name: "St. Lucia", code: "LC" },
  { name: "Liechtenstein", code: "LI" },
  { name: "Sri Lanka", code: "LK" },
  { name: "Liberia", code: "LR" },
  { name: "Lesotho", code: "LS" },
  { name: "Lithuania", code: "LT" },
  { name: "Luxembourg", code: "LU" },
  { name: "Latvia", code: "LV" },
  { name: "Libya", code: "LY" },
  { name: "Morocco", code: "MA" },
  { name: "Monaco", code: "MC" },
  { name: "Moldova", code: "MD" },
  { name: "Montenegro", code: "ME" },
  { name: "St Martin (French)", code: "MF" },
  { name: "Madagascar", code: "MG" },
  { name: "Marshall Islands", code: "MH" },
  { name: "North Macedonia", code: "MK" },
  { name: "Macedonia", code: "MK" },
  { name: "Republic of North Macedonia", code: "MK" },
  { name: "Mali", code: "ML" },
  { name: "Myanmar (Burma)", code: "MM" },
  { name: "Mongolia", code: "MN" },
  { name: "Macau", code: "MO" },
  { name: "Northern Mariana Islands", code: "MP" },
  { name: "Martinique", code: "MQ" },
  { name: "Mauritania", code: "MR" },
  { name: "Montserrat", code: "MS" },
  { name: "Malta", code: "MT" },
  { name: "Mauritius", code: "MU" },
  { name: "Maldives", code: "MV" },
  { name: "Malawi", code: "MW" },
  { name: "Mexico", code: "MX" },
  { name: "Malaysia", code: "MY" },
  { name: "Mozambique", code: "MZ" },
  { name: "Namibia", code: "NA" },
  { name: "New Caledonia", code: "NC" },
  { name: "Niger", code: "NE" },
  { name: "Norfolk Island", code: "NF" },
  { name: "Nigeria", code: "NG" },
  { name: "Nicaragua", code: "NI" },
  { name: "Netherlands", code: "NL" },
  { name: "Holland", code: "NL" },
  { name: "The Netherlands", code: "NL" },
  { name: "Kingdom of the Netherlands", code: "NL" },
  { name: "Norway", code: "NO" },
  { name: "Nepal", code: "NP" },
  { name: "Nauru", code: "NR" },
  { name: "Niue", code: "NU" },
  { name: "New Zealand", code: "NZ" },
  { name: "Oman", code: "OM" },
  { name: "Panama", code: "PA" },
  { name: "Peru", code: "PE" },
  { name: "French Polynesia", code: "PF" },
  { name: "Papua New Guinea", code: "PG" },
  { name: "Philippines", code: "PH" },
  { name: "The Philippines", code: "PH" },
  { name: "Philippine", code: "PH" },
  { name: "Pakistan", code: "PK" },
  { name: "Poland", code: "PL" },
  { name: "St Pierre & Miquelon", code: "PM" },
  { name: "Pitcairn", code: "PN" },
  { name: "Puerto Rico", code: "PR" },
  { name: "Palestine", code: "PS" },
  { name: "Portugal", code: "PT" },
  { name: "Palau", code: "PW" },
  { name: "Paraguay", code: "PY" },
  { name: "Qatar", code: "QA" },
  { name: "Réunion", code: "RE" },
  { name: "Romania", code: "RO" },
  { name: "Serbia", code: "RS" },
  { name: "Russia", code: "RU" },
  { name: "Russian Federation", code: "RU" },
  { name: "Russian", code: "RU" },
  { name: "Rwanda", code: "RW" },
  { name: "Saudi Arabia", code: "SA" },
  { name: "Solomon Islands", code: "SB" },
  { name: "Seychelles", code: "SC" },
  { name: "Sudan", code: "SD" },
  { name: "Sweden", code: "SE" },
  { name: "Singapore", code: "SG" },
  { name: "St Helena", code: "SH" },
  { name: "Slovenia", code: "SI" },
  { name: "Svalbard & Jan Mayen", code: "SJ" },
  { name: "Slovakia", code: "SK" },
  { name: "Sierra Leone", code: "SL" },
  { name: "San Marino", code: "SM" },
  { name: "Senegal", code: "SN" },
  { name: "Somalia", code: "SO" },
  { name: "Suriname", code: "SR" },
  { name: "South Sudan", code: "SS" },
  { name: "Sao Tome & Principe", code: "ST" },
  { name: "São Tomé and Príncipe", code: "ST" },
  { name: "Sao Tome and Principe", code: "ST" },
  { name: "El Salvador", code: "SV" },
  { name: "St Maarten (Dutch)", code: "SX" },
  { name: "Syria", code: "SY" },
  { name: "Eswatini (Swaziland)", code: "SZ" },
  { name: "Eswatini", code: "SZ" },
  { name: "Swaziland", code: "SZ" },
  { name: "Kingdom of Eswatini", code: "SZ" },
  { name: "Turks & Caicos Is", code: "TC" },
  { name: "Chad", code: "TD" },
  { name: "French S. Terr.", code: "TF" },
  { name: "Togo", code: "TG" },
  { name: "Thailand", code: "TH" },
  { name: "Tajikistan", code: "TJ" },
  { name: "Tokelau", code: "TK" },
  { name: "East Timor", code: "TL" },
  { name: "Timor-Leste", code: "TL" },
  { name: "Democratic Republic of Timor-Leste", code: "TL" },
  { name: "Turkmenistan", code: "TM" },
  { name: "Tunisia", code: "TN" },
  { name: "Tonga", code: "TO" },
  { name: "Turkey", code: "TR" },
  { name: "Trinidad & Tobago", code: "TT" },
  { name: "Trinidad and Tobago", code: "TT" },
  { name: "T&T", code: "TT" },
  { name: "Tuvalu", code: "TV" },
  { name: "Taiwan", code: "TW" },
  { name: "Tanzania", code: "TZ" },
  { name: "Ukraine", code: "UA" },
  { name: "Uganda", code: "UG" },
  { name: "US minor outlying islands", code: "UM" },
  { name: "United States", code: "US" },
  { name: "United States of America", code: "US" },
  { name: "USA", code: "US" },
  { name: "America", code: "US" },
  { name: "US", code: "US" },
  { name: "United Kingdom", code: "GB" },
  { name: "UK", code: "GB" },
  { name: "Great Britain", code: "GB" },
  { name: "Britain", code: "GB" },
  { name: "England", code: "GB" },
  { name: "Scotland", code: "GB" },
  { name: "Wales", code: "GB" },
  { name: "Northern Ireland", code: "GB" },
  { name: "Uruguay", code: "UY" },
  { name: "Uzbekistan", code: "UZ" },
  { name: "Vatican City", code: "VA" },
  { name: "Vatican", code: "VA" },
  { name: "Holy See", code: "VA" },
  { name: "Vatican City State", code: "VA" },
  { name: "Korea", code: "KR" },
  { name: "Korea (North)", code: "KP" },
  { name: "Korea (South)", code: "KR" },
  { name: "Korea, North", code: "KP" },
  { name: "Korea, South", code: "KR" },
  { name: "Republic of Korea", code: "KR" },
  { name: "North Korea", code: "KP" },
  { name: "South Korea", code: "KR" },
  { name: "Republic of North Korea", code: "KP" },
  { name: "Republic of South Korea", code: "KR" },
  { name: "Taiwan", code: "TW" },
  { name: "Taiwan, Province of China", code: "TW" },
  { name: "China, Taiwan", code: "TW" },
  { name: "China, Taiwan Province of China", code: "TW" },
  { name: "Korea, Republic of", code: "KR" },
  { name: "St Vincent", code: "VC" },
  { name: "Saint Vincent", code: "VC" },
  { name: "St. Vincent", code: "VC" },
  { name: "Saint Vincent and the Grenadines", code: "VC" },
  { name: "St Vincent and the Grenadines", code: "VC" },
  { name: "Venezuela", code: "VE" },
  { name: "Myanmar", code: "MM" },
  { name: "myanmar", code: "MM" },
  { name: "Burma", code: "MM" },
  { name: "Burma (Myanmar)", code: "MM" },
  { name: "Burma (Myanmar)", code: "MM" },
  { name: "Virgin Islands (UK)", code: "VG" },
  { name: "Virgin Islands (US)", code: "VI" },
  { name: "Vietnam", code: "VN" },
  { name: "Viet Nam", code: "VN" },
  { name: "Vanuatu", code: "VU" },
  { name: "Wallis & Futuna", code: "WF" },
  { name: "Samoa (western)", code: "WS" },
  { name: "Yemen", code: "YE" },
  { name: "Mayotte", code: "YT" },
  { name: "South Africa", code: "ZA" },
  { name: "RSA", code: "ZA" },
  { name: "Republic of South Africa", code: "ZA" },
  { name: "Zambia", code: "ZM" },
  { name: "Zimbabwe", code: "ZW" },
];

const regionDisplayNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

const getRenderableCountryName = (country: CountryDefinition) => {
  const displayName = regionDisplayNames?.of(country.code.toUpperCase());
  return displayName ?? country.name;
};

export const RenderableCountries: CountryDefinition[] = Array.from(
  Countries.reduce((countryMap, country) => {
    if (!countryMap.has(country.code)) {
      countryMap.set(country.code, {
        code: country.code,
        name: getRenderableCountryName(country),
      });
    }

    return countryMap;
  }, new Map<string, CountryDefinition>())
).map(([, country]) => country);

export const countryCodeMap = (country: string) => {
  return Countries.find((c) => c.name === country)?.code;
};

export const FundingStage = [
  "Unfunded",
  "Series B",
  "Series C",
  "Series D",
  "Series E",
  "Series F",
  "Grant",
  "Angel",
  "Debt Financing",
  "Private Equity",
  "Corporate Round",
  "Venture",
  "Undisclosed",
];

export const EmptyCompanyDetails: Organization = {
  name: null,
  description: null,
  industries: [],
  headquarter_location: null,
  id: "",
  contact: null,
  logo_images: [],
  number_of_employees: null,
  funding: null,
};

export const EmptyPersonDetails: EnrichedProfile = {
  first_name: null,
  middle_name: null,
  last_name: null,
  images: [],
  location: null,
  contact: null,
  current_employment: null,
};

export const PLACEHOLDER_EMAIL = "person@company.com";

export enum LeadFilterOptionsEnum {
  HIGH_INTENT = "high_intent",
  WORKFORCE_SIGNALS = "workforce",
  COMPANY_GROWTH = "company_growth",
  RELATIONSHIP_NETWORK = "event_and_partnership",
  COMPETITIVE_INTELLIGENCE = "competitive_intelligence",
  CUSTOM_TRIGGER = "custom_triggers",
  IDEAL_CUSTOMER_ACTIVITY = "ideal_customer_activity",
}

export enum QualifiedLeadViewEnum {
  SCOUT = "scout",
  MANUAL = "manual",
  IN_QUEUE = "in_queue",
}

const leadIntentFilter: Map<LeadFilterOptionsEnum, string> = new Map([
  [LeadFilterOptionsEnum.HIGH_INTENT, "High-Intent Opportunities"],
  [LeadFilterOptionsEnum.COMPANY_GROWTH, "Company Growth Signals"],
  [LeadFilterOptionsEnum.RELATIONSHIP_NETWORK, "Event and Partnership Signals"],
  [LeadFilterOptionsEnum.WORKFORCE_SIGNALS, "Workforce Signals"],
  [LeadFilterOptionsEnum.COMPETITIVE_INTELLIGENCE, "Competitive Intelligence"],
  [LeadFilterOptionsEnum.CUSTOM_TRIGGER, "Custom Triggers"],
  [LeadFilterOptionsEnum.IDEAL_CUSTOMER_ACTIVITY, "Ideal Customer Activity"],
]);

const visibleLeadIntentMapping: Map<string, string> = new Map([
  [LeadFilterOptionsEnum.IDEAL_CUSTOMER_ACTIVITY, "Watchlist"],
]);

const reverseLeadIntentFilter: Map<string, LeadFilterOptionsEnum> = new Map([
  ...Array.from(leadIntentFilter.entries()).map(([key, value]) => [value, key] as [string, LeadFilterOptionsEnum]),
]);

export const leadFilterMap = (option: LeadFilterOptionsEnum) => {
  return visibleLeadIntentMapping.get(option) || leadIntentFilter.get(option);
};

export const LeadTabMapToEnum = (option: CompanyLeadTab) => {
  return reverseLeadIntentFilter.get(option);
};
