import React, { useMemo, useState, useRef, useCallback, useEffect } from "react";
import { ColumnDef } from "@tanstack/react-table";
import CampaignTable from "@features/pages/Dashboard/CampaignList/components/CampaignTable";
import Styles from "./index.module.scss";
import Avatar from "@components/Avatar";
import { Search, X } from "lucide-react";
import HoverToggle from "@app/components/HoverToggle";
import LinkedInIcon from "@assets/icons/new/linkedin-dark-blue.svg";
import XIcon from "@assets/icons/new/x-dark-blue.svg";
import EmailIcon from "@assets/icons/new/email-dark-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-dark-blue.svg";
import EmailTemplateIcon from "@app/assets/images/template_module/maillogo.svg";
import LinkedInTemplateIcon from "@app/assets/images/template_module/linkedinlogo.svg";
import PhoneTemplateIcon from "@app/assets/images/template_module/phonelogo.svg";
import WhatsAppTemplateIcon from "@app/assets/images/template_module/whatsapplogo.svg";
import { useGetOutreachTemplatesQuery } from "@services/api/backend/outreach";
import {
  UniboxItemResponse,
  useLazySearchProspectsQuery,
  type OutboxProspectResponse,
} from "@services/api/backend/unibox";
import CampaignTableShimmer from "@features/pages/Dashboard/CampaignTableShimmer";
import OutboxDetailDrawer, { type OutboxContact } from "@components/OutboxDetailDrawer";
import usePaginatedCampaignConversations from "@hooks/use-paginated-campaign-conversation";
import { formatRelativeDate } from "@utils/date";
import CampaignCreationDialog from "../../CampaignCreationDialog";
import { useInView } from "react-intersection-observer";
import { useFetchUserQuery } from "@services/api";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";

// OutboxContact type is now exported from @components/OutboxDetailDrawer
// Re-export for backward compatibility
export type { OutboxContact } from "@components/OutboxDetailDrawer";

const determineStatus = (
  rawStatus?: string,
  hasReply?: boolean
): { status: OutboxContact["status"]; displayStatus: string } => {
  const normalized = (rawStatus || "").toLowerCase();
  const displayStatus = rawStatus?.trim() || (hasReply ? "Reply Received" : "In Progress");

  if (/error|fail|blocked/.test(normalized)) {
    return { status: "error", displayStatus };
  }

  if (/pause|paused|stopped|hold|on hold/.test(normalized)) {
    return { status: "paused", displayStatus };
  }

  if (hasReply || /completed|done|reply|responded|success|sent/.test(normalized)) {
    return { status: "completed", displayStatus };
  }

  return { status: "running", displayStatus };
};

const formatLastStep = (item: UniboxItemResponse): string => {
  const stepsCompleted = item.sequence_status?.steps_completed;
  const stepsTotal = item.sequence_status?.steps_total;

  if (stepsCompleted !== undefined && stepsTotal !== undefined) {
    return `Step ${stepsCompleted} of ${stepsTotal}`;
  }

  if (typeof item.sequence_step === "number") {
    return `Step ${item.sequence_step}`;
  }

  return "Sequence in progress";
};

const mapConversationToContact = (conversation: UniboxItemResponse): OutboxContact => {
  const emailCount = conversation.prospect.emails?.length ?? 0;
  const linkedinCount = conversation.prospect.linkedins?.length ?? 0;
  const phoneCount = conversation.prospect.phones?.length ?? 0;
  const hasReply = Boolean(conversation.reply_received_on);
  const { status: normalizedStatus, displayStatus } = determineStatus(conversation.sequence_status?.status, hasReply);

  return {
    id: conversation.id,
    keyContactName: conversation.prospect.name,
    companyName: conversation.prospect.company ?? "—",
    emailCount,
    linkedinCount,
    xCount: 0,
    phoneCount,
    lastStep: formatLastStep(conversation),
    status: normalizedStatus,
    leadId: conversation.short_code,
    lastActivity: conversation.updated_at,
    displayStatus,
    prospectId: conversation.prospect.id,
    prospectEmails: conversation.prospect.emails ?? [],
    prospectLinkedins: conversation.prospect.linkedins ?? [],
    prospectPhones: conversation.prospect.phones ?? [],
    photoUrl: conversation.prospect.photo_url ?? undefined,
  };
};

const mapSearchResultToContact = (searchResult: OutboxProspectResponse): OutboxContact => {
  const emailCount = searchResult.prospect.emails?.length ?? 0;
  const linkedinCount = searchResult.prospect.linkedins?.length ?? 0;
  const phoneCount = searchResult.prospect.phones?.length ?? 0;
  const hasReply = Boolean(searchResult.reply_received_on);
  const { status: normalizedStatus, displayStatus } = determineStatus(searchResult.sequence_status?.status, hasReply);

  return {
    id: searchResult.id,
    keyContactName: searchResult.prospect.name,
    companyName: searchResult.prospect.company ?? "—",
    emailCount,
    linkedinCount,
    xCount: 0,
    phoneCount,
    lastStep: formatLastStep({
      sequence_status: searchResult.sequence_status,
      sequence_step: searchResult.sequence_step,
    } as UniboxItemResponse),
    status: normalizedStatus,
    leadId: searchResult.short_code,
    lastActivity: searchResult.updated_at,
    displayStatus,
    prospectId: searchResult.prospect.id,
    photoUrl: searchResult.prospect.photo_url ?? undefined,
    prospectEmails: searchResult.prospect.emails ?? [],
    prospectLinkedins: searchResult.prospect.linkedins ?? [],
    prospectPhones: searchResult.prospect.phones ?? [],
  };
};

type OutboxContactsTableProps = {
  campaignId: string;
  instanceId: string;
  instanceName: string;
  instanceDescription?: string;
  decisionMakersCount?: number;
  playColor?: { primary: string; background: string; text: string };
  playTitle?: string;
  onViewActivity?: (itemId: string) => void;
  /**
   * When true, hides the left side of the header (play badge, instance name, search bar).
   * Used when this component is embedded in other views that have their own header.
   * If hideHeaderLeft=true and no template is selected, the entire header is hidden to avoid empty space.
   */
  hideHeaderLeft?: boolean;
  externalSearchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
};

// Custom contact badge component that only shows available contacts (no "Avail Now")
const ContactBadge: React.FC<{ type: "email" | "linkedin" | "x" | "phone"; count: number }> = ({ type, count }) => {
  const getIcon = () => {
    switch (type) {
      case "linkedin":
        return LinkedInIcon;
      case "email":
        return EmailIcon;
      case "phone":
        return PhoneIcon;
      case "x":
        return XIcon;
      default:
        return null;
    }
  };

  const icon = getIcon();

  return (
    <div className={Styles.outboxContactsTableContactBadge}>
      {icon && <img src={icon} alt={type} />}
      <span>{count}</span>
    </div>
  );
};

const OutboxContactsTable: React.FC<OutboxContactsTableProps> = ({
  campaignId,
  instanceId,
  instanceName,
  onViewActivity,
  hideHeaderLeft = false,
  externalSearchQuery,
  onSearchQueryChange,
}) => {
  const selectedTemplateId = useAppSelector((state) => state.templateNode.dripTemplate?.id);
  const [selectedItem, setSelectedItem] = useState<OutboxContact | null>(null);
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const setSearchQuery = onSearchQueryChange || setInternalSearchQuery;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [inboxOutboxView, setInboxOutboxView] = useState<"inbox" | "outbox">("outbox");
  const activeContactIndexRef = useRef(0);
  const shouldNavigateToNextRef = useRef(false);
  const previousContactCountRef = useRef(0);

  // Search state management
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchPages, setSearchPages] = useState<OutboxProspectResponse[][]>([]);
  const [searchInitialLoading, setSearchInitialLoading] = useState(false);
  const searchPageRef = useRef(1);
  const currentSearchQueryRef = useRef("");

  // Get company ID for search API
  const { data: user } = useFetchUserQuery();
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = useMemo(() => {
    if (user?.company?.id) {
      if (!activeCompany) {
        return user.company.id;
      }
      if (activeCompany.id === user.company.id) {
        return user.company.id;
      }
      return activeCompany.id;
    }
    return activeCompany?.id || null;
  }, [user?.company?.id, activeCompany]);

  const { data: templates } = useGetOutreachTemplatesQuery({ companyId: companyId ?? undefined }, { skip: !companyId });
  const selectedTemplate = templates?.find((t) => t.template_id === selectedTemplateId);

  // Search API hook
  const [fetchSearch, { data: searchResponse, isFetching: isSearchFetching }] = useLazySearchProspectsQuery();

  // Infinite scroll for search
  const { ref: searchLoadMoreRef, inView: searchInView } = useInView({
    threshold: 0.1,
  });

  const {
    isLoading: isConversationsLoading,
    hasMore,
    data: conversationPages,
    ref: loadMoreRef,
    fetchNextCampaignConversationsPage,
  } = usePaginatedCampaignConversations({ campaignId });

  const conversations = useMemo(() => {
    return (conversationPages?.flat() as UniboxItemResponse[]) || [];
  }, [conversationPages]);

  // Handle search query changes
  useEffect(() => {
    const trimmedQuery = searchQuery.trim();

    if (!trimmedQuery) {
      // Clear search and return to conversations
      if (isSearchActive) {
        setIsSearchActive(false);
        setSearchPages([]);
        searchPageRef.current = 1;
        setSearchInitialLoading(false);
        currentSearchQueryRef.current = "";
      }
      return;
    }

    // Only start new search if query actually changed
    if (trimmedQuery === currentSearchQueryRef.current) {
      return;
    }

    // Start new search
    currentSearchQueryRef.current = trimmedQuery;
    setIsSearchActive(true);
    setSearchPages([]);
    searchPageRef.current = 1;
    setSearchInitialLoading(true);

    fetchSearch({
      q: trimmedQuery,
      company: companyId || undefined,
      campaign: campaignId,
      page: 1,
      limit: 25,
      play_id: campaignId,
    });
  }, [searchQuery, campaignId, companyId, fetchSearch, isSearchActive]);

  // Accumulate search pages
  useEffect(() => {
    if (searchResponse?.data && isSearchActive) {
      const pageNum = searchResponse.metadata.page;

      setSearchPages((prev) => {
        // If this is page 1, reset the array (new search)
        if (pageNum === 1) {
          return [searchResponse.data];
        }
        // Otherwise, add to existing pages (infinite scroll)
        const newPages = [...prev];
        newPages[pageNum - 1] = searchResponse.data;
        return newPages;
      });

      // Only clear loading state when fetch completes
      if (!isSearchFetching && pageNum === 1) {
        setSearchInitialLoading(false);
      }
    }
  }, [searchResponse, isSearchActive, isSearchFetching]);

  // Infinite scroll for search
  useEffect(() => {
    if (searchInView && !isSearchFetching && companyId && isSearchActive && searchQuery.trim()) {
      const hasMore = searchResponse?.metadata
        ? searchResponse.metadata.page < searchResponse.metadata.total_page
        : false;
      if (hasMore) {
        searchPageRef.current += 1;
        fetchSearch({
          q: searchQuery,
          company: companyId || undefined,
          campaign: campaignId,
          page: searchPageRef.current,
          limit: 25,
          play_id: campaignId,
        });
      }
    }
  }, [searchInView, isSearchFetching, companyId, isSearchActive, searchQuery, searchResponse, fetchSearch, campaignId]);

  // Transform search results to contacts
  const searchContacts = useMemo(() => {
    const allData = searchPages.flat();
    return allData.map(mapSearchResultToContact);
  }, [searchPages]);

  // Use search results when search is active, otherwise use conversations
  const contacts = useMemo(() => {
    if (isSearchActive) {
      return searchContacts;
    }
    return conversations.map(mapConversationToContact);
  }, [isSearchActive, searchContacts, conversations]);

  // Check if there's more search data to load
  const searchHasMore = useMemo(() => {
    return searchResponse?.metadata ? searchResponse.metadata.page < searchResponse.metadata.total_page : false;
  }, [searchResponse]);

  // Use search hasMore when in search mode, otherwise use conversations hasMore
  const effectiveHasMore = isSearchActive ? searchHasMore : hasMore;

  // Use search loadMoreRef when in search mode, otherwise use conversations loadMoreRef
  const effectiveLoadMoreRef = isSearchActive ? searchLoadMoreRef : loadMoreRef;

  // Handle opening drawer - update URL
  const handleOpenDrawer = (item: OutboxContact, index?: number) => {
    onViewActivity?.(item.id);
    setSelectedItem(item);
    setIsSidebarOpen(true);
    if (index !== undefined) {
      activeContactIndexRef.current = index;
    } else {
      const foundIndex = contacts.findIndex((contact) => contact.id === item.id);
      if (foundIndex !== -1) {
        activeContactIndexRef.current = foundIndex;
      }
    }
  };

  // Handle closing drawer - remove from URL
  const handleCloseDrawer = () => {
    setIsSidebarOpen(false);
    setSelectedItem(null);
  };

  // Navigation handlers
  const handlePageUp = useCallback(() => {
    // Move to next contact (increment index)
    if (activeContactIndexRef.current < contacts.length - 1) {
      activeContactIndexRef.current++;
      const nextContact = contacts[activeContactIndexRef.current];
      setSelectedItem(nextContact);
      onViewActivity?.(nextContact.id);
    } else if (effectiveHasMore && !isConversationsLoading && !isSearchFetching) {
      // Mark that we want to navigate to the next contact after fetching
      shouldNavigateToNextRef.current = true;
      previousContactCountRef.current = contacts.length;
      if (isSearchActive && fetchSearch) {
        searchPageRef.current += 1;
        fetchSearch({
          q: searchQuery,
          company: companyId || undefined,
          campaign: campaignId,
          page: searchPageRef.current,
          limit: 25,
          play_id: campaignId,
        });
      } else if (fetchNextCampaignConversationsPage) {
        fetchNextCampaignConversationsPage();
      }
    }
  }, [
    contacts,
    effectiveHasMore,
    isConversationsLoading,
    isSearchFetching,
    isSearchActive,
    fetchNextCampaignConversationsPage,
    fetchSearch,
    searchQuery,
    companyId,
    campaignId,
    onViewActivity,
  ]);

  const handlePageDown = useCallback(() => {
    // Move to previous contact (decrement index)
    if (activeContactIndexRef.current > 0) {
      activeContactIndexRef.current--;
      const prevContact = contacts[activeContactIndexRef.current];
      setSelectedItem(prevContact);
      onViewActivity?.(prevContact.id);
    }
  }, [contacts, onViewActivity]);

  // Sync active contact index when drawer opens with a specific contact
  useEffect(() => {
    if (isSidebarOpen && selectedItem) {
      const contactIndex = contacts.findIndex((contact) => contact.id === selectedItem.id);
      if (contactIndex !== -1) {
        activeContactIndexRef.current = contactIndex;
      }
    }
  }, [isSidebarOpen, selectedItem, contacts]);

  // Auto-navigate to next contact after fetching new page
  useEffect(() => {
    const isLoading = isSearchActive ? isSearchFetching : isConversationsLoading;
    if (shouldNavigateToNextRef.current && !isLoading) {
      // Check if new contacts have been loaded
      const hasNewContacts = contacts.length > previousContactCountRef.current;

      if (hasNewContacts) {
        // New contacts have been loaded
        shouldNavigateToNextRef.current = false;

        // Navigate to the next contact in list
        if (contacts.length > activeContactIndexRef.current + 1) {
          activeContactIndexRef.current++;
          const nextContact = contacts[activeContactIndexRef.current];

          if (nextContact) {
            setSelectedItem(nextContact);
            onViewActivity?.(nextContact.id);
          }
        } else {
          // No new contacts, stop trying
          shouldNavigateToNextRef.current = false;
        }
      } else {
        // If there's no more data, stop trying
        if (!effectiveHasMore) {
          shouldNavigateToNextRef.current = false;
        }
      }
    }
  }, [contacts, effectiveHasMore, isConversationsLoading, isSearchFetching, isSearchActive, onViewActivity]);

  const isLoading = isSearchActive ? searchInitialLoading || isSearchFetching : isConversationsLoading;
  const shouldShowShimmer = isLoading && contacts.length === 0;

  const displayedContacts = inboxOutboxView === "inbox" ? contacts.filter((c) => c.status === "completed") : contacts;
  const shouldShowEmptyState = displayedContacts.length === 0 && !shouldShowShimmer;
  const emptyStateTitle = searchQuery
    ? "No contacts match your search"
    : inboxOutboxView === "inbox"
      ? "No replies yet"
      : "No Activity Yet";
  const emptyStateDescription = searchQuery
    ? "Try another keyword or clear the filter to see more contacts."
    : inboxOutboxView === "inbox"
      ? "Replies from decision makers will appear here."
      : "Configure Auto-Outreach for this play to see activity here";

  /**
   * Conditionally render header only when it has visible content.
   * Header should be shown if:
   * - Left side is visible (!hideHeaderLeft) - contains play badge, instance name, and search bar
   * - OR a template is selected (selectedTemplate exists) - shows template tag in right side
   *
   * This prevents empty header space when hideHeaderLeft=true and no template is selected,
   * which is common when this component is embedded in other views (e.g., Campaign ContactsTable).
   */
  const shouldShowHeader = !hideHeaderLeft || !!selectedTemplate;

  const columns = useMemo<ColumnDef<OutboxContact>[]>(() => {
    return [
      {
        accessorKey: "keyContactName",
        header: "Key Contact Name",
        cell: ({ row }) => (
          <div className={Styles.outboxContactsTableGeneralContainer}>
            <div className={Styles.outboxContactsTableProfileInfoContainer}>
              <div className={Styles.outboxContactsTableAvatarContainer}>
                <Avatar
                  name={row.original.keyContactName}
                  size="md"
                  className={Styles.outboxContactsTableAvatarContainer}
                />
              </div>
              <div className={Styles.outboxContactsTableTextContainer}>
                <p className={Styles.outboxContactsTableName}>{row.original.keyContactName}</p>
                <p className={Styles.outboxContactsTableCompanyName}>{row.original.companyName}</p>
              </div>
            </div>
            <div className={Styles.outboxContactsTableHoverToggleWrapper}>
              <HoverToggle
                onClick={(e) => {
                  e.stopPropagation();
                  const contactIndex = contacts.findIndex((contact) => contact.id === row.original.id);
                  handleOpenDrawer(row.original, contactIndex !== -1 ? contactIndex : undefined);
                }}
              />
            </div>
          </div>
        ),
      },
      {
        accessorKey: "templateType",
        header: "Template",
        cell: () => {
          if (!selectedTemplate) {
            return <span className={Styles.outboxContactsTableTemplateType}>—</span>;
          }

          const channels = selectedTemplate.stats?.channels_used || [];
          const channelIconMap: Record<string, string> = {
            email: EmailTemplateIcon,
            linkedin: LinkedInTemplateIcon,
            phone: PhoneTemplateIcon,
            whatsapp: WhatsAppTemplateIcon,
          };

          return (
            <div className={Styles.outboxContactsTableTemplateType}>
              {channels.length > 0 && (
                <div className={Styles.outboxContactsTableTemplateTypeIcons}>
                  {channels.map((channel, index) => {
                    const icon = channelIconMap[channel.toLowerCase()];
                    if (!icon) return null;
                    return (
                      <img
                        key={channel}
                        src={icon}
                        alt={channel}
                        className={Styles.outboxContactsTableTemplateTypeIcon}
                        style={{ zIndex: channels.length - index }}
                      />
                    );
                  })}
                </div>
              )}
              <span className={Styles.outboxContactsTableTemplateTypeName}>{selectedTemplate.name}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "lastActivity",
        header: () => <div style={{ textAlign: "center" }}>Last Activity</div>,
        cell: ({ row }) => (
          <span className={Styles.outboxContactsTableLastActivity}>
            {formatRelativeDate(new Date(row.original.lastActivity))}
          </span>
        ),
      },
      {
        accessorKey: "contacts",
        header: "Contacts Available",
        cell: ({ row }) => {
          const { emailCount, linkedinCount, xCount, phoneCount } = row.original;

          const badges = [
            emailCount > 0 ? <ContactBadge key="email" type="email" count={emailCount} /> : null,
            linkedinCount > 0 ? <ContactBadge key="linkedin" type="linkedin" count={linkedinCount} /> : null,
            xCount > 0 ? <ContactBadge key="x" type="x" count={xCount} /> : null,
            phoneCount > 0 ? <ContactBadge key="phone" type="phone" count={phoneCount} /> : null,
          ].filter(Boolean);

          if (!badges.length) {
            return <span className={Styles.outboxContactsTableContactsNotFound}>No contacts</span>;
          }

          return <div className={Styles.outboxContactsTableContactsContainer}>{badges}</div>;
        },
      },
      {
        accessorKey: "lastStep",
        header: "Steps",
        cell: ({ row }) => <span className={Styles.outboxContactsTableLastStep}>{row.original.lastStep}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const status = row.original.status;
          const displayStatus = row.original.displayStatus ?? status;
          return (
            <span
              className={[
                Styles.outboxContactsTableStatus,
                Styles[`outboxContactsTableStatus${status.charAt(0).toUpperCase() + status.slice(1)}`],
              ].join(" ")}
            >
              {displayStatus}
            </span>
          );
        },
      },
    ];
  }, [campaignId, onViewActivity, contacts]);

  return (
    <>
      {shouldShowHeader && (
        <div className={Styles.outboxContactsTableHeader}>
          {/* Left side: Play badge, instance name, and decision makers count */}
          {!hideHeaderLeft && (
            <div className={Styles.outboxContactsTableHeaderLeft}>
              <div className={Styles.outboxContactsTableHeaderInboxOutboxToggle}>
                <button
                  type="button"
                  className={
                    inboxOutboxView === "inbox"
                      ? `${Styles.outboxContactsTableHeaderToggleBtn} ${Styles.outboxContactsTableHeaderToggleBtnActive}`
                      : Styles.outboxContactsTableHeaderToggleBtn
                  }
                  onClick={() => setInboxOutboxView("inbox")}
                >
                  Inbox
                </button>
                <button
                  type="button"
                  className={
                    inboxOutboxView === "outbox"
                      ? `${Styles.outboxContactsTableHeaderToggleBtn} ${Styles.outboxContactsTableHeaderToggleBtnActive}`
                      : Styles.outboxContactsTableHeaderToggleBtn
                  }
                  onClick={() => setInboxOutboxView("outbox")}
                >
                  Outbox
                </button>
              </div>
            </div>
          )}
          {/* Right side: Template tag (if selected) and search bar (if left side visible) */}
          <div className={Styles.outboxContactsTableHeaderRight}>
            {/* Template tag: Shows selected template with channel icons and edit button */}
            {/* {selectedTemplate && (
              <div className={Styles.outboxContactsTableHeaderTemplateTag}>
                {selectedTemplate.stats?.channels_used && selectedTemplate.stats.channels_used.length > 0 && (
                  <div className={Styles.outboxContactsTableHeaderTemplateIcons}>
                    {selectedTemplate.stats.channels_used.map((channel, index) => {
                      const channelIconMap: Record<string, string> = {
                        email: EmailTemplateIcon,
                        linkedin: LinkedInTemplateIcon,
                        phone: PhoneTemplateIcon,
                        whatsapp: WhatsAppTemplateIcon,
                      };
                      const icon = channelIconMap[channel.toLowerCase()];
                      if (!icon) return null;
                      return (
                        <img
                          key={channel}
                          src={icon}
                          alt={channel}
                          className={Styles.outboxContactsTableHeaderTemplateIcon}
                          style={{ zIndex: selectedTemplate.stats.channels_used.length - index }}
                        />
                      );
                    })}
                  </div>
                )}
                <span className={Styles.outboxContactsTableHeaderTemplateName}>{selectedTemplate.name}</span>
                <button
                  className={Styles.outboxContactsTableHeaderEditTemplateButton}
                  onClick={() => setIsModalOpen(true)}
                  type="button"
                >
                  <PenTool size={14} className={Styles.outboxContactsTableHeaderEditTemplateIcon} />
                  <span>Edit</span>
                </button>
              </div>
            )} */}
            {/* Search bar: Only shown when left side is visible (hideHeaderLeft=false) */}
            {!hideHeaderLeft && (
              <div className={Styles.outboxContactsTableHeaderSearchBar}>
                <Search size={16} className={Styles.outboxContactsTableHeaderSearchBarIcon} />
                <input
                  type="text"
                  className={Styles.outboxContactsTableHeaderSearchBarInput}
                  placeholder="Search contacts..."
                  aria-label="Search contacts"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className={Styles.outboxContactsTableHeaderSearchBarClose}
                    onClick={() => setSearchQuery("")}
                    type="button"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      <div className={Styles.outboxContactsTableTableWrapper}>
        {shouldShowShimmer ? (
          <CampaignTableShimmer />
        ) : shouldShowEmptyState ? (
          <div className={Styles.outboxContactsTableEmptyState}>
            <h3 className={Styles.outboxContactsTableEmptyStateTitle}>{emptyStateTitle}</h3>
            <p className={Styles.outboxContactsTableEmptyStateDescription}>{emptyStateDescription}</p>
          </div>
        ) : (
          <CampaignTable
            data={displayedContacts}
            columns={columns}
            isCrmCampaign={true}
            className={Styles.outboxContactsTableRoot}
            wrapperClassName={Styles.outboxContactsTableWrapper}
            hasMore={effectiveHasMore}
            loadMoreRef={effectiveLoadMoreRef}
            handleRowClick={(contact, index) => {
              handleOpenDrawer(contact, index);
            }}
          />
        )}
      </div>
      {isSidebarOpen && selectedItem && (
        <OutboxDetailDrawer
          contact={selectedItem}
          open={isSidebarOpen}
          onClose={handleCloseDrawer}
          instanceName={instanceName}
          templateName={selectedTemplate?.name}
          onPageUp={handlePageUp}
          onPageDown={handlePageDown}
          canGoUp={activeContactIndexRef.current < contacts.length - 1 || (effectiveHasMore && !isLoading)}
          canGoDown={activeContactIndexRef.current > 0}
          leadShortCode={selectedItem.leadId}
          threadId={selectedItem.id}
        />
      )}
      <CampaignCreationDialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} playId={instanceId} />
    </>
  );
};

export default OutboxContactsTable;
