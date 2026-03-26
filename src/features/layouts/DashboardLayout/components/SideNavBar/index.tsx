import { Link, NavLink, useLocation } from "react-router-dom";
import ReceptoCompleteIcon from "@assets/icons/new/recepto-complete.svg";
import ReceptoLetterIcon from "@assets/icons/new/recepto-letter.svg";
import AccountsIcon from "@assets/icons/nav/AccountsIcon";
// import ConfigureIcon from "@assets/icons/nav/configure-icon.svg";
// import CustomerProfileIcon from "@assets/icons/config/customer-profile.png";
// import WatchlistIcon from "@assets/icons/config/watchlist.png";
// import SignalsIcon from "@assets/icons/config/signals.png";
import { Megaphone, PanelLeftClose, PanelLeft, HelpCircle, Zap, Trophy, Activity, Star, Rocket } from "lucide-react";
import NavbarTipImage from "@assets/images/navbar-tips/manual-tasks.webp";
import AccountsTooltipImage from "@assets/images/navbar-tips/accounts-tooltip.webp";
import NewLeadsTooltipImage from "@assets/images/navbar-tips/new-leads-tooltip.webp";
import OutreachBotTooltipImage from "@assets/images/navbar-tips/outreach-agent-tooltip.webp";
import UniboxTooltipImage from "@assets/images/navbar-tips/unibox-tooltip.webp";
import AnalyticsTooltipImage from "@assets/images/navbar-tips/analytics-tooltip.webp";
import ConfigureTooltipImage from "@assets/images/navbar-tips/configure-tooltip.webp";
import {
  AlignEndHorizontal,
  Settings,
  SlidersVertical,
  Users,
  Inbox,
  ListChecks,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";

import Styles from "./index.module.scss";
import { setCreditModalState } from "@store/slices/credit";
import { useAppDispatch, useAppSelector } from "@store";
import { useFetchUserQuery } from "@services/api";
import { WATCHLIST_ALLOWED_DOMAINS } from "@utils/constants";
import Profile from "../Profile";
import { setContacts } from "@store/slices/contacts";
import Tooltip from "@components/Tooltip";
import { selectIsSidebarCollapsed, toggleSidebar } from "@store/slices/sidebar";
import ModalWrapper from "@components/Modal";
import { usePostHelpdeskMessageMutation } from "@services/api/backend/helpdesk";
import { showToast } from "@components/CustomToast";
import { setIsChatbotOpen } from "@store/slices/global-state";
import { track } from "@services/analytics/mixpanel";
import { SupportChatEvent } from "@utils/constants/mixpanel-events";
// import IconMail from "@/app/assets/icons/social/mail.png";
// import IconLinkedIn from "@/app/assets/icons/social/linkedin.png";

type SubItem = {
  name: string;
  path: string;
  icon?: JSX.Element;
};

type RouteItem = {
  name: string;
  icon: JSX.Element;
  path: string;
  tour?: string;
  isDropdown?: boolean;
  subItems?: SubItem[];
  tooltip?: {
    header: string;
    description: string;
    image: string;
  };
};

const SIDEBAR_ROUTES: {
  PROSPECT: RouteItem[];
  OUTREACH: RouteItem[];
  ACCOUNT: RouteItem[];
} = {
  PROSPECT: [
    {
      name: "New Leads",
      tour: "reactour-sidebar-new-leads",
      icon: <Users strokeWidth={2} size={20} />,
      path: "/dashboard",
      tooltip: {
        header: "Newly Generated Leads",
        description: "Find Fresh & Qualified Leads generated from your best plays, add these accounts to your pipe",
        image: NewLeadsTooltipImage,
      },
    },
    {
      name: "Accounts",
      tour: "reactour-sidebar-unlocked-leads",
      icon: <AccountsIcon width={20} height={20} />,
      path: "/dashboard/crm",
      tooltip: {
        header: "Your Qualified Accounts & Contacts",
        description: "Find all the qualified accounts/leads here enriched with contacts & decision makers data.",
        image: AccountsTooltipImage,
      },
    },
    {
      name: "Configure",
      tour: "reactour-sidebar-configuration",
      icon: <SlidersVertical strokeWidth={2} size={20} />,
      path: "/dashboard/configure",
      // isDropdown: true,
      tooltip: {
        header: "Optimize Your Configuration",
        description:
          "Customize your settings and preferences. Configure plays, profiles, watchlists, and signals to match your workflow.",
        image: ConfigureTooltipImage,
      },
      // subItems: [
      //   {
      //     name: "Customer Profiles",
      //     path: "/dashboard/configure/personas",
      //     icon: <img src={CustomerProfileIcon} alt="Customer Profiles" width={20} height={20} />,
      //   },
      //   // {
      //   //   name: "Watchlist",
      //   //   path: "/dashboard/configure/watchlist",
      //   //   icon: <img src={WatchlistIcon} alt="Watchlist" width={20} height={20} />,
      //   // },
      //   {
      //     name: "Signals",
      //     path: "/dashboard/configure/signals-triggers",
      //     icon: <img src={SignalsIcon} alt="Signals" width={20} height={20} />,
      //   },
      // ],
    },
  ],
  OUTREACH: [
    {
      name: "Outreach AI",
      icon: <Megaphone strokeWidth={2} size={20} />,
      path: "/dashboard/outreach-bot",
      tooltip: {
        header: "Automate Outreach",
        description:
          "Send Personalized sequences of leads from your plays. Assign outreach templates to plays to automatically outreach leads.",
        image: OutreachBotTooltipImage,
      },
    },
    {
      name: "Unibox",
      icon: <Inbox strokeWidth={2} size={20} />,
      path: "/dashboard/unibox",
      tooltip: {
        header: "Your Unified Inbox & Outbox",
        description:
          "All your communications in one unified inbox & outbox. Manage emails, linkedin messages, and other channels effortlessly.",
        image: UniboxTooltipImage,
      },
    },
    {
      name: "Tasks",
      icon: <ListChecks strokeWidth={2} size={20} />,
      path: "/dashboard/manual-tasks",
      tooltip: {
        header: "Your Manual Tasks",
        description: "Find all the manual tasks you need to complete to progress your outreach campaigns.",
        image: NavbarTipImage,
      },
    },
    // {
    //   name: "Manage",
    //   icon: <Settings strokeWidth={2} size={20} />,
    //   path: "/dashboard/manage",
    //   isDropdown: true,
    //   tooltip: {
    //     header: "Manage Channels & Accounts",
    //     description: "Quickly access your email and LinkedIn account connections to keep outreach running.",
    //     image: AccountsTooltipImage,
    //   },
    //   subItems: [
    //     {
    //       name: "Email Accounts",
    //       path: "/settings/email-accounts",
    //       icon: <img src={IconMail} alt="Email Accounts" width={20} height={20} />,
    //     },
    //     {
    //       name: "LinkedIn Accounts",
    //       path: "/settings/linkedin-accounts",
    //       icon: <img src={IconLinkedIn} alt="LinkedIn Accounts" width={20} height={20} />,
    //     },
    //   ],
    // },
  ],
  ACCOUNT: [
    {
      name: "Analytics",
      icon: <AlignEndHorizontal strokeWidth={2} size={20} />,
      path: "/dashboard/analytics",
      tooltip: {
        header: "Trach Your Sales Performance",
        description:
          "Gain insights into your sales performance. Track metrics, analyze trends, and make data-driven decisions.",
        image: AnalyticsTooltipImage,
      },
    },
    {
      name: "Settings",
      tour: "reactour-sidebar-settings",
      icon: <Settings strokeWidth={2} size={20} />,
      path: "/settings",
    },
    // TODO: Add Helpdesk route
    // {
    //   name: "Helpdesk",
    //   icon: <HelpCircle strokeWidth={2} size={20} />,
    //   path: "/dashboard/helpdesk",
    // },
  ],
};

const UNIBOX_BADGE_DISMISS_KEY = "unibox_badge_dismissed";
const UNIBOX_BADGE_HIDE_DURATION_HOURS = 12;

const DashboardSideBar = () => {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const [configDropdownOpen, setConfigDropdownOpen] = useState(false);
  const [manageDropdownOpen, setManageDropdownOpen] = useState(false);
  const isCollapsed = useAppSelector(selectIsSidebarCollapsed);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestName, setRequestName] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [postHelpdeskMessage, { isSuccess: isPostHelpdeskMessageSuccess }] = usePostHelpdeskMessageMutation();
  const [isPlayLibraryClicked, setIsPlayLibraryClicked] = useState(false);

  const handleToggleSidebar = () => {
    dispatch(toggleSidebar());
  };

  // Auto-expand dropdown when on any configuration route
  useEffect(() => {
    if (location.pathname.startsWith("/dashboard/configure")) {
      setConfigDropdownOpen(true);
    } else {
      setConfigDropdownOpen(false);
    }

    if (
      location.pathname.startsWith("/settings/email-accounts") ||
      location.pathname.startsWith("/settings/linkedin-accounts")
    ) {
      setManageDropdownOpen(true);
    } else {
      setManageDropdownOpen(false);
    }
  }, [location.pathname]);

  const contacts = useAppSelector((state) => state.contacts.contacts);
  const { data: user } = useFetchUserQuery();
  const isOnUniboxRoute = location.pathname.startsWith("/dashboard/unibox");
  const uniboxResponseCount = user?.responses_last_week?.total ?? 0;

  // Check if Unibox badge should be shown
  const shouldShowUniboxBadge = () => {
    const dismissedTimestamp = localStorage.getItem(UNIBOX_BADGE_DISMISS_KEY);
    const hasResponses = uniboxResponseCount > 0;

    // If no timestamp exists, show badge (never dismissed)
    if (!dismissedTimestamp) {
      return hasResponses;
    }

    const dismissedTime = Number(dismissedTimestamp);
    if (!Number.isFinite(dismissedTime)) {
      return hasResponses;
    }

    const currentTime = Date.now();
    const hoursSinceDismissal = (currentTime - dismissedTime) / (1000 * 60 * 60);
    const isDismissed = hoursSinceDismissal < UNIBOX_BADGE_HIDE_DURATION_HOURS;

    return !isDismissed && hasResponses;
  };

  const canShowUniboxBadge = shouldShowUniboxBadge();
  const showUniboxBadge = canShowUniboxBadge && !isOnUniboxRoute;

  // Dismiss the Unibox badge only when it is currently eligible to show.
  useEffect(() => {
    if (isOnUniboxRoute && canShowUniboxBadge) {
      localStorage.setItem(UNIBOX_BADGE_DISMISS_KEY, Date.now().toString());
    }

    // Reset click state when route actually changes
    if (location.pathname.startsWith("/dashboard/plays")) {
      setIsPlayLibraryClicked(false);
    }
  }, [canShowUniboxBadge, isOnUniboxRoute, location.pathname]);

  const isActiveRoute = (path: string) => {
    // Special case for settings - mark as active for any settings subroute
    if (path === "/settings" && location.pathname.startsWith("/settings")) {
      return true;
    }
    // Mark Manage dropdown active when on specific settings pages
    if (
      path === "/dashboard/manage" &&
      (location.pathname.startsWith("/settings/email-accounts") ||
        location.pathname.startsWith("/settings/linkedin-accounts"))
    ) {
      return true;
    }
    // Special case for configuration parent - active if any sub-route is active
    if (path === "/dashboard/configure" && location.pathname.startsWith("/dashboard/configure")) {
      return true;
    }
    // Special case for Play Library - active if any sub-route is active
    if (path === "/dashboard/plays" && location.pathname.startsWith("/dashboard/plays")) {
      return true;
    }
    return location.pathname === path || location.pathname === path + "/";
  };
  const filteredSidebarRoutes = {
    PROSPECT: SIDEBAR_ROUTES.PROSPECT.filter((route) => {
      if (route.name === "Watchlist") {
        return user && WATCHLIST_ALLOWED_DOMAINS.includes(user.company.domain);
      }
      return true;
    }),
    OUTREACH: SIDEBAR_ROUTES.OUTREACH,
    ACCOUNT: SIDEBAR_ROUTES.ACCOUNT,
  };

  const handleSubmitRequest = async () => {
    if (!requestName.trim() || !requestDescription.trim()) {
      showToast.error("Please fill in both name and description fields.");
      return;
    }

    try {
      await postHelpdeskMessage({ message: `new feature request: ${requestName}: ${requestDescription}` });
      setRequestName("");
      setRequestDescription("");
      setShowRequestModal(false);
    } catch (_error) {
      showToast.error("Failed to submit your request. Please try again.");
    }
  };

  // Show success toast for modal-based requests
  useEffect(() => {
    if (isPostHelpdeskMessageSuccess && requestName && showRequestModal) {
      showToast.success(`Thank you! We've received your request for ${requestName}.`);
      setRequestName("");
    }
  }, [isPostHelpdeskMessageSuccess, requestName, showRequestModal]);

  const handleHelpClick = () => {
    dispatch(setIsChatbotOpen(true));
    track(SupportChatEvent.SupportChatOpened, {
      source: "sidebar_navbar",
    });
  };

  // Check if Play Library is active
  // const isPlayLibraryActive = isActiveRoute("/dashboard/plays") || isPlayLibraryClicked;

  return (
    <div className={`${Styles.dashboardSideNavbar} ${isCollapsed ? Styles.sidebarCollapsed : ""}`}>
      {/* Minimize button at top right edge */}
      <button
        className={Styles.collapseToggleTop}
        onClick={handleToggleSidebar}
        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        type="button"
      >
        {isCollapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
      </button>

      <div className={Styles.dashboardSideNavbarHeader}>
        <div className={Styles.dashboardSideNavbarHeaderLogoWrapper}>
          <img
            className={[Styles.dashboardSideNavbarHeaderLogo, Styles.desktopLogo].join(" ")}
            src={ReceptoCompleteIcon}
            alt="recepto"
            onClick={() => {
              dispatch(setCreditModalState("add"));
            }}
          />
          <img
            className={[Styles.dashboardSideNavbarHeaderLogo, Styles.mobileLogo].join(" ")}
            src={ReceptoLetterIcon}
            alt="recepto"
            onClick={() => {
              dispatch(setCreditModalState("add"));
            }}
          />
        </div>

        {/* Play Library Button at Top */}
        <NavLink
          to="/dashboard/plays"
          end={false}
          onClick={() => setIsPlayLibraryClicked(true)}
          className={({ isActive }) => {
            const active = isActive || isPlayLibraryClicked;
            return [Styles.playLibraryButton, active ? Styles.playLibraryButtonActive : ""].join(" ");
          }}
        >
          <div className={Styles.playLibraryIconGroup}>
            <div className={Styles.playLibraryIconItem}>
              <Zap size={10} strokeWidth={3} />
            </div>
            <div className={Styles.playLibraryIconItem}>
              <Trophy size={10} strokeWidth={3} />
            </div>
            <div className={Styles.playLibraryIconItem}>
              <Activity size={10} strokeWidth={3} />
            </div>
            <div className={Styles.playLibraryIconItem}>
              <Star size={10} strokeWidth={3} />
            </div>
            <div className={Styles.playLibraryIconItem}>
              <Rocket size={10} strokeWidth={3} />
            </div>
          </div>
          <span className={Styles.playLibraryButtonText}>Play Library</span>
        </NavLink>
        <nav className={Styles.dashboardSideNavbarHeaderContainer}>
          {Object.entries(filteredSidebarRoutes).map(
            ([category, routes]) =>
              routes.length !== 0 && (
                <div key={category}>
                  <span className={Styles.dashboardSideNavbarHeaderContainerTitle}>{category}</span>
                  <div className={Styles.dashboardSideNavbarHeaderContainerActions}>
                    {routes.map((route) => (
                      <div key={route.path} className={Styles.dashboardSideNavbarHeaderContainerActionsActionWrapper}>
                        {route.isDropdown ? (
                          <>
                            <Tooltip
                              placement="right"
                              header={route.tooltip?.header || `Optimize Your ${route.name}`}
                              description={
                                route.tooltip?.description ||
                                `Click here to streamline your tasks. Automate repetitive processes and focus on your priorities.`
                              }
                              image={{
                                src: route.tooltip?.image || NavbarTipImage,
                                alt: `${route.name} workflow`,
                              }}
                            >
                              <div
                                className={[
                                  Styles.dashboardSideNavbarHeaderContainerActionsAction,
                                  Styles.dropdownToggle,
                                  isActiveRoute(route.path) ? Styles.actionActive : "",
                                ].join(" ")}
                                data-tour={route.tour}
                                onClick={() => {
                                  const isConfig = route.path === "/dashboard/configure";
                                  const isManage = route.path === "/dashboard/manage";
                                  if (isConfig) setConfigDropdownOpen(!configDropdownOpen);
                                  if (isManage) setManageDropdownOpen(!manageDropdownOpen);
                                }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    const isConfig = route.path === "/dashboard/configure";
                                    const isManage = route.path === "/dashboard/manage";
                                    if (isConfig) setConfigDropdownOpen(!configDropdownOpen);
                                    if (isManage) setManageDropdownOpen(!manageDropdownOpen);
                                  }
                                }}
                              >
                                {route.icon}
                                <p className={Styles.dashboardSideNavbarHeaderContainerActionsActionName}>
                                  {route.name}
                                </p>
                                <span className={Styles.chevronIcon}>
                                  {(
                                    route.path === "/dashboard/configure"
                                      ? configDropdownOpen
                                      : route.path === "/dashboard/manage"
                                        ? manageDropdownOpen
                                        : false
                                  ) ? (
                                    <ChevronDown size={16} strokeWidth={2.5} />
                                  ) : (
                                    <ChevronRight size={16} strokeWidth={2.5} />
                                  )}
                                </span>
                              </div>
                            </Tooltip>
                            {(route.path === "/dashboard/configure"
                              ? configDropdownOpen
                              : route.path === "/dashboard/manage"
                                ? manageDropdownOpen
                                : false) &&
                              route.subItems && (
                                <div className={Styles.dropdownSubItems}>
                                  {route.subItems.map((subItem) => (
                                    <Link
                                      key={subItem.path}
                                      to={subItem.path}
                                      className={[
                                        Styles.dropdownSubItem,
                                        isActiveRoute(subItem.path) ? Styles.subItemActive : "",
                                      ].join(" ")}
                                    >
                                      {subItem.icon && (
                                        <span className={Styles.dropdownSubItemIcon}>{subItem.icon}</span>
                                      )}
                                      <span className={Styles.dropdownSubItemName}>{subItem.name}</span>
                                    </Link>
                                  ))}
                                </div>
                              )}
                          </>
                        ) : (
                          <Tooltip
                            placement="right"
                            header={route.tooltip?.header || `Optimize Your ${route.name}`}
                            description={
                              route.tooltip?.description ||
                              `Click here to streamline your tasks. Automate repetitive processes and focus on your priorities.`
                            }
                            image={{
                              src: route.tooltip?.image || NavbarTipImage,
                              alt: `${route.name} workflow`,
                            }}
                          >
                            <Link
                              to={route.path}
                              className={[
                                Styles.dashboardSideNavbarHeaderContainerActionsAction,
                                isActiveRoute(route.path) ? Styles.actionActive : "",
                                route.name === "Contacts" && contacts > 0 ? Styles.actionContacts : "",
                              ].join(" ")}
                              data-tour={route.tour}
                              onClick={() => {
                                if (route.name === "Contacts") {
                                  dispatch(setContacts(0));
                                }
                              }}
                            >
                              {route.icon}
                              <p className={Styles.dashboardSideNavbarHeaderContainerActionsActionName}>{route.name}</p>
                              {route.name === "Contacts" && contacts > 0 && (
                                <span className={Styles.dashboardSideNavbarHeaderContainerActionsActionContacts}>
                                  {contacts}
                                </span>
                              )}
                              {route.name === "Unibox" && showUniboxBadge && (
                                <span className={Styles.dashboardSideNavbarHeaderContainerActionsActionUnibox}>
                                  {uniboxResponseCount}
                                </span>
                              )}
                            </Link>
                          </Tooltip>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
          )}
        </nav>
      </div>
      <div className={Styles.sidebarFooter}>
        {/* Request Feature Button */}
        {/* <button
          className={Styles.requestFeatureButton}
          onClick={() => setShowRequestModal(true)}
          type="button"
        >
          <Pen strokeWidth={2} size={20} />
          <span className={Styles.requestFeatureButtonText}>Request a feature</span>
        </button> */}
        {/* Help Button */}
        <button className={Styles.helpButton} onClick={handleHelpClick} type="button">
          <HelpCircle strokeWidth={2} size={20} />
          <span className={Styles.helpButtonText}>Help</span>
        </button>
        {/* Profile */}
        <Profile inSidebar={true} isCollapsed={isCollapsed} />
      </div>

      {/* Request Feature Modal */}
      {showRequestModal && (
        <ModalWrapper
          title="Request a feature"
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
              <label className={Styles.requestModalLabel}>Feature Name</label>
              <input
                type="text"
                className={Styles.requestModalInput}
                placeholder="e.g., Advanced filtering, Custom reports, etc."
                value={requestName}
                onChange={(e) => setRequestName(e.target.value)}
              />
            </div>

            <div className={Styles.requestModalField}>
              <label className={Styles.requestModalLabel}>Description</label>
              <textarea
                className={Styles.requestModalTextarea}
                placeholder="Tell us how you'd use this feature and why it's important for your business..."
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
    </div>
  );
};

export default DashboardSideBar;
