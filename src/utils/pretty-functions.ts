import {
  durationMap,
  DurationOptionEnums,
  networkMap,
  NetworkOptionEnums,
  StatusOptionsEnums,
  scoreMap,
  ScoreOptionEnums,
  statusMap,
} from "./constants";

export function formatPhoneNumber(phone: string): string {
  const sanitizedPhone = phone.replace(/\D/g, "");

  if (sanitizedPhone.length === 10) {
    return `${sanitizedPhone.slice(0, 5)} ${sanitizedPhone.slice(5)}`;
  } else if (sanitizedPhone.length === 12) {
    return `+${sanitizedPhone.slice(0, 2)} ${sanitizedPhone.slice(2, 7)} ${sanitizedPhone.slice(7)}`;
  } else {
    throw new Error("Invalid phone number length. Must be 10 or 12 digits.");
  }
}

export const formatString = (value: string): string => {
  return value.charAt(0).toUpperCase() + value.slice(1).split("-")[0];
};

export const capitalizeFirstLetter = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1);
};

export function selectedFilterName(filter: string, selectedFilterOption: string): string {
  switch (filter) {
    case "score-filter":
      if (selectedFilterOption === ScoreOptionEnums.ALL_SCORES) return "Score";
      return scoreMap(selectedFilterOption as ScoreOptionEnums).range;
    case "duration-filter":
      if (selectedFilterOption === DurationOptionEnums.ALL) return "Time";
      return durationMap(selectedFilterOption as DurationOptionEnums);
    case "network-filter":
      if (selectedFilterOption === NetworkOptionEnums.ALL) return "Network";
      return networkMap(selectedFilterOption as NetworkOptionEnums);
    case "status-filter":
      if (selectedFilterOption === "all") return "Status";
      return statusMap(selectedFilterOption as StatusOptionsEnums);
    default:
      return selectedFilterOption.charAt(0).toLocaleUpperCase() + selectedFilterOption.slice(1).split("-")[0];
  }
}
