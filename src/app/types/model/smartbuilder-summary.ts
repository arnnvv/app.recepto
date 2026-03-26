import { StatWithWeeklyChange } from "./campaign";

export type SmartBuilderCampaign = {
  id: string;
  name: string;
  updates: {
    added: number;
    reach_outs: number;
    replies: number;
  };
};

export type SmartBuilderUnlock = {
  date: string;
  count: number;
};

export type SmartBuilderStats = {
  last_login: string;
  new_leads: StatWithWeeklyChange;
  emails_sent: StatWithWeeklyChange;
  email_replies: StatWithWeeklyChange;
  linkedin_sent: StatWithWeeklyChange;
  linkedin_replies: StatWithWeeklyChange;
  campaigns: SmartBuilderCampaign[];
  unlocks: SmartBuilderUnlock[];
};
