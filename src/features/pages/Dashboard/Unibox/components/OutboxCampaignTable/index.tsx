import { memo, useMemo } from "react";
import { ColumnDef } from "@tanstack/react-table";

import CampaignTable from "@features/pages/Dashboard/CampaignList/components/CampaignTable";
import { GroupedOutboxItem } from "@app/services/api/backend/outreach";
import Styles from "./index.module.scss";
import OutboxPlayCell from "./OutboxPlayCell";
import StepwiseChannelsCell from "./StepwiseChannelsCell";

interface OutboxCampaignTableProps {
  data: GroupedOutboxItem[];
  isLoading?: boolean;
  onRowClick?: (campaign: GroupedOutboxItem, rowIndex: number) => void;
}

const OutboxCampaignTable: React.FC<OutboxCampaignTableProps> = memo(({ data, isLoading, onRowClick }) => {
  const columns = useMemo<ColumnDef<GroupedOutboxItem>[]>(() => {
    return [
      {
        accessorKey: "name",
        header: "Play",
        cell: ({ row }) => (
          <OutboxPlayCell
            name={row.original.name}
            playId={row.original.id}
            decisionMakers={row.original.decision_makers.total}
          />
        ),
      },
      {
        accessorKey: "active_template",
        header: "Active Template",
        cell: ({ row }) => <span className={Styles.templateName}>{row.original.active_template?.name ?? "—"}</span>,
      },
      {
        accessorKey: "stepwise_channel",
        header: "Steps",
        cell: ({ row }) => <StepwiseChannelsCell steps={row.original.stepwise_channel} />,
      },
      {
        accessorKey: "emails_sent",
        header: "Emails Sent",
        cell: ({ row }) => <span className={Styles.metricValue}>{row.original.emails_sent.total}</span>,
      },
      {
        accessorKey: "linkedins_sent",
        header: "LinkedIn Sent",
        cell: ({ row }) => <span className={Styles.metricValue}>{row.original.linkedins_sent.total}</span>,
      },
      {
        accessorKey: "whatsapps_sent",
        header: "WhatsApp Sent",
        cell: ({ row }) => <span className={Styles.metricValue}>{row.original.whatsapps_sent.total}</span>,
      },
    ];
  }, []);

  if (!data.length && !isLoading) {
    return (
      <div className={Styles.emptyState}>
        <h3>No Outbox Activity Yet</h3>
        <p>Activate outreach templates for your plays to start tracking outbound activity.</p>
      </div>
    );
  }

  return (
    <CampaignTable
      data={data}
      columns={columns}
      handleRowClick={onRowClick}
      className={Styles.outboxCampaignTableRoot}
      wrapperClassName={Styles.outboxCampaignTableWrapper}
      isCrmCampaign={false}
    />
  );
});

OutboxCampaignTable.displayName = "OutboxCampaignTable";

export default OutboxCampaignTable;
