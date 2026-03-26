import { useNavigate } from "react-router-dom";
import { User, Bell, ChevronRight, Key } from "lucide-react";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import Styles from "./index.module.scss";

interface SettingsCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  onClick: () => void;
}

const SettingsCard: React.FC<SettingsCardProps> = ({ icon: Icon, title, description, onClick }) => {
  return (
    <div className={Styles.settingsCard} onClick={onClick}>
      <div className={Styles.cardIcon}>
        <Icon size={20} />
      </div>
      <div className={Styles.cardContent}>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <ChevronRight size={20} className={Styles.cardArrow} />
    </div>
  );
};

const SettingsOverview = () => {
  const navigate = useNavigate();

  const settingsCards = [
    {
      icon: User,
      title: "Personal Information",
      description: "Manage your personal details and account information",
      path: SETTINGS_ROUTES.PERSONAL,
    },
    {
      icon: Bell,
      title: "Email Notifications",
      description: "Configure your email notification preferences and lead scoring",
      path: SETTINGS_ROUTES.NOTIFICATIONS,
    },
    {
      icon: ChevronRight,
      title: "Signals & Integrations",
      description: "Manage buying intent signals and integration preferences",
      path: SETTINGS_ROUTES.SOURCES,
    },
    {
      icon: Key,
      title: "Billing Details",
      description: "View and manage billing information and subscription details",
      path: SETTINGS_ROUTES.BILLING,
    },
  ];

  return (
    <div className={Styles.settingsOverview}>
      <div className={Styles.pageHeader}>
        <h1>Settings</h1>
        <p>Manage your account preferences, notifications, and integrations.</p>
      </div>

      <div className={Styles.settingsGrid}>
        {settingsCards.map((card) => (
          <SettingsCard
            key={card.path}
            icon={card.icon}
            title={card.title}
            description={card.description}
            onClick={() => navigate(card.path)}
          />
        ))}
      </div>
    </div>
  );
};

export default SettingsOverview;
