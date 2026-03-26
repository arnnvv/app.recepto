import { Outlet, useNavigate, useLocation } from "react-router-dom";
import React, { useState, useEffect, useMemo } from "react";
import ReceptoCompleteIcon from "@assets/icons/new/recepto-complete.svg";
import ReceptoLetterIcon from "@assets/icons/new/recepto-letter.svg";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";
import Breadcrumb from "@components/Breadcrumb";
import OraganizationBanner from "@features/layouts/DashboardLayout/components/OrganizationBanner";
import LogoutConfirmation from "@features/layouts/DashboardLayout/components/LogoutConfirmation";
import { useLogout } from "@hooks/logout";
import { track } from "@services/analytics/mixpanel";
import { ConfigurationEvent, SupportChatEvent } from "@utils/constants/mixpanel-events";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import { setIsChatbotOpen } from "@store/slices/global-state";
import { useAppDispatch, useAppSelector } from "@store";
import ChatbotWidget from "@features/pages/Dashboard/HomePage/components/ChatbotWidget";

interface SettingsNavItem {
  id: string;
  label: string;
  icon: React.ReactElement;
  path: string;
  children?: SettingsNavItem[];
}

const NAV_ICON_SIZE = 20;

const settingsNavItems: SettingsNavItem[] = [
  {
    id: "sources",
    label: "Signals & Integrations",
    icon: <Icon icon="ph:plugs-connected" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.SOURCES,
  },
  {
    id: "outreach-accounts",
    label: "Sender Accounts",
    icon: <Icon icon="ph:users-three" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.OUTREACH_ACCOUNTS,
  },
  {
    id: "template-config",
    label: "Outreach Tone",
    icon: <Icon icon="ph:note-pencil" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.TEMPLATE_CONFIG,
  },
  {
    id: "notifications",
    label: "Email Notifications",
    icon: <Icon icon="ph:bell" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.NOTIFICATIONS,
  },
  {
    id: "usage",
    label: "Credits Usage",
    icon: <Icon icon="ph:chart-bar" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.USAGE,
  },
  {
    id: "blacklist",
    label: "Blacklist Accounts",
    icon: <Icon icon="ph:shield-warning" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.BLACKLIST,
  },
  {
    id: "billing",
    label: "Billing Details",
    icon: <Icon icon="ph:credit-card" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.BILLING,
  },
  {
    id: "team",
    label: "Team Management",
    icon: <Icon icon="ph:users" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.TEAM,
  },
  {
    id: "personal",
    label: "Personal Information",
    icon: <Icon icon="ph:user" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />,
    path: SETTINGS_ROUTES.PERSONAL,
  },
];

const formatProfileSlug = (profileSlug: string) =>
  profileSlug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const SettingsLayout: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const [expandedDropdowns, setExpandedDropdowns] = useState<Set<string>>(new Set());
  const isChatbotOpen = useAppSelector((state) => state.globalState.isChatbotOpen);
  const { logout } = useLogout();

  // Derive current breadcrumb leaf label from active route
  const currentLabel = (() => {
    if (location.pathname === SETTINGS_ROUTES.ROOT) return "";

    // Handle profile detail routes
    const profileDetailMatch = location.pathname.match(
      new RegExp(`^${SETTINGS_ROUTES.OUTREACH_ACCOUNTS.replace(/\//g, "\\/")}\\/(.+)$`)
    );
    if (profileDetailMatch) {
      return formatProfileSlug(profileDetailMatch[1]);
    }

    // Check child items first
    for (const item of settingsNavItems) {
      if (item.children) {
        const childMatch = item.children.find((child) => location.pathname.startsWith(child.path));
        if (childMatch) {
          return childMatch.label;
        }
      }
    }

    // Check parent items
    const match = settingsNavItems.find((i) => location.pathname.startsWith(i.path));
    return match ? match.label : "";
  })();

  // Build breadcrumb items
  const breadcrumbItems = useMemo(() => {
    const items: Array<{ label: string; onClick?: () => void }> = [
      { label: "Settings", onClick: () => navigate(SETTINGS_ROUTES.ROOT) },
    ];

    // Add Sender Accounts if on outreach-accounts or profile detail page
    if (location.pathname.startsWith(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)) {
      items.push({
        label: "Sender Accounts",
        onClick: () => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS),
      });

      // Add profile name if on profile detail page
      const profileDetailMatch = location.pathname.match(
        new RegExp(`^${SETTINGS_ROUTES.OUTREACH_ACCOUNTS.replace(/\//g, "\\/")}\\/(.+)$`)
      );
      if (profileDetailMatch) {
        items.push({ label: formatProfileSlug(profileDetailMatch[1]) });
      }
    } else if (currentLabel) {
      items.push({ label: currentLabel });
    }

    return items;
  }, [location.pathname, currentLabel, navigate]);

  const handleLogoutClick = () => {
    track(ConfigurationEvent.LogoutClicked, {
      source: "settings_navbar",
    });
    setShowLogoutConfirmation(true);
  };

  const handleLogoutConfirm = () => {
    track(ConfigurationEvent.LogoutConfirmed, {
      source: "settings_navbar_confirmation",
    });
    logout();
  };

  const handleBackToApp = () => {
    navigate("/dashboard");
  };

  const isActiveRoute = (path: string) => {
    // For the main settings route, consider it active for all settings paths
    if (path === SETTINGS_ROUTES.ROOT && location.pathname.startsWith(SETTINGS_ROUTES.ROOT)) {
      return true;
    }
    // For outreach-accounts, also match profile detail routes
    if (path === SETTINGS_ROUTES.OUTREACH_ACCOUNTS && location.pathname.startsWith(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)) {
      return true;
    }
    return location.pathname === path;
  };

  const isChildActive = (children?: SettingsNavItem[]) => {
    if (!children) return false;
    return children.some((child) => isActiveRoute(child.path));
  };

  const toggleDropdown = (itemId: string) => {
    setExpandedDropdowns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  // Auto-expand dropdown if any child is active
  useEffect(() => {
    settingsNavItems.forEach((item) => {
      if (item.children && isChildActive(item.children)) {
        setExpandedDropdowns((prev) => new Set(prev).add(item.id));
      }
    });
  }, [location.pathname]);

  return (
    <div className={Styles.settingsContainer}>
      <aside className={Styles.settingsSidebar}>
        <div className={Styles.sidebarHeader}>
          <img
            className={[Styles.sidebarHeaderLogo, Styles.desktopLogo].join(" ")}
            src={ReceptoCompleteIcon}
            alt="recepto"
          />
          <img
            className={[Styles.sidebarHeaderLogo, Styles.mobileLogo].join(" ")}
            src={ReceptoLetterIcon}
            alt="recepto"
          />
          <div className={Styles.backButtonContainer}>
            <button onClick={handleBackToApp} className={Styles.backButton}>
              <Icon icon="ph:arrow-left" width={20} height={20} />
              <span>Back to app</span>
            </button>
          </div>
        </div>

        <nav className={Styles.settingsNav}>
          <div className={Styles.navSection}>
            {settingsNavItems.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const isExpanded = expandedDropdowns.has(item.id);
              const isActive = isActiveRoute(item.path);
              const isChildActiveState = isChildActive(item.children);

              if (hasChildren) {
                return (
                  <div key={item.id} className={Styles.navDropdown}>
                    <div className={Styles.navItemWrapper}>
                      <button
                        onClick={() => toggleDropdown(item.id)}
                        className={`${Styles.navItem} ${isChildActiveState ? Styles.navItemActive : ""} ${Styles.navItemParent} ${isExpanded ? Styles.navItemParentExpanded : ""}`}
                      >
                        <span className={Styles.parentIcon}>{item.icon}</span>
                        <span>{item.label}</span>
                        <span className={Styles.chevronIcon}>
                          {isExpanded ? (
                            <Icon icon="ph:caret-down" width={16} height={16} />
                          ) : (
                            <Icon icon="ph:caret-right" width={16} height={16} />
                          )}
                        </span>
                      </button>
                    </div>
                    {isExpanded && (
                      <div className={Styles.navDropdownChildren}>
                        {item.children!.map((child) => {
                          const isChildActive = isActiveRoute(child.path);

                          return (
                            <button
                              key={child.id}
                              onClick={() => navigate(child.path)}
                              className={`${Styles.navItem} ${Styles.navItemChild} ${isChildActive ? Styles.navItemActive : ""}`}
                            >
                              {child.icon}
                              <span>{child.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={item.id} className={Styles.navItemWrapper}>
                  <button
                    onClick={() => navigate(item.path)}
                    className={`${Styles.navItem} ${isActive ? Styles.navItemActive : ""}`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div className={Styles.navSectionBottom}>
            <div className={Styles.navItemWrapper}>
              <button
                className={Styles.navItem}
                onClick={() => {
                  dispatch(setIsChatbotOpen(true));
                  track(SupportChatEvent.SupportChatOpened, {
                    source: "settings_navbar",
                  });
                }}
              >
                <Icon icon="ph:question" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />
                <span>Help and Support</span>
              </button>
            </div>
            <div className={Styles.navItemWrapper}>
              <button onClick={handleLogoutClick} className={Styles.navItem}>
                <Icon icon="ph:sign-out" width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </nav>
      </aside>

      <div className={Styles.settingsLayout}>
        <main className={Styles.settingsMain}>
          <div className={Styles.settingsBreadcrumb}>
            <Breadcrumb items={breadcrumbItems} className="" />
            <OraganizationBanner />
          </div>
          <div className={Styles.settingsContent}>
            <Outlet />
          </div>
        </main>
      </div>

      {showLogoutConfirmation && (
        <LogoutConfirmation onConfirm={handleLogoutConfirm} onCancel={() => setShowLogoutConfirmation(false)} />
      )}

      <ChatbotWidget
        isOpen={isChatbotOpen}
        onClose={() => {
          dispatch(setIsChatbotOpen(false));
          track(SupportChatEvent.SupportChatClosed, {
            source: "settings_navbar",
          });
        }}
      />
    </div>
  );
};

export default SettingsLayout;
