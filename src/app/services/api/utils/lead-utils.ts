import {
  Countries,
  DurationOptionEnums,
  NetworkOptionEnums,
  QualifiedLeadViewEnum,
  ScoreOptionEnums,
  ScoreValueEnum,
  SignalTypeEnum,
} from "@utils/constants";
import type { FetchLeadsParams } from "../backend/leads";
import { Lead } from "@app/types";
import { handleLeadTime } from "@utils/date";
import { DAY2, MONTH, WEEK, YEAR } from "@utils/constants/time";

type LeadFilters = {
  networkFilter: NetworkOptionEnums;
  scoreFilter: ScoreOptionEnums;
  durationFilter: DurationOptionEnums;
  signalType: SignalTypeEnum;
  companyPlayId: string | null;
};

export const matchPaginationFilters = (
  companyId: string | undefined,
  scoreFilter: ScoreOptionEnums,
  companyPlayId: string | null,
  page: number,
  cacheArgs: Required<FetchLeadsParams>
) => {
  if (companyId !== cacheArgs.companyId) {
    return false;
  }
  if (page !== cacheArgs.page) {
    return false;
  }

  // const isNetworkMatch =
  //   cacheArgs.networkFilter === NetworkOptionEnums.ALL || cacheArgs.networkFilter === networkFilter;

  const isView = cacheArgs.view;

  const cacheScoreIndex = Object.values(ScoreOptionEnums).indexOf(cacheArgs.scoreFilter);
  const scoreIndex = Object.values(ScoreOptionEnums).indexOf(scoreFilter);
  const isScoreMatch = cacheArgs.scoreFilter === ScoreOptionEnums.ALL_SCORES || scoreIndex >= cacheScoreIndex;
  // const cacheDurationIndex = Object.values(DurationOptionEnums).indexOf(cacheArgs.durationFilter);
  // const durationIndex = Object.values(DurationOptionEnums).indexOf(durationFilter);
  // const isDurationMatch = cacheArgs.durationFilter === DurationOptionEnums.ALL || durationIndex <= cacheDurationIndex;
  // const signalTypeMatch = cacheArgs.signalType == signalType;

  const isManualView = isView === QualifiedLeadViewEnum.MANUAL;
  const isInQueue = cacheArgs.view === QualifiedLeadViewEnum.IN_QUEUE;

  if (isManualView) {
    const matchesManualCompanyPlay = !cacheArgs.companyPlayId || cacheArgs.companyPlayId === companyPlayId;
    if (isScoreMatch && matchesManualCompanyPlay) {
      return true;
    }
    return false;
  }

  if (isInQueue) {
    const isInQueueAllCache = !cacheArgs.companyPlayId;
    const matchesInQueueCompanyPlay = !cacheArgs.companyPlayId || cacheArgs.companyPlayId === companyPlayId;
    if (matchesInQueueCompanyPlay || isInQueueAllCache) {
      return true;
    }
    return false;
  }

  // return isNetworkMatch && isScoreMatch && isDurationMatch && signalTypeMatch && isLeadFilterMatch && isCompanyPlayIdMatch;
};

export const matchScoutUnlockedFilters = (
  companyId: string | undefined,
  companyPlayId: string | null,
  page: number,
  cacheArgs: Required<FetchLeadsParams>
) => {
  if (companyId !== cacheArgs.companyId) {
    return false;
  }
  if (page !== cacheArgs.page) {
    return false;
  }

  const isScoutUnlocked = cacheArgs.view === QualifiedLeadViewEnum.SCOUT;
  const isScoutUnlockedAllCache = !cacheArgs.companyPlayId;
  const matchesScoutUnlockedCompanyPlay = !cacheArgs.companyPlayId || cacheArgs.companyPlayId === companyPlayId;
  if (isScoutUnlocked && (isScoutUnlockedAllCache || matchesScoutUnlockedCompanyPlay)) {
    return true;
  }
  return false;
};

export const findFilters = (lead: Lead) => {
  const filter: LeadFilters = {
    networkFilter: NetworkOptionEnums.ALL,
    scoreFilter: ScoreOptionEnums.ALL_SCORES,
    durationFilter: DurationOptionEnums.ALL,
    signalType: SignalTypeEnum.SALES_SIGNAL,
    companyPlayId: null,
  };

  if (lead.network === "ripple") {
    filter.networkFilter = NetworkOptionEnums.RIPPLE_NETWORK;
  } else if (lead.network === "personal") {
    filter.networkFilter = NetworkOptionEnums.ORG_NETWORK;
  }

  if (lead.play?.id) {
    filter.companyPlayId = lead.play.id;
  }

  const ratingFilterMapping: Map<ScoreValueEnum, ScoreOptionEnums> = new Map([
    [ScoreValueEnum.VERY_HIGH, ScoreOptionEnums.VERY_HIGH],
    [ScoreValueEnum.GREAT, ScoreOptionEnums.GREAT],
    [ScoreValueEnum.EXPLORATIVE, ScoreOptionEnums.EXPLORATIVE],
  ]);

  for (const [scoreValue, scoreOption] of ratingFilterMapping.entries()) {
    if (lead.rating >= scoreValue) {
      filter.scoreFilter = scoreOption;
      break;
    }
  }
  const leadTime = handleLeadTime(lead.content.created_at).getTime();
  const currTime = new Date().getTime();
  if (currTime - leadTime < DAY2) {
    filter.durationFilter = DurationOptionEnums.LAST_DAY;
  } else if (currTime - leadTime < WEEK) {
    filter.durationFilter = DurationOptionEnums.LAST_WEEK;
  } else if (currTime - leadTime < MONTH) {
    filter.durationFilter = DurationOptionEnums.LAST_MONTH;
  } else if (currTime - leadTime < YEAR) {
    filter.durationFilter = DurationOptionEnums.LAST_YEAR;
  }

  if (lead.source === "web") {
    filter.signalType = SignalTypeEnum.ICP_TRIGGER;
  }

  return filter;
};

export const getCountryCodeFromCountry = (country: string) => {
  const countryCode = Countries.find((countryObj) => countryObj.name === country)?.code;
  if (!countryCode) {
    return "ZZ";
  }
  return countryCode;
};
