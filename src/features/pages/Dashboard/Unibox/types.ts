import type { LabelType } from "./components/Label";

/** Canonical item type for Unibox rows */
export interface RecipientInfo {
  name: string;
  avatarUrl: string;
  email?: string;
  linkedinUrl?: string;
  emails?: string[];
  linkedins?: string[];
  phones?: string[];
  company?: string;
  designation?: string;
  country?: string | null;
}

export interface EngagementInfo {
  opens: number;
  clicks: number;
  replies: number;
}

export interface UniboxItem {
  id: string;
  sourceType: "email" | "linkedin" | "whatsapp" | "slack";
  folder: "inbox" | "outbox";
  direction: "in" | "out";
  recipient: RecipientInfo;
  snippet: string;
  subject?: string;
  content?: string;
  engagement: EngagementInfo;
  label: LabelType;
  date: string;
  sourceStage: string;
  archived: boolean;
  leadShortCode: string;
  company?: string;
  designation?: string;
  country?: string;
  playTitle?: string;
  /** Play/instance id from API; used to resolve instance name for Lead From display */
  playId?: string;
  sequenceStep?: number;
  stepsCompleted?: number;
  stepsTotal?: number;
  sequenceStatus?: SequenceStatusType;
  displayStatus?: string;
  channels?: Array<"email" | "linkedin" | "whatsapp" | "slack">;
}

export const PAGE_SIZE = 25;
