import { memo, useMemo, useState, useEffect } from "react";
import { ColumnDef } from "@tanstack/react-table";
import Styles from "./index.module.scss";
import CampaignTable from "@features/pages/Dashboard/CampaignList/components/CampaignTable";
import Avatar from "@components/Avatar";
import ReactCountryFlag from "react-country-flag";
import { countryCodeMap } from "@utils/constants";
import Tooltip from "@components/Tooltip";
import OutboxDetailDrawer, { convertUniboxItemToOutboxContact } from "@components/OutboxDetailDrawer";
import usePaginatedCampaignConversations from "@hooks/use-paginated-campaign-conversation";
import { UniboxItemResponse } from "@app/services/api/backend/unibox";
import { transformApiDataToUniboxItem } from "@features/pages/Dashboard/Unibox";
import type { UniboxItem } from "@features/pages/Dashboard/Unibox";
import { Linkedin, Mail, Phone } from "lucide-react";
import ContentShimmer from "@app/components/ContentShimmer";

type OutgoingMessagesProps = {
  campaignId: string;
};

const OutgoingMessages = memo((props: OutgoingMessagesProps) => {
  const { campaignId } = props;

  // Use paginated hook for conversations
  const {
    isLoading,
    hasMore,
    data: conversationPages,
    ref: loadMoreRef,
    fetchNextCampaignConversationsPage,
  } = usePaginatedCampaignConversations({ campaignId });

  // State for DetailSidebar
  const [selectedConversation, setSelectedConversation] = useState<UniboxItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isWaitingForNextPage, setIsWaitingForNextPage] = useState(false);

  const handleViewResponse = (leadId: string) => {
    // TODO: Implement view response functionality
    console.log("View response for lead:", leadId);
  };

  const handleRowClick = (conversation: UniboxItem, index: number) => {
    setSelectedConversation(conversation);
    setSelectedIndex(index);
    setSidebarOpen(true);
  };

  const handleSidebarClose = () => {
    setSidebarOpen(false);
    setSelectedConversation(null);
  };

  // No longer need transformToSidebarItem - we use transformApiDataToUniboxItem directly

  const conversations = !conversationPages?.length
    ? []
    : (conversationPages.flat() as UniboxItemResponse[]).map((conversation) =>
        transformApiDataToUniboxItem(conversation)
      );

  const handleSidebarPrev = () => {
    if (selectedIndex > 0) {
      const newIndex = selectedIndex - 1;
      setSelectedIndex(newIndex);
      setSelectedConversation(conversations[newIndex]);
    }
  };

  const handleSidebarNext = () => {
    if (selectedIndex < conversations.length - 2) {
      const newIndex = selectedIndex + 1;
      setSelectedIndex(newIndex);
      setSelectedConversation(conversations[newIndex]);
    } else if (hasMore && !isLoading) {
      setIsWaitingForNextPage(true);
      fetchNextCampaignConversationsPage();
    }
  };

  // Handle waiting for next page when navigating
  useEffect(() => {
    if (isWaitingForNextPage && !isLoading && conversations.length > selectedIndex + 1) {
      const newIndex = selectedIndex + 1;
      setSelectedIndex(newIndex);
      setSelectedConversation(conversations[newIndex]);
      setIsWaitingForNextPage(false);
    }
  }, [isWaitingForNextPage, isLoading, conversations.length, selectedIndex, conversations]);

  const columns = useMemo<ColumnDef<UniboxItem>[]>(() => {
    return [
      {
        accessorKey: "recipient.name",
        header: "Prospect",
        cell: ({ row }) => (
          <div className={Styles.outgoingMessagesProspectCell}>
            <div className={Styles.outgoingMessagesAvatarContainer}>
              <Avatar
                name={row.original.recipient.name}
                src={row.original.recipient.avatarUrl}
                size="md"
                className={Styles.outgoingMessagesAvatarFallback}
              />
            </div>
            <div className={Styles.outgoingMessagesProspectMeta}>
              <span className={Styles.outgoingMessagesProspectName}>{row.original.recipient.name}</span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "recipient.company",
        header: "Company & Location",
        cell: ({ row }) => {
          const countryCode = countryCodeMap(row.original.recipient.country || "");
          return (
            <div className={Styles.outgoingMessagesCompanyCell}>
              <div className={Styles.outgoingMessagesCompanyName}>{row.original.recipient.company || "—"}</div>
              {countryCode && (
                <Tooltip
                  content={
                    <div className={Styles.outgoingMessagesCountryFlagTooltip}>{row.original.recipient.country}</div>
                  }
                  placement="top"
                >
                  <ReactCountryFlag countryCode={countryCode} svg className={Styles.outgoingMessagesCountryFlag} />
                </Tooltip>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "recipient.emails",
        header: "Contacts Available",
        cell: ({ row }) => {
          // Calculate counts from prospect arrays
          const emailCount = row.original.recipient.emails?.length || 0;
          const linkedinCount = row.original.recipient.linkedins?.length || 0;
          const phoneCount = row.original.recipient.phones?.length || 0;

          const channelSummary = [
            { key: "emails", label: "Email", icon: Mail, count: emailCount },
            { key: "linkedins", label: "LinkedIn", icon: Linkedin, count: linkedinCount },
            { key: "phones", label: "Phone", icon: Phone, count: phoneCount },
          ].filter((item) => item.count && item.count > 0);

          if (!channelSummary.length) {
            return <span className={Styles.outgoingMessagesNoContacts}>No contacts</span>;
          }

          return (
            <div className={Styles.outgoingMessagesChannelMix}>
              {channelSummary.map((channel) => (
                <span key={channel.key} className={Styles.outgoingMessagesChannelChip}>
                  <channel.icon size={14} />
                  <span>{channel.count}</span>
                  <span className={Styles.outgoingMessagesChannelLabel}>{channel.label}</span>
                </span>
              ))}
            </div>
          );
        },
      },
      {
        accessorKey: "sourceStage",
        header: "Sequence",
        cell: ({ row }) => {
          // Parse sourceStage which has format: "{status} - Step {X} of {Y}"
          const sourceStage = row.original.sourceStage || "";
          const match = sourceStage.match(/^(.+?) - Step (\d+) of (\d+)$/);

          if (!match) {
            return <span className={Styles.outgoingMessagesSequenceStatusNoSequence}>No sequence</span>;
          }

          const [, status, stepsCompleted, stepsTotal] = match;

          // Check if replied based on reply_received_on field
          const isReplied = (row.original as any).reply_received_on !== null;

          if (isReplied) {
            return (
              <div className={Styles.outgoingMessagesSequenceStack}>
                <div className={`${Styles.outgoingMessagesStatusBadge} ${Styles.outgoingMessagesStatusBadgeSuccess}`}>
                  Replied
                </div>
                <button
                  className={Styles.outgoingMessagesSequenceStatusRepliedButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewResponse(row.original.leadShortCode);
                  }}
                >
                  View response
                </button>
              </div>
            );
          }

          if (status.toLowerCase().includes("completed")) {
            return (
              <div className={Styles.outgoingMessagesSequenceStack}>
                <div className={`${Styles.outgoingMessagesStatusBadge} ${Styles.outgoingMessagesStatusBadgePending}`}>
                  Sequence complete
                </div>
                <span className={Styles.outgoingMessagesSequenceStatusCompletedAction}>No response yet</span>
              </div>
            );
          }

          return (
            <div className={Styles.outgoingMessagesSequenceProgressBlock}>
              <div className={Styles.outgoingMessagesSequenceProgressHeader}>
                <span className={Styles.outgoingMessagesSequenceProgressText}>
                  Step {stepsCompleted} of {stepsTotal}
                </span>
              </div>
              <div className={Styles.outgoingMessagesSequenceProgressBar}>
                <div
                  className={Styles.outgoingMessagesSequenceProgressFill}
                  style={{
                    width: `${Math.min(100, (parseInt(stepsCompleted) / Math.max(1, parseInt(stepsTotal))) * 100)}%`,
                  }}
                />
              </div>
            </div>
          );
        },
      },
    ];
  }, [handleViewResponse]);

  // Handle loading state
  if (isLoading) {
    const loadingRootClassName = Styles.outgoingMessagesEmptyState;
    return (
      <div className={loadingRootClassName}>
        <ContentShimmer variant="list" rows={5} ariaLabel="Loading outgoing messages" />
      </div>
    );
  }

  // Handle empty state
  if (conversations.length === 0) {
    return (
      <div className={Styles.outgoingMessagesEmptyState}>
        <div className={Styles.outgoingMessagesEmptyStateTitle}>No Outgoing Messages Yet</div>
        <div className={Styles.outgoingMessagesEmptyStateDescription}>
          Start reaching out to contacts to see outgoing messages here
        </div>
      </div>
    );
  }

  return (
    <>
      <CampaignTable
        hasMore={hasMore}
        loadMoreRef={loadMoreRef}
        data={conversations}
        columns={columns}
        isCrmCampaign={true}
        handleRowClick={handleRowClick}
      />

      {selectedConversation && (
        <OutboxDetailDrawer
          contact={convertUniboxItemToOutboxContact(selectedConversation)}
          open={sidebarOpen}
          onClose={handleSidebarClose}
          onPageUp={handleSidebarNext}
          onPageDown={handleSidebarPrev}
          canGoUp={selectedIndex < conversations.length - 1}
          canGoDown={selectedIndex > 0}
          leadShortCode={selectedConversation.leadShortCode}
          threadId={selectedConversation.id}
        />
      )}
    </>
  );
});

export default OutgoingMessages;
