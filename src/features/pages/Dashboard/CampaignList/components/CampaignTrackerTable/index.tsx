import { ColumnDef, RowSelectionState } from "@tanstack/react-table";
import { useCallback, useMemo, memo } from "react";
import { BotMessageSquare } from "lucide-react";
import CampaignTable from "../CampaignTable";
import ContactListCell from "../ContactList";
// import OutreachCell from "../Outreach";
// import OutreachTemplate from "../OutreachTemplate";
import AccountsCell from "../Accounts";
import ContactsEnriched from "../ContactsEnriched";
import AutomationConfig from "../AutomationConfig";
import LastUpdatedCell from "../LastUpdatedCell";
import { Campaign } from "@app/types";
import { getLatestPlayUpdateTimestamp } from "@utils/date";
import Styles from "./index.module.scss";
// import { BotMessageSquare } from "lucide-react";

export type PlayMetadataMap = Record<
  string,
  { updated_at?: string; updated_by_users?: Array<{ user_id: string; name: string; updated_at?: string }> }
>;

interface CampaignTrackerTableProps {
  data: Campaign[];
  itemsPerPage?: number;
  pages?: number;
  currentPage?: number;
  handleRowClick?: (campaign: Campaign, rowIndex: number) => void;
  rowSelection?: RowSelectionState;
  setRowSelection?: (selection: RowSelectionState | ((prev: RowSelectionState) => RowSelectionState)) => void;
  playMetadataByCompanyPlayId?: PlayMetadataMap;
  playInstanceIsActiveByInstanceId?: Record<string, boolean>;
}

const CampaignTrackerTable: React.FC<CampaignTrackerTableProps> = memo(
  ({ data, handleRowClick, playMetadataByCompanyPlayId = {}, playInstanceIsActiveByInstanceId = {} }) => {
    const handleViewCampaign = useCallback(
      (campaign: Campaign, rowIndex: number) => {
        handleRowClick?.(campaign, rowIndex);
      },
      [handleRowClick]
    );

    const columns = useMemo<ColumnDef<Campaign>[]>(() => {
      return [
        {
          accessorKey: "contactListName",
          header: "Your Active Plays",
          cell: ({ row }) => {
            const playInstanceId = row.original.play?.id ?? row.original.id;
            const isActive = playInstanceIsActiveByInstanceId[playInstanceId];
            return (
              <ContactListCell
                name={row.original.play?.title || row.original.name}
                avatarUrl={""}
                campaignId={row.original.id}
                playId={row.original.play?.id}
                isActive={isActive}
              />
            );
          },
          meta: {
            maxWidth: "30rem",
          },
        },
        {
          accessorKey: "accounts",
          header: "Accounts",
          cell: ({ row }) => {
            const instanceId = row.original.id;
            const playId = row.original.play?.id;
            const metadata =
              (instanceId != null ? playMetadataByCompanyPlayId[instanceId] : undefined) ??
              (playId != null ? playMetadataByCompanyPlayId[playId] : undefined);
            const lastUpdatedAt = getLatestPlayUpdateTimestamp({
              updated_at: metadata?.updated_at ?? row.original.play?.updated_at,
              updated_by_users: metadata?.updated_by_users ?? row.original.play?.updated_by_users,
            });
            return (
              <AccountsCell
                count={row.original.accounts.total}
                qualifiedNewlyAdded={row.original.qualified?.newly_added}
                lastUpdatedAt={lastUpdatedAt}
              />
            );
          },
        },
        {
          accessorKey: "automationConfig",
          header: () => (
            <div className={Styles.automationConfigHeader}>
              <BotMessageSquare className={Styles.automationConfigHeaderIcon} size={14} strokeWidth={2.5} />
              <span>Auto-Qualify</span>
            </div>
          ),
          cell: ({ row }) => (
            <AutomationConfig
              autoQualificationEnabled={row.original.automation_config?.auto_qualification_enabled ?? false}
              autoPhoneEnrichEnabled={row.original.automation_config?.auto_phone_enrich_enabled ?? false}
            />
          ),
        },
        // {
        //   accessorKey: "autoOutreach",
        //   header: "Channels",
        //   cell: ({ row }) => {
        //     return <OutreachCell reachout={row.original.reachout_channel} />;
        //   },
        // },

        {
          accessorKey: "contactsEnriched",
          header: "Contacts Enriched",
          cell: ({ row }) => (
            <ContactsEnriched emailCount={row.original.emails.total} linkedinCount={row.original.linkedin.total} />
          ),
        },
        {
          accessorKey: "play.updated_at",
          header: "Last configured",
          meta: { minWidth: "7rem" },
          cell: ({ row }) => {
            const playId = row.original.play?.id;
            const metadata = playId != null ? playMetadataByCompanyPlayId[playId] : undefined;
            const updatedAt = metadata?.updated_at ?? row.original.play?.updated_at;
            const updatedByUsers = metadata?.updated_by_users ?? row.original.play?.updated_by_users;
            return <LastUpdatedCell updatedAt={updatedAt} updatedByUsers={updatedByUsers} />;
          },
        },

        // {
        //   accessorKey: "outreachTemplate",
        //   header: () => (
        //     <div className={Styles.outreachTemplateHeader}>
        //       <Megaphone className={Styles.outreachTemplateHeaderIcon} size={14} strokeWidth={2.5} />
        //       <span>Outreach Sequence</span>
        //     </div>
        //   ),
        //   cell: ({ row }) => <OutreachTemplate template={row.original.outreach_template} />,
        // },
      ];
    }, [handleViewCampaign, playMetadataByCompanyPlayId, playInstanceIsActiveByInstanceId]);

    return <CampaignTable data={data} columns={columns} handleRowClick={handleRowClick} />;
  }
);

export default CampaignTrackerTable;
