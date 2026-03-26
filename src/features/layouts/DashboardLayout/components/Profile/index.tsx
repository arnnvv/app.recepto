import React from "react";
import { UserRole } from "@utils/constants/enums";
import { useFetchUserQuery } from "@services/api";
import Avatar from "@app/components/Avatar";
import Archive from "@assets/icons/lead/card/archive.svg";
import { LogOut, MessageCircleQuestion, Settings, Users, ExternalLink, Bell } from "lucide-react";
import Dropdown, { DropdownItem } from "../BasicDropdown";
import SidebarDropdown from "../SidebarDropdown";
import LogoutConfirmation from "@features/layouts/DashboardLayout/components/LogoutConfirmation";
import { useLogout } from "@hooks/logout";
import Styles from "./index.module.scss";
import { useNavigate } from "react-router-dom";
import { FAQS_URL } from "@utils/constants";
import { useAppDispatch, useAppSelector } from "@store";
import { setScoreFilter } from "@store/slices/filter";
import { ScoreOptionEnums } from "@utils/constants";

interface ProfileProps {
  inSidebar?: boolean;
  isCollapsed?: boolean;
}

const Profile: React.FC<ProfileProps> = ({ inSidebar = false, isCollapsed = false }) => {
  const [showLogoutConfirmation, setShowLogoutConfirmation] = React.useState(false);
  const { logout } = useLogout();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Get the current score filter from Redux store
  const currentScoreFilter = useAppSelector((state) => state.filter.scoreFilter);
  const isHighQualityFilterActive = currentScoreFilter === ScoreOptionEnums.VERY_HIGH;

  const { data: user } = useFetchUserQuery();

  const handleLogout = async () => {
    await logout();
  };

  // Function to toggle the high quality leads filter
  const toggleHighQualityFilter = () => {
    // Navigate to dashboard if not already there
    if (window.location.pathname !== "/dashboard") {
      navigate("/dashboard");
    }

    // Toggle the score filter between VERY_HIGH (>70) and ALL_SCORES
    const newScoreFilter = isHighQualityFilterActive ? ScoreOptionEnums.ALL_SCORES : ScoreOptionEnums.VERY_HIGH;

    dispatch(setScoreFilter(newScoreFilter));
  };

  // Custom component for the filter item with checkbox
  const HighQualityFilterItem = () => (
    <div className={Styles.filterItem}>
      <span>High Quality Leads (&gt;70)</span>
      <input
        type="checkbox"
        checked={isHighQualityFilterActive}
        onChange={(e) => {
          e.stopPropagation();
          // The actual toggle logic is handled by the parent item click
        }}
        className={Styles.filterCheckbox}
        onClick={(e) => e.stopPropagation()} // Prevent dropdown from closing
        readOnly // Make it controlled by the parent click
      />
    </div>
  );

  const dropdownItems: DropdownItem[] = [
    {
      label: "Account Settings",
      value: "account-settings",
      icon: <Settings className={Styles.profileIcon} />,
      disabled: false,
      index: 1,
      group: "settings",
    },
    {
      label: "Team Management",
      value: "team-management",
      icon: <Users className={Styles.profileIcon} />,
      disabled: false,
      index: 2,
      group: "settings",
    },
    {
      label: "Integrations",
      value: "integrations",
      icon: <ExternalLink className={Styles.profileIcon} />,
      disabled: false,
      index: 3,
      group: "settings",
    },
    {
      label: "Notification Settings",
      value: "notifications",
      icon: <Bell className={Styles.profileIcon} />,
      disabled: false,
      index: 4,
      group: "preferences",
    },
    {
      label: <HighQualityFilterItem />,
      value: "high-quality-filter",
      disabled: false,
      index: 5,
      group: "preferences",
    },
    {
      label: "Archived Leads",
      value: "archive",
      icon: <img src={Archive} alt="Archive" />,
      disabled: false,
      index: 6,
      group: "data",
    },
    {
      label: "FAQs & Support",
      value: "faqs",
      icon: <MessageCircleQuestion className={Styles.profileIcon} />,
      disabled: false,
      index: 7,
      group: "help",
    },
    {
      label: "Logout",
      value: "logout",
      icon: <LogOut className={Styles.profileIcon} />,
      disabled: false,
      index: 8,
      group: "account",
      destructive: true,
    },
  ];

  const handleSelect = async (item: DropdownItem) => {
    switch (item.value) {
      case "logout":
        setShowLogoutConfirmation(true);
        break;
      case "faqs":
        window.open(FAQS_URL, "_blank");
        break;
      case "archive":
        navigate("/dashboard/archive");
        break;
      case "account-settings":
        navigate("/settings");
        break;
      case "team-management":
        navigate("/settings/team");
        break;
      case "integrations":
        navigate("/settings/sources");
        break;
      case "notifications":
        navigate("/settings/notifications");
        break;
      case "high-quality-filter":
        // Toggle the filter when the entire item is clicked
        toggleHighQualityFilter();
        break;
      case "recepto_walkthrough":
        navigate("/dashboard");
        break;
    }
  };

  const isAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN;

  const ProfileTrigger = (
    <div className={[Styles.profileTrigger, inSidebar ? Styles.sidebarProfile : ""].join(" ")}>
      <div className={Styles.profileTriggerImage}>
        <Avatar src={user?.photo_url} name={user?.name} size="sm" />
      </div>
      <div className={Styles.profileTriggerContent}>
        <span className={Styles.profileTriggerName}>{user?.name}</span>
        <span className={[Styles.profileTriggerRole, isAdmin ? Styles.profileTriggerRoleAdmin : ""].join(" ")}>
          {/* {user?.role} */}
          {user?.email}
        </span>
      </div>
    </div>
  );

  if (!user) return null;

  const DropdownComponent = inSidebar ? SidebarDropdown : Dropdown;

  return (
    <div
      className={[Styles.profile, inSidebar ? Styles.sidebarProfile : "", isCollapsed ? Styles.collapsed : ""].join(
        " "
      )}
    >
      <DropdownComponent
        trigger={ProfileTrigger}
        items={dropdownItems}
        onSelect={handleSelect}
        className={Styles.profileDropdown}
        position={inSidebar ? "upward-right" : "default"}
        width={isCollapsed ? "100%" : undefined}
      />

      {showLogoutConfirmation && (
        <LogoutConfirmation onConfirm={handleLogout} onCancel={() => setShowLogoutConfirmation(false)} />
      )}
    </div>
  );
};

export default Profile;
