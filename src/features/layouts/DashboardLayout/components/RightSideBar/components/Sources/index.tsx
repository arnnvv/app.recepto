import SourceCard, { SourceCardProps } from "./components/source-card";
import WhatsappIcon from "@/app/assets/icons/new/whatsapp.svg";
import SlackIcon from "@/app/assets/icons/new/slack.svg";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@store";
import { selectWhatsappStatus } from "@store/slices/whatsapp";
import { PlatformStatus } from "@utils/constants/enums";
import { selectIsSlackOngoing, selectSlackStatus } from "@store/slices/slack";
import LoadingIcons from "react-loading-icons";
import Styles from "./index.module.scss";
import { useMemo } from "react";
import {
  selectSelectedExpiredWorkspaces,
  selectSlackPlatformState,
  SlackPlatformStateEnum,
} from "@store/slices/slack-platform";
import { useFetchChannelsQuery } from "@services/api/backend/channels";
import { useDeferredApi } from "@hooks/use-deferred-api";
import { selectActiveCompany } from "@store/slices/superadmin";

const Sources = ({ showHeading = true }: { showHeading?: boolean; useEnhanced?: boolean }) => {
  const naviate = useNavigate();
  const whatsappStatus = useAppSelector(selectWhatsappStatus);
  const slackStatus = useAppSelector(selectSlackStatus);
  const slackChannelProcessing = useAppSelector(selectIsSlackOngoing);
  const slackPlatformStatus = useAppSelector(selectSlackPlatformState);
  const expiredWorkspaces = useAppSelector(selectSelectedExpiredWorkspaces);
  const expiredWorkspacesCount = expiredWorkspaces.length;
  const activeCompany = useAppSelector(selectActiveCompany);
  const canFetchSlowApis = useDeferredApi();
  const { isFetching: isFetchingChannels } = useFetchChannelsQuery(
    { companyId: activeCompany?.id ?? "" },
    {
      skip: !canFetchSlowApis || !activeCompany?.id,
    }
  );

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

  const sources: SourceCardProps[] = [
    {
      name: "Whatsapp",
      status: whatsappStatus === PlatformStatus.ACTIVE ? "Active" : "Inactive",
      action: {
        label:
          whatsappStatus === PlatformStatus.INEXISTENT || whatsappStatus === PlatformStatus.INITIAL ? (
            "Connect"
          ) : whatsappStatus === PlatformStatus.INTEGRATED ? (
            <span className={Styles.sourcesPlatformLoading}>
              <LoadingIcons.TailSpin className={Styles.sourcesPlatformLoadingIcon} stroke="#ffffff" strokeWidth={4} />
              <p>Setting Up</p>
            </span>
          ) : whatsappStatus === PlatformStatus.ONGOING ? (
            "Connect Groups"
          ) : whatsappStatus === PlatformStatus.INACTIVE ? (
            "Reconnect"
          ) : (
            "+ Add groups"
          ),
        onClick: () => {
          naviate("/dashboard/whatsapp/modify");
        },
        isDisabled: whatsappStatus === PlatformStatus.INTEGRATED ? true : false,
      },
      icon: WhatsappIcon,
      isFetchingChannels: isFetchingChannels || false,
      // leads: whatsappLeads,
    },
    {
      name: "Slack",
      status: slackStatus === PlatformStatus.ACTIVE ? "Active" : "Inactive",
      action: {
        label: slackLabel,
        onClick: () => {
          naviate("/dashboard/slack/modify");
        },
        isDisabled: slackChannelProcessing || slackPlatformStatus !== SlackPlatformStateEnum.IDLE ? true : false,
      },
      warningPrompt: expiredWorkspacesCount > 0 ? `Action required. ${expiredWorkspacesCount} spaces failed.` : "",
      icon: SlackIcon,
      // leads: slackLeads,
      isFetchingChannels: isFetchingChannels || false,
    },
  ];
  return (
    <div className={Styles.sourcesContainer}>
      {showHeading && (
        <div className={Styles.sourcesContainerHeading}>
          <h3>Your Sources</h3>
        </div>
      )}
      {sources.map((source, index) => (
        <SourceCard key={index} {...source} />
      ))}
    </div>
  );
};

export default Sources;
