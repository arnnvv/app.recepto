import { ColumnDef } from "@tanstack/react-table";
import { useMemo, memo } from "react";
import CampaignTable from "../../../CampaignList/components/CampaignTable";
import Styles from "./index.module.scss";
import { ArrowRight, Info } from "lucide-react";
import { Tooltip } from "@mui/material";
import MailIcon from "@assets/icons/social/mail.png";
import LinkedInIcon from "@assets/icons/social/linkedin.png";
import CreditIcon from "@assets/icons/new/credit-icon.svg";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";

export type PlayInstanceTableItem = {
  id: string; // Required for CampaignTable
  playColor: { primary: string; background: string; text: string };
  playTitle: string;
  instanceId: string;
  instanceName: string;
  instanceDescription: string;
  selectedTemplateId: string | null;
  dailyBudgetCredits: number | null;
  leadsCount: number;
  emailResponseRate: number;
  linkedinResponseRate: number;
  qualificationEnabled: boolean;
  statusType: "active" | "auto-qualify" | "manual";
  statusLabel: string;
  sequenceName: string;
};

interface PlayInstanceTableProps {
  data: PlayInstanceTableItem[];
  handleRowClick?: (instance: PlayInstanceTableItem) => void;
}

const TAG_SORT_ORDER: Record<PlayInstanceTableItem["statusType"], number> = {
  active: 0,
  "auto-qualify": 1,
  manual: 2,
};

const PlayInstanceTable: React.FC<PlayInstanceTableProps> = memo(({ data, handleRowClick }) => {
  const sortedData = useMemo(
    () => [...data].sort((a, b) => TAG_SORT_ORDER[a.statusType] - TAG_SORT_ORDER[b.statusType]),
    [data]
  );

  const columns = useMemo<ColumnDef<PlayInstanceTableItem>[]>(() => {
    return [
      {
        accessorKey: "instanceName",
        header: "Plays",
        cell: ({ row }) => {
          const { playTitle, instanceName, instanceId, leadsCount } = row.original;
          const colorScheme = getPlayColorScheme(instanceId);
          const PlayIcon = getIconForPlay(playTitle);
          return (
            <div className={Styles.playsCell}>
              <div className={Styles.playsCellIconBadge} style={{ backgroundColor: colorScheme.primary }}>
                <PlayIcon className={Styles.playsCellIcon} size={17} strokeWidth={2.5} color="white" />
              </div>
              <div className={Styles.playsCellText}>
                <span className={Styles.playsCellName}>{instanceName}</span>
                <span className={Styles.playsCellDecisionMakers}>
                  {leadsCount} decision maker{leadsCount !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
          );
        },
        meta: {
          maxWidth: "280px",
        },
      },
      {
        accessorKey: "sequenceName",
        header: "Sequence Name",
        cell: ({ row }) => {
          const { sequenceName, statusType } = row.original;
          const hasSequence = statusType === "active" && sequenceName && sequenceName !== "-";

          if (!hasSequence) {
            return (
              <div className={Styles.sequenceNameCell}>
                <span className={Styles.selectSequenceCta}>Select Sequence</span>
              </div>
            );
          }
          return (
            <div className={Styles.sequenceNameCell}>
              <div className={Styles.sequenceNameWithOpen}>
                <span className={Styles.sequenceName}>{sequenceName}</span>
                <span className={Styles.sequenceNameOpen}>
                  Open
                  <ArrowRight size={14} className={Styles.sequenceNameOpenIcon} />
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const { statusType, statusLabel, dailyBudgetCredits } = row.original;
          let badgeClass = Styles.statusBadge;
          if (statusType === "active") badgeClass += ` ${Styles.active}`;
          else if (statusType === "auto-qualify") badgeClass += ` ${Styles.autoQualify}`;
          else badgeClass += ` ${Styles.manual}`;

          const badge = (
            <div className={badgeClass}>
              <div className={Styles.statusDot} />
              <span>{statusLabel}</span>
              {statusType === "auto-qualify" && dailyBudgetCredits !== null && (
                <>
                  <span className={Styles.statusDivider} />
                  <span className={Styles.statusBudget}>
                    <img src={CreditIcon} alt="Credits" className={Styles.statusBudgetIcon} />
                    <span className={Styles.statusBudgetValue}>{dailyBudgetCredits}</span>
                    <span className={Styles.statusBudgetLabel}>credits/day</span>
                  </span>
                </>
              )}
            </div>
          );

          if (statusType === "auto-qualify") {
            return (
              <Tooltip title="Qualified leads are ready; assign a sequence to start outreach" arrow placement="top">
                <div className={Styles.statusBadgeWrap}>{badge}</div>
              </Tooltip>
            );
          }
          return badge;
        },
      },
      {
        accessorKey: "emailResponseRate",
        header: () => (
          <div className={Styles.headerWithTooltip}>
            Email response rate
            <Tooltip title="Replies / emails sent" arrow placement="top">
              <Info size={14} className={Styles.headerInfoIcon} />
            </Tooltip>
          </div>
        ),
        cell: ({ row }) => (
          <div className={Styles.statsContainer}>
            <img src={MailIcon} alt="Email" className={Styles.channelIcon} />
            <span className={Styles.statsValue}>{row.original.emailResponseRate.toFixed(1)}%</span>
          </div>
        ),
      },
      {
        accessorKey: "linkedinResponseRate",
        header: () => (
          <div className={Styles.headerWithTooltip}>
            LinkedIn response rate
            <Tooltip title="Replies / LinkedIn connections + InMails sent" arrow placement="top">
              <Info size={14} className={Styles.headerInfoIcon} />
            </Tooltip>
          </div>
        ),
        cell: ({ row }) => (
          <div className={Styles.statsContainer}>
            <img src={LinkedInIcon} alt="LinkedIn" className={Styles.channelIcon} />
            <span className={Styles.statsValue}>{row.original.linkedinResponseRate.toFixed(1)}%</span>
          </div>
        ),
      },
    ];
  }, []);

  return (
    <CampaignTable
      data={sortedData}
      columns={columns}
      handleRowClick={handleRowClick}
      wrapperClassName={Styles.playInstanceTableWrapper}
    />
  );
});

export default PlayInstanceTable;
