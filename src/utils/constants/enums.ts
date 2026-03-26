export enum Platform {
  WHATSAPP = "whatsapp",
  SLACK = "slack",
  SOCIAL_MEDIA = "social_media",
  WEB = "web",
  ALL = "all",
}

export enum PlatformStatus {
  INEXISTENT = "inexistent", // channel does not exist
  INITIAL = "initial", // channel created
  INTEGRATED = "integrated", // groups is fetched
  ONGOING = "ongoing", // select groups
  ACTIVE = "active", // groups selected and listener active
  INACTIVE = "inactive", // channel is inactive, go to login again
}

export enum LeadType {
  TRIGGER = "trigger",
  SIGNAL = "signal",
}

export enum InteractionType {
  Like = "like",
  Comment = "comment",
  Repost = "repost",
  Post = "post",
}

// inexistent -> initial -> intent_filtering -> intent_filtering_done/integrated -> ongoing -> active
// inactive -> active

export enum FeedbackType {
  GENERAL = "general",
  LOW_LIKED = "low_liked",
  HIGH_DISLIKED = "high_disliked",
}

export enum BadFeedback {
  NOT_RELEVANT = "not_relevant",
  POOR_QUALITY = "poor_quality",
  DUPLICATE = "duplicate",
  INTENT_NOT_GOOD = "intent_not_good",
  BAD_PROFILE = "bad_profile",
  OTHER = "other",
}

export enum CreditStatusEnum {
  FREE = "free",
  REDEEMED = "redeemed",
  EXPIRED = "expired",
  PAID = "paid",
}

export enum GoodFeedback {
  MATCH_REQUIREMENT = "match_requirement",
  BETTER_POTENTIAL = "better_potential",
  GOOD_BUDGET = "good_budget",
  OTHER = "other",
}

export enum WhatsappEventType {
  QR = "qr",
  STATUS_CHANGE = "status_change",
}

export enum SlackEventType {
  STATUS_CHANGE = "status_change",
}

export enum UserRole {
  ADMIN = "admin",
  USER = "user",
  SUPER_ADMIN = "super_admin",
}

export enum SignInMethod {
  EMAIL_PASSWORD = "email_password",
  GOOGLE = "google",
  SESSION = "session",
  EMAIL_OTP = "email_otp",
}

export enum LeadTriggerFrequency {
  EVERY_HOUR = "one_hour",
  EVERY_THREE_HOURS = "three_hours",
  REALTIME = "real_time",
}

export enum VALIDITY_ENUM {
  VALIDITY_30_DAYS = 30,
  VALIDITY_60_DAYS = 60,
  VALIDITY_90_DAYS = 90,
}

export enum UNLOCKED_CONTACT_STATUS {
  PROCESSING = "processing",
  ENRICHED = "enriched",
  REFUNDED = "refunded",
}

export enum ExportFileFormat {
  CSV = "csv",
  XLSX = "xlsx",
}

export enum ExportOptions {
  ALL = "all",
  PHONES = "phones",
  EMAILS = "emails",
  LINKEDINS = "linkedins",
}
