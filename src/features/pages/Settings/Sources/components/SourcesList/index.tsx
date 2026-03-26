import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useBlocker, BlockerFunction } from "react-router-dom";
import { useAppSelector } from "@store";
import { selectWhatsappStatus } from "@store/slices/whatsapp";
import { PlatformStatus } from "@utils/constants/enums";
import { selectIsSlackOngoing, selectSlackStatus } from "@store/slices/slack";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchLinkedinAccountsQuery } from "@services/api/backend/linkedin-accounts";
import { useFetchUserQuery } from "@services/api";
import LoadingIcons from "react-loading-icons";
import ModalWrapper from "@components/Modal";
import SourceWarningModal from "@components/SourceWarningModal";
import {
  selectSelectedExpiredWorkspaces,
  selectSlackPlatformState,
  SlackPlatformStateEnum,
} from "@store/slices/slack-platform";

// Icon imports
import WhatsappIcon from "@assets/icons/new/whatsapp.svg";
import SlackIcon from "@assets/icons/new/slack.svg";
import LinkedinIcon from "@assets/icons/new/linkedin.svg";
import XIcon from "@assets/icons/new/x.svg";
import GmailIcon from "@assets/icons/new/gmail.svg";
// import FacebookIcon from "@/app/assets/icons/facebook.svg";
// import InstagramIcon from "@/app/assets/icons/instagram.svg";
// import GoogleIcon from "@/app/assets/icons/google.svg";
// import MailIcon from "@/app/assets/icons/new/mail.svg";
// import GlobeIcon from "@/app/assets/icons/new/globe-gray.svg";
// import GenericCompanyIcon from "@/app/assets/icons/new/generic-company.svg";
// // New platform icons
import GitHubIcon from "@assets/icons/new/github.svg";
// import DiscourseIcon from "@/app/assets/icons/new/discourse.svg";
import RedditIcon from "@assets/icons/new/reddit.svg";
// import StackOverflowIcon from "@/app/assets/icons/new/stackoverflow.svg";
import YouTubeIcon from "@assets/icons/new/youtube.svg";
import DiscordIcon from "@assets/icons/new/discord.svg";
// import MediumIcon from "@/app/assets/icons/new/medium.svg";
// import DevToIcon from "@/app/assets/icons/new/devto.svg";
// import BevyIcon from "@/app/assets/icons/new/bevy.svg";
// import SkilljarIcon from "@/app/assets/icons/new/skilljar.svg";
// import InSidedIcon from "@/app/assets/icons/new/insided.svg";
// import IntercomIcon from "@/app/assets/icons/new/intercom.svg";
// import ShopifyIcon from "@/app/assets/icons/new/shopify.svg";
// import ExperienceCloudIcon from "@/app/assets/icons/new/experience-cloud.svg";
// import MeetupIcon from "@/app/assets/icons/new/meetup.svg";
// import KhorosIcon from "@/app/assets/icons/new/khoros.svg";
// import GradualIcon from "@/app/assets/icons/new/gradual.svg";
// import InfluitiveIcon from "@/app/assets/icons/new/influitive.svg";
import HubspotIcon from "@assets/icons/new/hubspot.svg";
import IntegrationsBannerImage from "@assets/images/settings/Integrations.png";

import EnhancedSourceCard, { EnhancedSourceCardProps } from "../SourceCard";
import Styles from "./index.module.scss";
import { useFetchChannelsQuery } from "@services/api/backend/channels";
import { useSlackRelogin } from "@hooks/slack-relogin";
import { useInitHubSpotAuthMutation, useFetchHubSpotStatusQuery } from "@services/api/backend/crm";
import { showToast } from "@components/CustomToast";
import { usePostHelpdeskMessageMutation } from "@services/api/backend/helpdesk";
import { PlusIcon } from "lucide-react";
import { PlatformEvent } from "@utils/constants/mixpanel-events";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import { track } from "@services/analytics/mixpanel";
import SlackWorkspaces from "@features/pages/Dashboard/HomePage/components/SlackWorkspaces";
import WhatsappGroup from "@features/pages/Dashboard/HomePage/components/WhatsappGroup";

type SourceCategory = "Communication" | "Social Media" | "Email" | "CRM" | "Other";
interface SourceConfig extends Omit<EnhancedSourceCardProps, "action"> {
  category: SourceCategory;
  categories?: string[];
  capabilities?: string[];
  isImplemented: boolean;
  comingSoonPriority?: number;
}

// Wrapper component to prevent navigation when modal closes
const SlackModalWrapper = ({ onClose }: { onClose: () => void }) => {
  const shouldPreventNavigation = (path: string): boolean => {
    // Prevent navigation to /dashboard, /dashboard/slack, or any /dashboard/* except /dashboard/slack/modify
    if (path === "/dashboard" || path === "/dashboard/") {
      return true;
    }
    if (path.includes("/dashboard/slack") && !path.includes("/modify")) {
      return true;
    }
    return false;
  };

  // Use React Router's blocker to prevent navigation before it happens
  const handleBlockedNavigation = useCallback<BlockerFunction>(
    ({ nextLocation }) => {
      if (shouldPreventNavigation(nextLocation.pathname)) {
        onClose();
        return true; // Block the navigation
      }
      return false; // Allow the navigation
    },
    [onClose]
  );

  const blocker = useBlocker(handleBlockedNavigation);

  // Reset the blocker when navigation is blocked to allow normal navigation again
  useEffect(() => {
    if (blocker.state === "blocked") {
      // Navigation was blocked, reset it immediately
      blocker.reset?.();
    }
  }, [blocker]);

  return <SlackWorkspaces />;
};

// Wrapper component to prevent navigation when WhatsApp modal closes
const WhatsappModalWrapper = ({ onClose }: { onClose: () => void }) => {
  const shouldPreventNavigation = (path: string): boolean => {
    // Prevent navigation to /dashboard, /dashboard/whatsapp, or any /dashboard/* except /dashboard/whatsapp/modify
    if (path === "/dashboard" || path === "/dashboard/") {
      return true;
    }
    if (path.includes("/dashboard/whatsapp") && !path.includes("/modify")) {
      return true;
    }
    return false;
  };

  // Use React Router's blocker to prevent navigation before it happens
  const handleBlockedNavigation = useCallback<BlockerFunction>(
    ({ nextLocation }) => {
      if (shouldPreventNavigation(nextLocation.pathname)) {
        onClose();
        return true; // Block the navigation
      }
      return false; // Allow the navigation
    },
    [onClose]
  );

  const blocker = useBlocker(handleBlockedNavigation);

  // Reset the blocker when navigation is blocked to allow normal navigation again
  useEffect(() => {
    if (blocker.state === "blocked") {
      // Navigation was blocked, reset it immediately
      blocker.reset?.();
    }
  }, [blocker]);

  return <WhatsappGroup />;
};

const EnhancedSources = ({
  showHeading = true,
  showCategories = true,
  maxItemsPerCategory = 0, // Set to 0 to show all items by default
  activeTab = "All",
  selectedCategory = "All",
  searchQuery = "",
  selectedCapability = null,
  onCountsChange,
  onCapabilitiesChange,
  showRequestModal: externalShowRequestModal,
  setShowRequestModal: externalSetShowRequestModal,
}: {
  showHeading?: boolean;
  showCategories?: boolean;
  maxItemsPerCategory?: number;
  activeTab?: "All" | "Connected" | "Available";
  selectedCategory?: "All" | "Communication" | "Social Media" | "Email" | "CRM" | "Other";
  searchQuery?: string;
  selectedCapability?: string | null;
  onCountsChange?: (counts: { connected: number; available: number; all: number }) => void;
  onCapabilitiesChange?: (capabilities: string[]) => void;
  showRequestModal?: boolean;
  setShowRequestModal?: (show: boolean) => void;
}) => {
  const navigate = useNavigate();
  const [internalShowRequestModal, setInternalShowRequestModal] = useState(false);
  const showRequestModal = externalShowRequestModal !== undefined ? externalShowRequestModal : internalShowRequestModal;
  const setShowRequestModal = externalSetShowRequestModal || setInternalShowRequestModal;
  const [requestName, setRequestName] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [pendingSource, setPendingSource] = useState<"WhatsApp" | "Slack" | "HubSpot" | null>(null);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const [requestedFeatures, setRequestedFeatures] = useState<Set<string>>(new Set());
  const [showSlackModal, setShowSlackModal] = useState(false);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const { data: user } = useFetchUserQuery();
  const whatsappStatus = useAppSelector(selectWhatsappStatus);
  const slackStatus = useAppSelector(selectSlackStatus);
  const slackChannelProcessing = useAppSelector(selectIsSlackOngoing);
  const slackPlatformStatus = useAppSelector(selectSlackPlatformState);
  const expiredWorkspaces = useAppSelector(selectSelectedExpiredWorkspaces);
  const expiredWorkspacesCount = expiredWorkspaces.length;
  const activeCompany = useAppSelector(selectActiveCompany);

  // Calculate company ID with fallback to user.company.id if activeCompany isn't ready yet
  // This ensures queries can run immediately on page load even if activeCompany hasn't loaded
  const companyId = useMemo(() => {
    if (user?.company?.id) {
      if (!activeCompany) {
        return user.company.id;
      }
      if (activeCompany.id === user.company.id) {
        return user.company.id;
      }
      return activeCompany.id;
    }
    return activeCompany?.id || null;
  }, [user?.company?.id, activeCompany]);

  // Fetch channels immediately on page load to populate WhatsApp and Slack statuses
  // This is critical for showing correct connection status on initial page load
  useFetchChannelsQuery(
    { companyId: companyId ?? "" },
    {
      skip: !companyId,
      refetchOnMountOrArgChange: true,
    }
  );
  const { data: hubSpotIntegration } = useFetchHubSpotStatusQuery();
  const [initHubSpotAuth] = useInitHubSpotAuthMutation();
  useSlackRelogin();

  const { data: linkedinAccounts } = useFetchLinkedinAccountsQuery(
    { companyId: companyId || "" },
    {
      skip: !companyId,
      refetchOnMountOrArgChange: true,
    }
  );

  const linkedinStatus = useMemo(() => {
    if (!linkedinAccounts || linkedinAccounts.length === 0) {
      return "Inactive";
    }
    const hasActiveAccount = linkedinAccounts.some((account) => account.isActive);
    return hasActiveAccount ? "Active" : "Inactive";
  }, [linkedinAccounts]);

  const [postHelpdeskMessage, { isSuccess: isPostHelpdeskMessageSuccess }] = usePostHelpdeskMessageMutation();

  const slackLabel = useMemo<React.ReactNode>(() => {
    if (slackPlatformStatus === SlackPlatformStateEnum.IDLE) {
      if (slackStatus === PlatformStatus.INEXISTENT) {
        return "Connect";
      } else if (slackChannelProcessing) {
        return (
          <span className={Styles.sourcesPlatformLoading}>
            <LoadingIcons.TailSpin className={Styles.sourcesPlatformLoadingIcon} stroke="#ffffff" strokeWidth={4} />
            <p>Setting Up</p>
          </span>
        );
      } else if (slackStatus === PlatformStatus.INACTIVE) {
        return "Reconnect";
      } else {
        return "+ Add workspaces";
      }
    } else if (slackPlatformStatus === SlackPlatformStateEnum.LOGGING_IN) {
      return (
        <span className={Styles.sourcesPlatformLoading}>
          <LoadingIcons.TailSpin className={Styles.sourcesPlatformLoadingIcon} stroke="#ffffff" strokeWidth={4} />
          <p>Logging In</p>
        </span>
      );
    } else if (slackPlatformStatus === SlackPlatformStateEnum.CONNECTING) {
      return (
        <span className={Styles.sourcesPlatformLoading}>
          <LoadingIcons.TailSpin className={Styles.sourcesPlatformLoadingIcon} stroke="#ffffff" strokeWidth={4} />
          <p>Connecting</p>
        </span>
      );
    } else {
      return "Reconnect";
    }
  }, [slackStatus, slackChannelProcessing, slackPlatformStatus]);

  const linkedinLabel = useMemo<React.ReactNode>(() => {
    const hasAccounts = linkedinAccounts && linkedinAccounts.length > 0;
    const isActive = linkedinStatus === "Active";

    if (!hasAccounts) {
      return "Connect";
    }
    if (isActive) {
      return "Manage";
    }
    return "Reconnect";
  }, [linkedinAccounts, linkedinStatus]);

  const handleRequestFeature = async (sourceName: string) => {
    // Prevent duplicate requests if already successful
    if (requestedFeatures.has(sourceName)) {
      return;
    }

    track(PlatformEvent.FeatureRequest, {
      name: sourceName,
      status: "Coming Soon",
    });

    try {
      await postHelpdeskMessage({ message: `new signal request: ${sourceName}` }).unwrap();
      // Mark as successfully requested and show toast
      setRequestedFeatures((prev) => new Set(prev).add(sourceName));
      showToast.success(`Thank you! We've received your request for ${sourceName}.`);
    } catch (error) {
      console.error("Failed to submit feature request:", error);
      showToast.error("Failed to submit your request. Please try again.");
    }
  };

  const handleSubmitRequest = async () => {
    if (!requestName.trim() || !requestDescription.trim()) {
      showToast.error("Please fill in both name and description fields.");
      return;
    }

    await postHelpdeskMessage({ message: `new signal request: ${requestName}: ${requestDescription}` });

    // Reset form and close modal
    setRequestName("");
    setRequestDescription("");
    setShowRequestModal(false);
  };

  // Show success toast for modal-based requests only
  useEffect(() => {
    if (isPostHelpdeskMessageSuccess && requestName && showRequestModal) {
      showToast.success(`Thank you! We've received your request for ${requestName}.`);
      setRequestName("");
    }
  }, [isPostHelpdeskMessageSuccess, requestName, showRequestModal]);

  const handleHubSpotConnect = async () => {
    try {
      const response = await initHubSpotAuth().unwrap();
      // Store return URL so callback can redirect back here
      sessionStorage.setItem("hubspot_oauth_return_url", SETTINGS_ROUTES.SOURCES);
      // Redirect to HubSpot OAuth URL
      window.location.href = response.auth_url;
    } catch (error) {
      console.error("Failed to initiate HubSpot connection:", error);
      showToast.error("Failed to connect to HubSpot. Please try again.");
    }
  };

  const sourceConfigs: SourceConfig[] = [
    // Communication Platforms
    {
      name: "Slack",
      description: "Integrate Slack workspaces and channels",
      status: slackStatus === PlatformStatus.ACTIVE ? "Active" : "Inactive",
      icon: SlackIcon,
      category: "Communication",
      categories: ["Communication"],
      capabilities: ["Generate Leads", "Org Network"],
      isImplemented: true,
      warningPrompt: expiredWorkspacesCount > 0 ? `Action required. ${expiredWorkspacesCount} spaces failed.` : "",
    },
    {
      name: "WhatsApp",
      description: "Connect WhatsApp groups for lead generation",
      status: whatsappStatus === PlatformStatus.ACTIVE ? "Active" : "Inactive",
      icon: WhatsappIcon,
      category: "Communication",
      categories: ["Communication"],
      capabilities: ["Generate Leads", "Org Network", "Outreach"],
      isImplemented: true,
    },
    {
      name: "HubSpot",
      description: "Avoid reaching out to your existing customers",
      status: hubSpotIntegration?.status === "active" ? "Active" : "Inactive",
      icon: HubspotIcon,
      category: "CRM",
      categories: ["CRM"],
      capabilities: ["Export Contacts", "Create Segments", "Enroll Contacts to Sequence"],
      isImplemented: true,
      comingSoonPriority: 3,
    },
    {
      name: "LinkedIn",
      description: "Track LinkedIn connections and activity",
      status: linkedinStatus,
      statusTag: "Recepto Powered",
      icon: LinkedinIcon,
      category: "Social Media",
      categories: ["Social Media"],
      capabilities: ["Generate Leads", "No Auth Required", "Watchlist", "Outreach"],
      isImplemented: true,
      comingSoonPriority: 1,
    },
    {
      name: "X (Twitter)",
      description: "Monitor tweets and engagement",
      status: "Active",
      statusTag: "Recepto Powered",
      icon: XIcon,
      category: "Social Media",
      categories: ["Social Media"],
      capabilities: ["Generate Leads", "No Auth Required"],
      isImplemented: true,
    },
    {
      name: "Reddit",
      description: "See posts and comments from key subreddits",
      status: "Active",
      statusTag: "Recepto Powered",
      icon: RedditIcon,
      category: "Social Media",
      categories: ["Social Media"],
      capabilities: ["Generate Leads", "No Auth Required"],
      isImplemented: true,
    },
    {
      name: "GitHub",
      description: "See pull requests, issues and discussions across your orgs",
      status: "Coming Soon",
      icon: GitHubIcon,
      category: "Social Media",
      categories: ["Social Media", "Other"],
      capabilities: ["Access", "Code"],
      isImplemented: false,
      isComingSoon: true,
      comingSoonPriority: 3,
    },
    // {
    //   name: "Microsoft Teams",
    //   description: "Connect Teams channels and chats",
    //   status: "Coming Soon",
    //   icon: GenericCompanyIcon,
    //   category: "Communication",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 1,
    // },
    {
      name: "Discord",
      description: "Monitor Discord servers and channels",
      status: "Coming Soon",
      icon: DiscordIcon,
      category: "Communication",
      categories: ["Communication"],
      capabilities: ["Access", "Messages"],
      isImplemented: false,
      isComingSoon: true,
      comingSoonPriority: 3,
    },

    // // Social Media Platforms

    {
      name: "YouTube",
      description: "See videos from channels, hashtags and keywords",
      status: "Coming Soon",
      icon: YouTubeIcon,
      category: "Social Media",
      categories: ["Social Media"],
      capabilities: ["Access", "Videos"],
      isImplemented: false,
      isComingSoon: true,
      comingSoonPriority: 5,
    },
    // {
    //   name: "Medium",
    //   description: "See posts from publications and topics you follow",
    //   status: "Coming Soon",
    //   icon: MediumIcon,
    //   category: "Social Media",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 6,
    // },
    // {
    //   name: "DEV",
    //   description: "See articles and comments from developers and orgs",
    //   status: "Coming Soon",
    //   icon: DevToIcon,
    //   category: "Social Media",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 7,
    // },
    // {
    //   name: "Meetup",
    //   description: "See group membership and event attendance",
    //   status: "Coming Soon",
    //   icon: MeetupIcon,
    //   category: "Social Media",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 8,
    // },
    // {
    //   name: "Facebook",
    //   description: "Connect Facebook pages and groups",
    //   status: "Coming Soon",
    //   icon: FacebookIcon,
    //   category: "Social Media",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 4,
    // },
    // {
    //   name: "Instagram",
    //   description: "Track Instagram business accounts",
    //   status: "Coming Soon",
    //   icon: InstagramIcon,
    //   category: "Social Media",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 5,
    // },

    // // Email Platforms
    {
      name: "Gmail",
      description: "Integrate Gmail for email tracking",
      status: "Coming Soon",
      icon: GmailIcon,
      category: "Email",
      categories: ["Email"],
      capabilities: ["Outreach", "Responses"],
      isImplemented: false,
      isComingSoon: true,
      comingSoonPriority: 2,
    },
    // {
    //   name: "Outlook",
    //   description: "Connect Microsoft Outlook accounts",
    //   status: "Coming Soon",
    //   icon: MailIcon,
    //   category: "Email",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 3,
    // },
    // {
    //   name: "Apple Mail",
    //   description: "Sync with Apple Mail accounts",
    //   status: "Coming Soon",
    //   icon: MailIcon,
    //   category: "Email",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 6,
    // },

    // // CRM Platforms
    // {
    //   name: "Salesforce",
    //   description: "Sync Salesforce CRM data",
    //   status: "Coming Soon",
    //   icon: GenericCompanyIcon,
    //   category: "CRM",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 1,
    // },
    // {
    //   name: "Salesforce Experience Cloud",
    //   description: "See posts and replies across your forums and groups",
    //   status: "Coming Soon",
    //   icon: ExperienceCloudIcon,
    //   category: "CRM",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 2,
    // },

    // {
    //   name: "Pipedrive",
    //   description: "Integrate Pipedrive pipeline data",
    //   status: "Coming Soon",
    //   icon: GenericCompanyIcon,
    //   category: "CRM",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 4,
    // },

    // // Other Platforms
    // {
    //   name: "Discourse",
    //   description: "See topics, posts and replies across your community",
    //   status: "Coming Soon",
    //   icon: DiscourseIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 1,
    // },
    // {
    //   name: "Stack Overflow",
    //   description: "See questions and answers for sites and tags",
    //   status: "Active",
    //   icon: StackOverflowIcon,
    //   category: "Other",
    //   isImplemented: true,
    //   // isComingSoon: true,
    //   comingSoonPriority: 2,
    // },
    // {
    //   name: "Google Analytics",
    //   description: "Track website visitor behavior",
    //   status: "Coming Soon",
    //   icon: GoogleIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 3,
    // },
    // {
    //   name: "Website Chat",
    //   description: "Integrate website chat widgets",
    //   status: "Coming Soon",
    //   icon: GlobeIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 4,
    // },
    // {
    //   name: "Khoros",
    //   description: "See posts and replies across your forums",
    //   status: "Coming Soon",
    //   icon: KhorosIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 5,
    // },
    // {
    //   name: "Bevy",
    //   description: "See joins, registrations and check-ins across events",
    //   status: "Coming Soon",
    //   icon: BevyIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 6,
    // },
    // {
    //   name: "Skilljar",
    //   description: "See enrollment and completion across courses",
    //   status: "Coming Soon",
    //   icon: SkilljarIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 7,
    // },
    // {
    //   name: "inSided",
    //   description: "See conversations, questions, ideas and announcements",
    //   status: "Coming Soon",
    //   icon: InSidedIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 8,
    // },
    // {
    //   name: "Intercom",
    //   description: "See conversations across your workspaces",
    //   status: "Coming Soon",
    //   icon: IntercomIcon,
    //   category: "Communication",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 2,
    // },
    // {
    //   name: "Shopify",
    //   description: "See orders and customers from your stores",
    //   status: "Coming Soon",
    //   icon: ShopifyIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 9,
    // },
    // {
    //   name: "Gradual",
    //   description: "See community signals like events, content and conversations",
    //   status: "Coming Soon",
    //   icon: GradualIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 10,
    // },
    // {
    //   name: "Influitive",
    //   description: "See topics, posts and replies across your community",
    //   status: "Coming Soon",
    //   icon: InfluitiveIcon,
    //   category: "Other",
    //   isImplemented: false,
    //   isComingSoon: true,
    //   comingSoonPriority: 11,
    // },
  ];
  // Get all unique capabilities for filter dropdown
  const allCapabilities = useMemo(() => {
    const caps = new Set<string>();
    sourceConfigs.forEach((source) => {
      source.capabilities?.forEach((cap) => caps.add(cap));
    });
    return Array.from(caps).sort();
  }, [sourceConfigs]);

  const filteredSources = useMemo(() => {
    let sources = sourceConfigs;

    // Filter by tab (All, Connected, or Available)
    if (activeTab === "Connected") {
      sources = sources.filter((source) => source.isImplemented && source.status === "Active");
    } else if (activeTab === "Available") {
      // Available includes: not implemented, coming soon, or implemented but inactive
      sources = sources.filter(
        (source) => !source.isImplemented || source.isComingSoon || (source.isImplemented && source.status !== "Active")
      );
    }
    // If activeTab === "All", show all sources (no filtering)

    // Filter by category
    if (selectedCategory !== "All") {
      sources = sources.filter((source) => {
        if (source.categories) {
          return source.categories.includes(selectedCategory);
        }
        return source.category === selectedCategory;
      });
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      sources = sources.filter(
        (source) =>
          source.name.toLowerCase().includes(query) ||
          source.description?.toLowerCase().includes(query) ||
          source.category.toLowerCase().includes(query) ||
          source.categories?.some((cat) => cat.toLowerCase().includes(query))
      );
    }

    // Filter by capability
    if (selectedCapability) {
      sources = sources.filter((source) => source.capabilities?.includes(selectedCapability));
    }

    // Sort sources (implemented first, then by priority)
    sources.sort((a, b) => {
      if (a.isImplemented && !b.isImplemented) return -1;
      if (!a.isImplemented && b.isImplemented) return 1;
      if (!a.isImplemented && !b.isImplemented) {
        return (a.comingSoonPriority || 999) - (b.comingSoonPriority || 999);
      }
      return 0;
    });

    // Apply limit if specified and greater than 0
    if (maxItemsPerCategory > 0) {
      sources = sources.slice(0, maxItemsPerCategory);
    }

    return sources;
  }, [maxItemsPerCategory, sourceConfigs, activeTab, selectedCategory, searchQuery, selectedCapability]);

  // Calculate counts for tabs
  const connectedCount = useMemo(() => {
    return sourceConfigs.filter((source) => source.isImplemented && source.status === "Active").length;
  }, [sourceConfigs]);

  const availableCount = useMemo(() => {
    // Available includes: not implemented, coming soon, or implemented but inactive
    return sourceConfigs.filter(
      (source) => !source.isImplemented || source.isComingSoon || (source.isImplemented && source.status !== "Active")
    ).length;
  }, [sourceConfigs]);

  const allCount = useMemo(() => {
    return sourceConfigs.length;
  }, [sourceConfigs]);

  // Notify parent of counts and capabilities changes
  // Use refs to track previous values and only update when they actually change
  const prevCountsRef = useRef<{ connected: number; available: number; all: number } | null>(null);
  const prevCapabilitiesRef = useRef<string[] | null>(null);

  useEffect(() => {
    const currentCounts = { connected: connectedCount, available: availableCount, all: allCount };
    if (
      onCountsChange &&
      (!prevCountsRef.current ||
        prevCountsRef.current.connected !== currentCounts.connected ||
        prevCountsRef.current.available !== currentCounts.available ||
        prevCountsRef.current.all !== currentCounts.all)
    ) {
      prevCountsRef.current = currentCounts;
      onCountsChange(currentCounts);
    }
  }, [connectedCount, availableCount, allCount, onCountsChange]);

  useEffect(() => {
    if (
      onCapabilitiesChange &&
      (!prevCapabilitiesRef.current ||
        prevCapabilitiesRef.current.length !== allCapabilities.length ||
        prevCapabilitiesRef.current.some((cap, i) => cap !== allCapabilities[i]))
    ) {
      prevCapabilitiesRef.current = allCapabilities;
      onCapabilitiesChange(allCapabilities);
    }
  }, [allCapabilities, onCapabilitiesChange]);

  // const getCategoryCount = (category: SourceCategory) => {
  //   const categorySources = sourceConfigs.filter((source) => source.category === category);
  //   const connectedCount = categorySources.filter((source) => source.isImplemented).length;
  //   return { connected: connectedCount, total: categorySources.length };
  // };

  // const getAllConnectedCount = () => {
  //   const connectedCount = sourceConfigs.filter((source) => source.isImplemented).length;
  //   return { connected: connectedCount, total: sourceConfigs.length };
  // };

  const createSourceCard = (source: SourceConfig): EnhancedSourceCardProps => {
    const baseProps = {
      name: source.name,
      description: source.description,
      status: source.status,
      statusTag: source.statusTag,
      icon: source.icon,
      category: source.category,
      categories: source.categories,
      capabilities: source.capabilities || [],
      isComingSoon: source.isComingSoon,
      warningPrompt: source.warningPrompt,
      action: {
        label: "Connected",
        onClick: () => {},
        isDisabled: true,
      },
      onRequestFeature: () => handleRequestFeature(source.name || ""),
      requestFeatureSuccess: source.name ? requestedFeatures.has(source.name) : false,
    };

    if (source.isImplemented) {
      if (source.name === "WhatsApp") {
        const isFirstTimeConnection =
          whatsappStatus === PlatformStatus.INEXISTENT || whatsappStatus === PlatformStatus.INACTIVE;
        const hasAcknowledgedWarning = user?.whatsapp_warning_acknowledged === true;
        const isActive = whatsappStatus === PlatformStatus.ACTIVE;

        return {
          ...baseProps,
          action: {
            label:
              whatsappStatus === PlatformStatus.INEXISTENT || whatsappStatus === PlatformStatus.INITIAL ? (
                "Connect"
              ) : whatsappStatus === PlatformStatus.INTEGRATED ? (
                <span className={Styles.sourcesPlatformLoading}>
                  <LoadingIcons.TailSpin
                    className={Styles.sourcesPlatformLoadingIcon}
                    stroke="#ffffff"
                    strokeWidth={4}
                  />
                  <p>Setting Up</p>
                </span>
              ) : whatsappStatus === PlatformStatus.ONGOING ? (
                "Connect Groups"
              ) : whatsappStatus === PlatformStatus.INACTIVE ? (
                "Reconnect"
              ) : (
                "+ Add groups"
              ),
            onClick: (e?: React.MouseEvent) => {
              if (e) {
                e.preventDefault();
                e.stopPropagation();
              }
              if (isFirstTimeConnection && !hasAcknowledgedWarning) {
                setPendingSource("WhatsApp");
                setPendingNavigation("/dashboard/whatsapp/modify");
                setShowWarningModal(true);
              } else if (isActive) {
                // Open modal directly instead of navigating
                setShowWhatsappModal(true);
              } else {
                navigate("/dashboard/whatsapp/modify");
              }
            },
            isDisabled: whatsappStatus === PlatformStatus.INTEGRATED ? true : false,
          },
        };
      } else if (source.name === "Slack") {
        const isFirstTimeConnection =
          slackStatus === PlatformStatus.INEXISTENT || slackStatus === PlatformStatus.INACTIVE;
        const hasAcknowledgedWarning = user?.slack_warning_acknowledged === true;
        const isActive = slackStatus === PlatformStatus.ACTIVE;

        return {
          ...baseProps,
          action: {
            label: slackLabel,
            onClick: (e?: React.MouseEvent) => {
              if (e) {
                e.preventDefault();
                e.stopPropagation();
              }
              if (isFirstTimeConnection && !hasAcknowledgedWarning) {
                setPendingSource("Slack");
                setPendingNavigation("/dashboard/slack/modify");
                setShowWarningModal(true);
              } else if (isActive) {
                // Open modal directly instead of navigating
                setShowSlackModal(true);
              } else {
                navigate("/dashboard/slack/modify");
              }
            },
            // Only disable if processing/connecting, but enable when Active to allow config access
            isDisabled: isActive
              ? false
              : slackChannelProcessing || slackPlatformStatus !== SlackPlatformStateEnum.IDLE,
          },
        };
      } else if (source.name === "HubSpot") {
        const isConnected = hubSpotIntegration?.status === "active";

        return {
          ...baseProps,
          action: {
            label: isConnected ? "Configure" : "Connect",
            onClick: isConnected
              ? () => navigate(SETTINGS_ROUTES.HUBSPOT)
              : () => {
                  setPendingSource("HubSpot");
                  setShowWarningModal(true);
                },
            isDisabled: false,
          },
          configRoute: SETTINGS_ROUTES.HUBSPOT,
        };
      } else if (source.name === "LinkedIn") {
        return {
          ...baseProps,
          action: {
            label: linkedinLabel,
            onClick: () => {
              navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS);
            },
            isDisabled: false,
          },
        };
      } else if (source.name === "X (Twitter)" || source.name === "Reddit") {
        return {
          ...baseProps,
          action: {
            label: "Manage",
            onClick: () => {},
            isDisabled: true,
            tooltip: "It's managed by ReceptoNetwork",
          },
        };
      }
    }

    return baseProps;
  };

  if (!showCategories) {
    const allSources = filteredSources.map(createSourceCard);

    return (
      <div className={Styles.sourcesContainer}>
        {showHeading && (
          <div className={Styles.sourcesContainerHeading}>
            <h3>Your Sources</h3>
          </div>
        )}
        <div className={Styles.sourcesGrid}>
          {allSources.map((source, index) => (
            <EnhancedSourceCard key={index} {...source} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.sourcesContainer}>
      {showHeading && (
        <div className={Styles.sourcesContainerHeading}>
          <h3>Connected Signals & Integrations</h3>
          <p className={Styles.sourcesSubheading}>Connect your platforms to unlock powerful lead generation insights</p>
        </div>
      )}

      {/* Filter Tabs */}
      {/* <div className={Styles.filterTabs}>
        {filterTabs.map((tab) => {
          const isActive = activeFilter === tab;
          const counts = tab === "All" ? getAllConnectedCount() : getCategoryCount(tab as SourceCategory);

          return (
            <button
              key={tab}
              className={`${Styles.filterTab} ${isActive ? Styles.filterTabActive : ""}`}
              onClick={() => setActiveFilter(tab)}
            >
              <span className={Styles.filterTabLabel}>{tab}</span>
              <span className={Styles.filterTabCount}>
                {counts.connected}/{counts.total}
              </span>
            </button>
          );
        })}
      </div> */}

      {/* Sources Grid */}
      <div className={Styles.sourcesGrid}>
        {filteredSources.map((source, index) => (
          <EnhancedSourceCard key={`${source.category}-${index}`} {...createSourceCard(source)} />
        ))}

        {/* Request New Signal Banner */}
        <div className={Styles.requestSignalBanner} onClick={() => setShowRequestModal(true)}>
          <img
            src={IntegrationsBannerImage}
            alt="Request new integrations"
            className={Styles.requestSignalBannerImage}
          />

          <div className={Styles.requestSignalBannerContent}>
            <div className={Styles.requestSignalBannerText}>
              <h4>Request a new signal or integration</h4>
              <p>Don't see the platform you need? Tell us what you’re looking for and we’ll prioritize it.</p>
            </div>

            <button type="button" className={Styles.requestSignalBannerCta} onClick={() => setShowRequestModal(true)}>
              <PlusIcon strokeWidth={2} size={18} />
              <span>Request new signal</span>
            </button>
          </div>
        </div>
      </div>

      {/* Request Modal */}
      {showRequestModal && (
        <ModalWrapper
          title="Request New Signal"
          onClose={() => {
            setShowRequestModal(false);
            setRequestName("");
            setRequestDescription("");
          }}
          className={Styles.requestModalWrapper}
          showCloseX={true}
        >
          <div className={Styles.requestModalContent}>
            <div className={Styles.requestModalField}>
              <label className={Styles.requestModalLabel}>Signal Name</label>
              <input
                type="text"
                className={Styles.requestModalInput}
                placeholder="e.g., Telegram, Circle, etc."
                value={requestName}
                onChange={(e) => setRequestName(e.target.value)}
              />
            </div>

            <div className={Styles.requestModalField}>
              <label className={Styles.requestModalLabel}>Description</label>
              <textarea
                className={Styles.requestModalTextarea}
                placeholder="Tell us how you'd use this signal and why it's important for your business..."
                value={requestDescription}
                onChange={(e) => setRequestDescription(e.target.value)}
                rows={5}
              />
            </div>

            <div className={Styles.requestModalActions}>
              <button
                className={Styles.requestModalCancelBtn}
                onClick={() => {
                  setShowRequestModal(false);
                  setRequestName("");
                  setRequestDescription("");
                }}
              >
                Cancel
              </button>
              <button className={Styles.requestModalSubmitBtn} onClick={handleSubmitRequest}>
                Submit Request
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}

      {/* Source Warning Modal */}
      {showWarningModal && pendingSource && (
        <SourceWarningModal
          isOpen={showWarningModal}
          onClose={() => {
            setShowWarningModal(false);
            setPendingSource(null);
            setPendingNavigation(null);
          }}
          onAgree={async () => {
            if (pendingSource === "HubSpot") {
              await handleHubSpotConnect();
            } else if (pendingSource && pendingNavigation) {
              navigate(pendingNavigation);
              setPendingNavigation(null);
            } else {
              console.error("Cannot navigate: pendingSource or pendingNavigation is missing", {
                pendingSource,
                pendingNavigation,
              });
            }
          }}
          sourceName={pendingSource as "WhatsApp" | "Slack" | "HubSpot"}
        />
      )}

      {/* Slack Configuration Modal */}
      {showSlackModal && (
        <SlackModalWrapper
          onClose={() => {
            setShowSlackModal(false);
          }}
        />
      )}

      {/* WhatsApp Configuration Modal */}
      {showWhatsappModal && (
        <WhatsappModalWrapper
          onClose={() => {
            setShowWhatsappModal(false);
          }}
        />
      )}
    </div>
  );
};

export default EnhancedSources;
