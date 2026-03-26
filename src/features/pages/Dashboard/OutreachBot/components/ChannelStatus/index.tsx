import { useNavigate } from "react-router-dom";
import { useGetChannelsStatusQuery } from "@services/api/backend/outreach";
import SourceCard from "@features/layouts/DashboardLayout/components/RightSideBar/components/Sources/components/source-card";
import MailIcon from "@assets/icons/social/mail.png";
import LinkedInIcon from "@assets/icons/social/linkedin.png";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import Styles from "./index.module.scss";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";

const ChannelStatus = () => {
  const navigate = useNavigate();
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: channelsStatus = [], isLoading: isChannelsLoading } = useGetChannelsStatusQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );

  // Find email and LinkedIn channel status
  const emailChannel = channelsStatus.find((ch) => ch.channel_type === "email");
  const linkedinChannel = channelsStatus.find((ch) => ch.channel_type === "linkedin");

  const emailStatus = emailChannel?.is_active ? "Active" : "Inactive";
  const linkedinStatus = linkedinChannel?.is_active ? "Active" : "Inactive";

  const channels = [
    {
      name: "Email Accounts",
      status: emailStatus as "Active" | "Inactive",
      action: {
        label: "Connect",
        onClick: () => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS),
        isDisabled: false,
      },
      icon: MailIcon,
      isFetchingChannels: isChannelsLoading,
    },
    {
      name: "LinkedIn Accounts",
      status: linkedinStatus as "Active" | "Inactive",
      action: {
        label: "Connect",
        onClick: () => navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNTS),
        isDisabled: false,
      },
      icon: LinkedInIcon,
      isFetchingChannels: isChannelsLoading,
    },
  ];

  return (
    <section className={Styles.sidebarCard}>
      <h3 className={Styles.sidebarCardTitle}>Channel Status</h3>
      <div className={Styles.channelsContainer}>
        {channels.map((channel, index) => (
          <SourceCard key={index} {...channel} />
        ))}
      </div>
    </section>
  );
};

export default ChannelStatus;
