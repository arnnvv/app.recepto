/**
 * @deprecated Use types from @app/types/model/outreach-activity and GET /v1/lead/:leadId/outreach-activity instead.
 * Lead Activity Timeline — legacy types for the Activity Details tab (dummy API shape).
 */

/** Intuitive activity tag — displayed as a badge in the timeline header row */
export type LeadActivityTimelineTag = "sent" | "manually_sent" | "scheduled" | "opened" | "replied" | "bounced";

/** Single email/activity entry in the timeline */
export type LeadActivityTimelineItem = {
  /** Unique id for the activity (e.g. from backend) */
  id: string;
  /** Display label, e.g. "Follow-up email sent", "Initial email sent" */
  activity_type_label: string;
  /** Optional sequence info, e.g. "Email Sequence: 2" */
  sequence_label?: string;
  /** Intuitive tag(s) shown as badges in the header row, e.g. "Sent", "Manually sent", "Scheduled" */
  tags?: LeadActivityTimelineTag[];
  /** ISO 8601 or display-ready date string; shown right-aligned in the header row */
  created_at: string;
  /** Sender info for the email card */
  sender: {
    /** Initials for avatar (e.g. "SH") */
    initials: string;
    /** Sender email address */
    email: string;
  };
  /** Recipient email; displayed as "To: {recipient_email}" */
  recipient_email: string;
  /** Email subject line */
  subject: string;
  /** Email body — plain text or HTML; support for expand/collapse in UI */
  body: string;
  /** Channel/platform, e.g. "email" | "linkedin" (for future use) */
  platform?: "email" | "linkedin";
};

/** API response: list of timeline items (chronological order, newest first or as backend provides) */
export type LeadActivityTimelineResponse = LeadActivityTimelineItem[];
