export type SenderWizardMode = "add" | "reconnect";

export type AccountItem = {
  id: string;
  name: string;
  email: string;
  status: string;
  initials: string;
  color: string;
  hasEmail?: boolean;
  isEmailConnected?: boolean;
  hasLinkedIn?: boolean;
  isLinkedInConnected?: boolean;
  profilePic?: string | null;
};
