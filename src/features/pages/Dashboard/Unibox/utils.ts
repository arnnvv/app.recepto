import { handleLeadTime } from "@utils/date";
import type { SequenceStatusType } from "@components/SequenceStatus";
import type { UniboxItem } from "./types";
import type { UniboxItemResponse, OutboxProspectResponse } from "@app/services/api/backend/unibox";

export function transformApiDataToUniboxItem(apiItem: UniboxItemResponse): UniboxItem {
  const apiSubject = (apiItem as UniboxItemResponse & { subject?: string | null }).subject ?? undefined;
  const apiContent = (apiItem as UniboxItemResponse & { content?: string | null }).content ?? "";
  const play = (apiItem as UniboxItemResponse & { play?: { id?: string; title?: string | null } }).play;
  const playTitle = play?.title ?? undefined;
  const playId = play?.id ?? undefined;
  const sequenceStep = (apiItem as UniboxItemResponse & { sequence_step?: number | null }).sequence_step ?? undefined;

  const normalizeStatus = (status: string): SequenceStatusType => {
    const normalized = status.toLowerCase();
    if (/error|fail|blocked/.test(normalized)) return "error";
    if (/pause|paused|stopped|hold|on hold/.test(normalized)) return "paused";
    if (/completed|done|replied|reply|responded|success|sent/.test(normalized)) return "completed";
    return "running";
  };

  const status = normalizeStatus(apiItem.sequence_status.status);
  const displayStatus = apiItem.sequence_status.status;

  return {
    id: apiItem.id,
    sourceType: apiItem.reply_received_on,
    folder: "inbox",
    direction: "in",
    recipient: {
      name: apiItem.prospect.name,
      avatarUrl: apiItem.prospect.photo_url || "",
      email: apiItem.prospect.emails?.[0] || undefined,
      linkedinUrl: apiItem.prospect.linkedins?.[0] || undefined,
      emails: apiItem.prospect.emails,
      linkedins: apiItem.prospect.linkedins,
      phones: apiItem.prospect.phones,
      company: apiItem.prospect.company,
      designation: apiItem.prospect.designation,
      country: apiItem.country ?? undefined,
    },
    snippet: apiContent,
    subject: apiSubject,
    content: apiContent,
    engagement: { opens: 0, clicks: 0, replies: 0 },
    label: apiItem.label || "Unclassified",
    date: apiItem.updated_at,
    sourceStage: `${apiItem.sequence_status.status} - Step ${apiItem.sequence_status.steps_completed} of ${apiItem.sequence_status.steps_total}`,
    archived: false,
    leadShortCode: apiItem.short_code,
    company: apiItem.prospect.company,
    designation: apiItem.prospect.designation,
    country: apiItem.country ?? undefined,
    playTitle,
    playId,
    sequenceStep,
    stepsCompleted: apiItem.sequence_status.steps_completed,
    stepsTotal: apiItem.sequence_status.steps_total,
    sequenceStatus: status,
    displayStatus,
  };
}

export function parsePlayInfo(
  sourceStage: string,
  playTitle?: string,
  sequenceStep?: number
): { playName: string; step?: string } {
  let step: string | undefined = sequenceStep != null ? String(sequenceStep) : undefined;
  let playName = playTitle || "";

  if (!playName || !step) {
    const s = sourceStage || "";
    if (!step) {
      const stageMatch = s.match(/Stage\s+([\d\.]+)/i);
      step = stageMatch ? stageMatch[1] : undefined;
    }
    if (!playName) {
      const ofIdx = s.toLowerCase().indexOf(" of ");
      playName = s || "";
      if (ofIdx > -1) {
        playName = s
          .slice(ofIdx + 4)
          .replace(/^\s*-+\s*/i, "")
          .trim();
      }
      if (/outside\s+/i.test(s)) {
        playName = s.replace(/outside\s+/i, "").trim();
      }
    }
  }

  return { playName, step };
}

export function transformOutboxApiDataToUniboxItem(apiItem: OutboxProspectResponse): UniboxItem {
  const apiSubject = apiItem.subject ?? undefined;
  const apiContent = apiItem.content ?? "";
  const playId = apiItem.play?.id ?? undefined;
  const playTitle = apiItem.play?.title ?? undefined;
  const sequenceStep = apiItem.sequence_step;

  const normalizeStatus = (status: string): SequenceStatusType => {
    const normalized = status.toLowerCase();
    if (/error|fail|blocked/.test(normalized)) return "error";
    if (/pause|paused|stopped|hold|on hold/.test(normalized)) return "paused";
    if (/completed|done|replied|reply|responded|success|sent/.test(normalized)) return "completed";
    return "running";
  };

  const status = normalizeStatus(apiItem.sequence_status.status);
  const displayStatus = apiItem.sequence_status.status;
  const primaryChannel = apiItem.channel?.[0] || "email";

  return {
    id: apiItem.id,
    sourceType: primaryChannel,
    folder: "outbox",
    direction: "out",
    recipient: {
      name: apiItem.prospect.name,
      avatarUrl: apiItem.prospect.photo_url || "",
      email: apiItem.prospect.emails?.[0] || undefined,
      linkedinUrl: apiItem.prospect.linkedins?.[0] || undefined,
      emails: apiItem.prospect.emails,
      linkedins: apiItem.prospect.linkedins,
      phones: apiItem.prospect.phones,
      company: apiItem.prospect.company,
      designation: apiItem.prospect.designation,
      country: apiItem.country || undefined,
    },
    snippet: apiContent,
    subject: apiSubject,
    content: apiContent,
    engagement: { opens: 0, clicks: 0, replies: 0 },
    label: "Unclassified",
    date: apiItem.updated_at,
    sourceStage: `${apiItem.sequence_status.status} - Step ${apiItem.sequence_status.steps_completed} of ${apiItem.sequence_status.steps_total}`,
    archived: false,
    leadShortCode: apiItem.short_code,
    company: apiItem.prospect.company,
    designation: apiItem.prospect.designation,
    country: apiItem.country || undefined,
    playTitle,
    playId,
    sequenceStep,
    stepsCompleted: apiItem.sequence_status.steps_completed,
    stepsTotal: apiItem.sequence_status.steps_total,
    sequenceStatus: status,
    displayStatus,
    channels: apiItem.channel,
  };
}

export function resolvePlayDisplayName(
  playId: string | undefined,
  sourceStage: string,
  playTitle: string | undefined,
  sequenceStep: number | undefined,
  instanceById: Map<string, { title: string }>
): string {
  if (playId) {
    const instance = instanceById.get(playId);
    if (instance?.title) return instance.title;
  }
  const { playName } = parsePlayInfo(sourceStage, playTitle, sequenceStep);
  return playName || "Play";
}

/** Check if a message is unread (reply received within last 2 days) */
export function isUnreadMessage(dateString: string): boolean {
  const messageDate = handleLeadTime(dateString);
  const currentDate = new Date();
  const diffInMs = currentDate.getTime() - messageDate.getTime();
  const diffInDays = diffInMs / (1000 * 60 * 60 * 24);
  return diffInDays <= 2;
}
