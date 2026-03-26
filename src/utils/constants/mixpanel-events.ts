export const AuthEvent = {
  SignIn: "sign_in",
  SignOut: "sign_out",
  SignUp: "sign_up",
};

export const LeadUtilityEvent = {
  FilterChange: "filter_change",
  SearchQuery: "search_query",
  SignalChange: "signal_change",
};

export const CRMEvents = {
  Comment: "crm_comment_added",
  StatusChange: "crm_status_change",
  HoveredViewLead: "crm_hovered_view_lead",
  ClickedViewLead: "crm_clicked_view_lead",
  FilterChange: "crm_status_filter_change",
  OpenedContactDetails: "crm_opened_contact_details",
  OpenedLinkedin: "crm_opened_linkedin",
  CopiedOpeningMessage: "crm_copied_opening_message",
  EmailFollowUp: "crm_email_follow_up",
  WhatsappFollowUp: "crm_whatsapp_follow_up",
  CopiedEmail: "crm_copied_email",
  CopiedPhone: "crm_copied_phone",
  ExportDataClicked: "crm_export_data_clicked",
  ExportFormatSelected: "crm_export_format_selected",
  ExportCompleted: "crm_export_completed",
};

export const QualifiedLeadEvents = {
  EmojiSelected: "qualified_lead_emoji_selected",
};

// Campaign Management Events
export const CampaignEvents = {
  CampaignListViewed: "campaign_list_viewed",
  CampaignListRowClicked: "campaign_list_row_clicked",
  CampaignDetailViewed: "campaign_detail_viewed",
  CampaignBackClicked: "campaign_back_clicked",
  CampaignReadyClicked: "campaign_ready_clicked",
  CampaignExportOpened: "campaign_export_opened",
  CampaignExportCompleted: "campaign_export_completed",
  CampaignExportCancelled: "campaign_export_cancelled",
  CampaignExportFormatChanged: "campaign_export_format_changed",
  CampaignExportTypeChanged: "campaign_export_type_changed",
  CampaignLeadRowClicked: "campaign_lead_row_clicked",
  CampaignLeadRowSelected: "campaign_lead_row_selected",
  CampaignSearchPerformed: "campaign_search_performed",
  CampaignSearchCleared: "campaign_search_cleared",
  SmartListBuilderCreditChanged: "smart_list_builder_credit_changed",
  AddFirstLeadClicked: "add_first_lead_clicked",
  SmartBuilderSummaryOpened: "smart_builder_summary_opened",
};

// Lead Management Actions
export const LeadActionEvent = {
  UnlockButtonClicked: "lead_unlock_button_clicked",
  UnlockContactDetails: "lead_unlock_contact_details",
  ArchiveLead: "lead_archive_clicked",
  UnarchiveLead: "lead_unarchive_clicked",
  ShortlistLead: "lead_shortlist_clicked",
  UnshortlistLead: "lead_unshortlist_clicked",
  ShareLead: "lead_share_clicked",
  CopyLeadLink: "lead_copy_link_clicked",
  ShowFeedback: "lead_feedback_clicked",
  ViewLeadDetails: "lead_view_details_clicked",
  ContactRequested: "lead_contact_requested",
  FreeUnlockUsed: "lead_free_unlock_used",
  MarkAsContacted: "lead_mark_as_contacted",
  LeadCardClicked: "lead_card_clicked",
  ReasonExpanded: "lead_reason_expanded",
  MessageExpanded: "lead_message_expanded",
};

// Platform Integration Events
export const PlatformEvent = {
  ChromeExtensionInstall: "chrome_extension_install_clicked",
  WhatsappActivate: "whatsapp_activate_clicked",
  WhatsappRefresh: "whatsapp_refresh_clicked",
  WhatsappGroupAdd: "whatsapp_group_add_clicked",
  WhatsappLoginClicked: "whatsapp_login_clicked",
  SlackActivate: "slack_activate_clicked",
  SlackRefresh: "slack_refresh_clicked",
  SlackWorkspaceAdd: "slack_workspace_add_clicked",
  SlackWorkspaceSelect: "slack_workspace_selected",
  SlackWorkspaceToggle: "slack_workspace_toggled",
  SlackChannelToggle: "slack_channel_toggled",
  SlackLoginClicked: "slack_login_clicked",
  PlatformBannerDismiss: "platform_banner_dismiss_clicked",
  PlatformBannerAction: "platform_banner_action_clicked",
  FeatureRequest: "feature_request_clicked",
};

// Purchase and Credit Events
export const PurchaseEvent = {
  BuyCreditsClicked: "buy_credits_clicked",
  ProceedToPayment: "proceed_to_payment_clicked",
  ValidityChanged: "validity_changed",
  CreditModalOpened: "credit_modal_opened",
  ViewCreditHistory: "view_credit_history_clicked",
  MeetingBooked: "meeting_booked",
};

// Navigation and UI Events
export const NavigationEvent = {
  SidebarToggle: "sidebar_toggle_clicked",
  FilterExpanded: "filter_expanded",
  FilterCleared: "filter_cleared",
  FilterRemoved: "filter_removed",
  TabChanged: "tab_changed",
  ModalOpened: "modal_opened",
  ModalClosed: "modal_closed",
  DropdownOpened: "dropdown_opened",
  SearchCleared: "search_cleared",
  BackNavigation: "back_navigation_clicked",
  ExternalLinkClicked: "external_link_clicked",
  BreadcrumbClicked: "breadcrumb_clicked",
  TooltipOpened: "tooltip_opened",
};

// Configuration and Settings Events
export const ConfigurationEvent = {
  SaveConfiguration: "configuration_save_clicked",
  ConfigurationChanged: "configuration_changed",
  LogoutClicked: "logout_clicked",
  LogoutConfirmed: "logout_confirmed",
  UserProfileOpened: "user_profile_opened",
  SettingsOpened: "settings_opened",
  FAQsOpened: "faqs_opened",
  WalkthroughStarted: "walkthrough_started",
  IntentExampleAdded: "intent_example_added",
  CompetitorAdded: "competitor_added",
  ICPAdded: "icp_added",
  TeamMemberInvited: "team_member_invited",
  PasswordChanged: "password_changed",
  EmailUpdated: "email_updated",
  NotificationSettingsChanged: "notification_settings_changed",
};

// Contact Action Events
export const ContactActionEvent = {
  DraftAIClicked: "draft_ai_clicked",
  EmailDraftOpened: "email_draft_opened",
  WhatsappDraftOpened: "whatsapp_draft_opened",
  LinkedinDraftOpened: "linkedin_draft_opened",
  SlackDraftOpened: "slack_draft_opened",
  ContactReported: "contact_reported",
  ReportReasonSelected: "report_reason_selected",
  OpeningNoteRequested: "opening_note_requested",
  ContactInfoCopied: "contact_info_copied",
};

// Watchlist Events
export const WatchlistEvent = {
  ProfileAdded: "watchlist_profile_added",
  ProfileRemoved: "watchlist_profile_removed",
  ProfileImported: "watchlist_profile_imported",
  MetricCardClicked: "watchlist_metric_card_clicked",
  AddPeopleClicked: "watchlist_add_people_clicked",
  ViewProfileClicked: "watchlist_view_profile_clicked",
  SaveProfileClicked: "watchlist_save_profile_clicked",
  ViewPostClicked: "watchlist_view_post_clicked",
};

// Social Media and External Events
export const SocialMediaEvent = {
  LinkedinProfileOpened: "linkedin_profile_opened",
  LinkedinCompanyOpened: "linkedin_company_opened",
  TwitterProfileOpened: "twitter_profile_opened",
  FacebookProfileOpened: "facebook_profile_opened",
  WebsiteOpened: "website_opened",
  SocialPostOpened: "social_post_opened",
};

export const SupportChatEvent = {
  SupportChatOpened: "support_chat_opened",
  SupportChatClosed: "support_chat_closed",
  SupportChatMessageSent: "support_chat_message_sent",
};
