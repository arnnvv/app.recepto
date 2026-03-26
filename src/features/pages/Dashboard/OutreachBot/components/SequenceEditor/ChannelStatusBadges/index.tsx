import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import Button from "@components/Button";
import Styles from "./index.module.scss";
import { TemplateDrip, useGetChannelsStatusQuery } from "@services/api/backend/outreach";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchEmailAccountsQuery } from "@services/api/backend/email-accounts";
import { useFetchLinkedinAccountsQuery } from "@services/api/backend/linkedin-accounts";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";

interface ChannelStatusBadgesProps {
  dripTemplate: TemplateDrip | null;
}

const OUTREACH_ACCOUNTS_PATH = "/settings/outreach-accounts";

type StatusVariant = "active" | "inactive" | "manual";

const ChannelStatusBadges: React.FC<ChannelStatusBadgesProps> = ({ dripTemplate }) => {
  const navigate = useNavigate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id || "";

  const { data: emailAccounts } = useFetchEmailAccountsQuery({ companyId }, { skip: !companyId });
  const { data: linkedinAccounts } = useFetchLinkedinAccountsQuery({ companyId }, { skip: !companyId });
  const { data: channelsStatus = [] } = useGetChannelsStatusQuery({ companyId }, { skip: !companyId });

  const getChannelStatus = useCallback(
    (channel: string, template: TemplateDrip | null): "active" | "inactive" => {
      if (!template) return "active";

      const hasAutomatedSteps = template.nodes?.some(
        (node) => node.channel?.toLowerCase() === channel.toLowerCase() && node.automation_mode === "AUTOMATED"
      );

      if (!hasAutomatedSteps) return "active";

      const channelType = channel.toLowerCase();
      const channelStatus = channelsStatus.find((ch) => ch.channel_type.toLowerCase() === channelType);

      if (channelStatus) {
        return channelStatus.is_active ? "active" : "inactive";
      }

      if (channelType === "email") {
        return emailAccounts && emailAccounts.length > 0 ? "active" : "inactive";
      }
      if (channelType === "linkedin") {
        return linkedinAccounts && linkedinAccounts.length > 0 ? "active" : "inactive";
      }

      return "active";
    },
    [emailAccounts, linkedinAccounts, channelsStatus]
  );

  const getChannelIcon = (channel: string) => {
    switch (channel.toLowerCase()) {
      case "linkedin":
        return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.channelIcon} />;
      case "email":
        return <img src={IconMail} alt="Email" className={Styles.channelIcon} />;
      case "call":
        return <img src={IconPhone} alt="Phone" className={Styles.channelIcon} />;
      case "whatsapp":
        return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.channelIcon} />;
      default:
        return null;
    }
  };

  const getChannelRowData = useCallback(
    (channel: string) => {
      const status = getChannelStatus(channel, dripTemplate);
      const hasAutomatedSteps =
        dripTemplate?.nodes?.some(
          (node) => node.channel?.toLowerCase() === channel.toLowerCase() && node.automation_mode === "AUTOMATED"
        ) ?? false;

      let statusText: string;
      let variant: StatusVariant;

      if (hasAutomatedSteps) {
        if (status === "active") {
          statusText = "Authenticated";
          variant = "active";
        } else {
          statusText = "Not authenticated";
          variant = "inactive";
        }
      } else {
        statusText = "Manual only";
        variant = "manual";
      }

      return { statusText, variant };
    },
    [dripTemplate, getChannelStatus]
  );

  if (!dripTemplate?.channels?.length) {
    return null;
  }

  const handleOpenSettings = () => {
    setDialogOpen(false);
    navigate(OUTREACH_ACCOUNTS_PATH);
  };

  return (
    <>
      <button
        type="button"
        className={Styles.outreachChannelsButton}
        onClick={() => setDialogOpen(true)}
        title="View outreach channel status"
        aria-label="Outreach channels - view status"
      >
        <span className={Styles.outreachChannelsLabel}>Outreach channels</span>
        <div className={Styles.outreachChannelsIcons}>
          {dripTemplate.channels.map((channel) => (
            <span key={channel} className={Styles.outreachChannelIconWrap}>
              {getChannelIcon(channel)}
            </span>
          ))}
        </div>
      </button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent showCloseButton className={Styles.channelsDialogContent}>
          <DialogHeader>
            <DialogTitle>Outreach channels</DialogTitle>
          </DialogHeader>
          <DialogBody className={Styles.channelsDialogBody}>
            <div className={Styles.channelList}>
              {dripTemplate.channels.map((channel) => {
                const { statusText, variant } = getChannelRowData(channel);
                return (
                  <div
                    key={channel}
                    className={[
                      Styles.channelRow,
                      variant === "inactive" && Styles.channelRowInactive,
                      variant === "manual" && Styles.channelRowManual,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {getChannelIcon(channel)}
                    <div className={Styles.channelStatusInfo}>
                      <span className={Styles.channelName}>{channel}</span>
                      <span
                        className={[
                          Styles.channelStatusText,
                          variant === "active" && Styles.channelStatusTextActive,
                          variant === "inactive" && Styles.channelStatusTextInactive,
                          variant === "manual" && Styles.channelStatusTextManual,
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        {statusText}
                      </span>
                    </div>
                    <span
                      className={[
                        Styles.channelStatusDot,
                        variant === "active" && Styles.channelStatusDotActive,
                        variant === "inactive" && Styles.channelStatusDotInactive,
                        variant === "manual" && Styles.channelStatusDotManual,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    />
                  </div>
                );
              })}
            </div>
          </DialogBody>
          <DialogFooter className={Styles.channelsDialogFooter}>
            <Button variant="primary" onClick={handleOpenSettings}>
              Go to outreach accounts settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ChannelStatusBadges;
