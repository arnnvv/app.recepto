import { InteractionType } from "@utils/constants/enums";

export type ICPPaginationMetadata = {
  page: number;
  count: number;
  total_page: number;
  total: number;
};

export type ICP = {
  id: string;
  user: {
    name: string | null;
    title: string | null;
    company: string | null;
    photo_url: string | null;
    linkedin_url: string | null;
  };
  action_type: InteractionType;
  intent_type: string | null;
  score: number;
  post: {
    author: string | null;
    post_url: string;
    content: string;
    created_at: string;
  };
  reason: string | null;
  is_active: boolean;
  is_saved: boolean;
  created_at: string;
};

export type ICPProfile = {
  name: string | null;
  title: string | null;
  company: string | null;
  photo_url: string | null;
  linkedin_url: string;
  is_active: boolean;
};

export type ICPStats = {
  profile: {
    current_profile: number;
    total_profiles: number;
  };
  interactions: {
    total: number;
    change_this_week: {
      value: number;
      percentage: number;
      is_positive: boolean;
    };
  };
  active_accounts: {
    total: number;
    change_this_week: {
      value: number;
      percentage: number;
      is_positive: boolean;
    };
  };
  intent_detected: {
    total: number;
    change_this_week: {
      value: number;
      percentage: number;
      is_positive: boolean;
    };
  };
};
