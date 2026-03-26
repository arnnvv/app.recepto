import React, { useEffect, useState, useRef } from "react";
import { useInView } from "react-intersection-observer";
import Styles from "../../index.module.scss";
import { formatRelativeDate, handleLeadTime } from "@utils/date";
import Avatar from "@components/Avatar";
import OutboxDetailDrawer, { convertUniboxItemToOutboxContact } from "@components/OutboxDetailDrawer";
import UniboxTableShimmer from "../../UniboxTableShimmer";
import Label, { type LabelType } from "../Label";
import {
  useLazyFetchUniboxQuery,
  useLazyFetchOutboxProspectsQuery,
  useLazySearchProspectsQuery,
  type UniboxItemResponse,
  type OutboxProspectResponse,
} from "@app/services/api/backend/unibox";
import UniboxSearchBar from "@components/UniboxSearchBar";
import SequenceStatus from "@components/SequenceStatus";
import ReactCountryFlag from "react-country-flag";
import { countryCodeMap } from "@utils/constants";
import Tooltip from "@components/Tooltip";
import { useGetCompanyPlaysQuery } from "@services/api";
import { getPlayColorScheme } from "@utils/color-scheme";
import HoverToggle from "@app/components/HoverToggle";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import type { UniboxItem } from "../../index";
import { transformApiDataToUniboxItem, transformOutboxApiDataToUniboxItem, resolvePlayDisplayName } from "../../index";
import EmailIcon from "@assets/icons/new/mail.svg";
import LinkedinIcon from "@assets/icons/linkedin-large.svg";
import WhatsappIcon from "@assets/icons/whatsapp.svg";
import SlackIcon from "@assets/icons/slack-small.svg";
import InboxIcon from "@app/assets/icons/social/checked.png";
import OutboxIcon from "@app/assets/icons/social/send (1).png";
import EmptyStateIcon from "@assets/icons/new/empty-archive.png";

const PAGE_SIZE = 25;

function isUnreadMessage(dateString: string): boolean {
  const messageDate = handleLeadTime(dateString);
  const currentDate = new Date();
  const diffInMs = currentDate.getTime() - messageDate.getTime();
  const diffInDays = diffInMs / (1000 * 60 * 60 * 24);
  return diffInDays <= 2;
}

const MessageSnippet: React.FC<{
  subject?: string;
  content?: string;
  fallbackSnippet?: string;
}> = ({ subject, content, fallbackSnippet }) => {
  const stripHtml = (html: string): string => {
    if (typeof window === "undefined") {
      return html
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .trim();
    }
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };
  const truncateText = (text: string, maxLength: number = 100): string => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength).trim() + "...";
  };
  if (subject && content) {
    const bodyText = stripHtml(content);
    const truncatedBody = truncateText(bodyText, 80);
    return (
      <div className={Styles.uniboxSnippetContainer}>
        <div className={Styles.uniboxSnippetHeader}>{subject}</div>
        <div className={Styles.uniboxSnippetBody}>{truncatedBody}</div>
      </div>
    );
  }
  return <div className={Styles.uniboxSnippetTitleOnly}>{fallbackSnippet || ""}</div>;
};

const EmptyState: React.FC = () => (
  <div className={Styles.uniboxEmpty}>
    <img src={EmptyStateIcon} alt="No conversations" className={Styles.uniboxEmptyIcon} />
    <h3 className={Styles.uniboxEmptyTitle}>No conversations yet</h3>
    <p className={Styles.uniboxEmptyText}>
      It looks like there are no conversations that match your current filters.
      <br />
      Try adjusting your search or filter settings.
    </p>
  </div>
);

export interface UniboxInboxOutboxTableProps {
  companyId: string | null;
  /** When set, only data for this play/instance is shown (instance filter) */
  playId: string;
}

const UniboxInboxOutboxTable: React.FC<UniboxInboxOutboxTableProps> = ({ companyId, playId }) => {
  const [activeTab, setActiveTab] = useState<"inbox" | "outbox">("inbox");
  const [activeItem, setActiveItem] = useState<UniboxItem | null>(null);
  const [inboxPages, setInboxPages] = useState<UniboxItemResponse[][]>([]);

  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: companyId ?? "", active: true },
    { skip: !companyId }
  );
  const instanceById = useMemo(() => {
    const map = new Map<string, { title: string }>();
    const instances = companyPlays?.flatMap((play) => play.instances?.filter((inst) => inst.is_active) ?? []) ?? [];
    instances.forEach((inst) => map.set(inst.id, { title: inst.title }));
    return map;
  }, [companyPlays]);
  const inboxPageRef = useRef(1);
  const [inboxInitialLoading, setInboxInitialLoading] = useState(true);
  const [outboxPages, setOutboxPages] = useState<OutboxProspectResponse[][]>([]);
  const outboxPageRef = useRef(1);
  const [outboxInitialLoading, setOutboxInitialLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchPages, setSearchPages] = useState<OutboxProspectResponse[][]>([]);
  const searchPageRef = useRef(1);
  const [searchInitialLoading, setSearchInitialLoading] = useState(false);
  const currentSearchQueryRef = useRef("");

  const { ref: inboxLoadMoreRef, inView: inboxInView } = useInView({ threshold: 0.1 });
  const { ref: outboxLoadMoreRef, inView: outboxInView } = useInView({ threshold: 0.1 });
  const { ref: searchLoadMoreRef, inView: searchInView } = useInView({ threshold: 0.1 });

  const [fetchInbox, { data: inboxResponse, isFetching: isInboxFetching, error: inboxError }] =
    useLazyFetchUniboxQuery();
  const [fetchOutbox, { data: outboxResponse, isFetching: isOutboxFetching, error: outboxError }] =
    useLazyFetchOutboxProspectsQuery();
  const [fetchSearch, { data: searchResponse, isFetching: isSearchFetching, error: searchError }] =
    useLazySearchProspectsQuery();

  useEffect(() => {
    if (!companyId || !playId) return;
    setInboxPages([]);
    setOutboxPages([]);
    inboxPageRef.current = 1;
    outboxPageRef.current = 1;
    setInboxInitialLoading(true);
    setOutboxInitialLoading(true);
    fetchInbox({
      page: 1,
      limit: PAGE_SIZE,
      companyId: companyId || undefined,
      play_id: playId,
    });
    fetchOutbox({
      page: 1,
      limit: PAGE_SIZE,
      companyId: companyId || undefined,
      play_id: playId,
    });
  }, [companyId, playId, fetchInbox, fetchOutbox]);

  useEffect(() => {
    if (inboxResponse?.data) {
      setInboxPages((prev) => {
        const pageNum = inboxResponse.metadata.page;
        const newPages = [...prev];
        newPages[pageNum - 1] = inboxResponse.data;
        return newPages;
      });
      setInboxInitialLoading(false);
    }
  }, [inboxResponse]);

  useEffect(() => {
    if (outboxResponse?.data) {
      setOutboxPages((prev) => {
        const pageNum = outboxResponse.metadata.page;
        const newPages = [...prev];
        newPages[pageNum - 1] = outboxResponse.data;
        return newPages;
      });
      setOutboxInitialLoading(false);
    }
  }, [outboxResponse]);

  useEffect(() => {
    if (!companyId || !playId || !inboxInView || isInboxFetching || activeTab !== "inbox" || inboxInitialLoading)
      return;
    const hasMore = inboxResponse?.metadata ? inboxResponse.metadata.page < inboxResponse.metadata.total_page : false;
    if (hasMore) {
      inboxPageRef.current += 1;
      fetchInbox({
        page: inboxPageRef.current,
        limit: PAGE_SIZE,
        companyId: companyId || undefined,
        play_id: playId,
      });
    }
  }, [companyId, playId, inboxInView, isInboxFetching, activeTab, inboxInitialLoading, inboxResponse, fetchInbox]);

  useEffect(() => {
    if (!companyId || !playId || !outboxInView || isOutboxFetching || activeTab !== "outbox" || outboxInitialLoading)
      return;
    const hasMore = outboxResponse?.metadata
      ? outboxResponse.metadata.page < outboxResponse.metadata.total_page
      : false;
    if (hasMore) {
      outboxPageRef.current += 1;
      fetchOutbox({
        page: outboxPageRef.current,
        limit: PAGE_SIZE,
        companyId: companyId || undefined,
        play_id: playId,
      });
    }
  }, [companyId, playId, outboxInView, isOutboxFetching, activeTab, outboxInitialLoading, outboxResponse, fetchOutbox]);

  const inboxItems = inboxPages.flat().map(transformApiDataToUniboxItem);
  const outboxItems = outboxPages.flat().map(transformOutboxApiDataToUniboxItem);
  const searchItems = searchPages.flat().map(transformOutboxApiDataToUniboxItem);

  const inboxHasMore =
    inboxResponse?.metadata != null ? inboxResponse.metadata.page < inboxResponse.metadata.total_page : false;
  const outboxHasMore =
    outboxResponse?.metadata != null ? outboxResponse.metadata.page < outboxResponse.metadata.total_page : false;
  const searchHasMore =
    searchResponse?.metadata != null ? searchResponse.metadata.page < searchResponse.metadata.total_page : false;

  const handleSearchQueryChange = (query: string) => setSearchQuery(query);

  const handleSearch = (query: string) => {
    if (!query.trim()) {
      const wasSearchActive = isSearchActive;
      setIsSearchActive(false);
      setSearchPages([]);
      searchPageRef.current = 1;
      setSearchInitialLoading(false);
      currentSearchQueryRef.current = "";
      setSearchQuery("");
      if (wasSearchActive && companyId && playId) {
        setInboxPages([]);
        setOutboxPages([]);
        inboxPageRef.current = 1;
        outboxPageRef.current = 1;
        setInboxInitialLoading(true);
        setOutboxInitialLoading(true);
        fetchInbox({
          page: 1,
          limit: PAGE_SIZE,
          companyId: companyId || undefined,
          play_id: playId,
        });
        fetchOutbox({
          page: 1,
          limit: PAGE_SIZE,
          companyId: companyId || undefined,
          play_id: playId,
        });
      }
      return;
    }
    const trimmed = query.trim();
    if (trimmed === currentSearchQueryRef.current) return;
    currentSearchQueryRef.current = trimmed;
    setIsSearchActive(true);
    setSearchPages([]);
    searchPageRef.current = 1;
    setSearchInitialLoading(true);
    fetchSearch({
      q: trimmed,
      company: companyId || undefined,
      page: 1,
      limit: PAGE_SIZE,
      play_id: playId,
    });
  };

  useEffect(() => {
    if (searchResponse?.data && isSearchActive) {
      const pageNum = searchResponse.metadata.page;
      setSearchPages((prev) => {
        if (pageNum === 1) return [searchResponse.data];
        const next = [...prev];
        next[pageNum - 1] = searchResponse.data;
        return next;
      });
      if (!isSearchFetching && pageNum === 1) setSearchInitialLoading(false);
    }
  }, [searchResponse, isSearchActive, isSearchFetching]);

  useEffect(() => {
    if (!searchInView || isSearchFetching || !companyId || !playId || !isSearchActive || !searchQuery.trim()) return;
    if (!searchHasMore) return;
    searchPageRef.current += 1;
    fetchSearch({
      q: searchQuery.trim(),
      company: companyId || undefined,
      page: searchPageRef.current,
      limit: PAGE_SIZE,
      play_id: playId,
    });
  }, [searchInView, isSearchFetching, companyId, playId, isSearchActive, searchQuery, searchHasMore, fetchSearch]);

  const showInboxLoading = activeTab === "inbox" && inboxInitialLoading && inboxPages.length === 0 && isInboxFetching;
  const showOutboxLoading =
    activeTab === "outbox" && outboxInitialLoading && outboxPages.length === 0 && isOutboxFetching;

  const handleTabChange = (tab: "inbox" | "outbox") => setActiveTab(tab);

  const isTabsDisabled = isSearchActive || searchQuery.trim().length > 0;
  const currentItems = isSearchActive ? searchItems : activeTab === "inbox" ? inboxItems : outboxItems;
  const loadMoreRef = isSearchActive ? searchLoadMoreRef : activeTab === "inbox" ? inboxLoadMoreRef : outboxLoadMoreRef;
  const hasMore = isSearchActive ? searchHasMore : activeTab === "inbox" ? inboxHasMore : outboxHasMore;
  const isFetching = isSearchActive ? isSearchFetching : activeTab === "inbox" ? isInboxFetching : isOutboxFetching;

  const renderRow = (row: UniboxItem, rowIndex: number, isInbox: boolean) => {
    const shouldAddTrigger = hasMore && rowIndex === Math.max(0, currentItems.length - 5);
    const isUnread = isInbox && isUnreadMessage(row.date);
    return (
      <div
        key={row.id}
        ref={shouldAddTrigger ? loadMoreRef : undefined}
        className={[
          Styles.uniboxRow,
          activeItem?.id === row.id ? Styles.uniboxRowSelected : "",
          isUnread ? Styles.uniboxRowUnread : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-selected={activeItem?.id === row.id}
        onClick={() => setActiveItem(row)}
      >
        <div className={Styles.uniboxCellRecipient}>
          <div className={Styles.uniboxProfileInfoContainer}>
            <div className={Styles.uniboxAvatarContainer}>
              <Avatar
                src={row.recipient.avatarUrl}
                name={row.recipient.name}
                size="md"
                className={Styles.uniboxAvatarContainer}
              />
            </div>
            <div className={Styles.uniboxTextContainer}>
              <p className={Styles.uniboxRecipientName}>{row.recipient.name}</p>
              <p className={Styles.uniboxRecipientTime}>
                {formatRelativeDate(handleLeadTime(row.date))}{" "}
                {isInbox && isUnread ? <span className={Styles.uniboxUnreadBadge}>New</span> : null}
              </p>
            </div>
          </div>
          <div className={Styles.uniboxHoverToggleWrapper}>
            <HoverToggle />
          </div>
        </div>
        <div className={Styles.uniboxCellCompany}>
          <div className={Styles.uniboxCompanyInfo}>
            {row.country && countryCodeMap(row.country) && (
              <Tooltip content={<div>{row.country}</div>} placement="top">
                <ReactCountryFlag
                  countryCode={countryCodeMap(row.country) || ""}
                  svg
                  className={Styles.uniboxCountryFlag}
                />
              </Tooltip>
            )}
            <div className={Styles.uniboxCompanyText}>
              <div className={Styles.uniboxCompanyName}>{row.company || "—"}</div>
              {row.designation && <div className={Styles.uniboxDesignation}>{row.designation}</div>}
            </div>
          </div>
        </div>
        <div className={Styles.uniboxCellChannel}>
          {isInbox ? (
            <>
              {row.sourceType === "email" && <img src={EmailIcon} alt="Email" width={16} height={16} />}
              {row.sourceType === "linkedin" && <img src={LinkedinIcon} alt="LinkedIn" width={16} height={16} />}
              {row.sourceType === "whatsapp" && <img src={WhatsappIcon} alt="WhatsApp" width={16} height={16} />}
              {row.sourceType === "slack" && <img src={SlackIcon} alt="Slack" width={16} height={16} />}
            </>
          ) : (
            row.channels?.map((channel, idx) => {
              if (channel === "email") return <img key={idx} src={EmailIcon} alt="Email" width={16} height={16} />;
              if (channel === "linkedin")
                return <img key={idx} src={LinkedinIcon} alt="LinkedIn" width={16} height={16} />;
              if (channel === "whatsapp")
                return <img key={idx} src={WhatsappIcon} alt="WhatsApp" width={16} height={16} />;
              if (channel === "slack") return <img key={idx} src={SlackIcon} alt="Slack" width={16} height={16} />;
              return null;
            })
          )}
        </div>
        <div className={Styles.uniboxCellContent}>
          <MessageSnippet subject={row.subject} content={row.content} fallbackSnippet={row.snippet} />
        </div>
        <div className={Styles.uniboxCellLabel}>
          {row.label === "Unclassified" ? (
            <div className={Styles.uniboxStepsStatusContainer}>
              {row.sequenceStatus ? (
                <SequenceStatus status={row.sequenceStatus} displayStatus={row.displayStatus} />
              ) : (
                <span className={Styles.uniboxSnippet}>—</span>
              )}
            </div>
          ) : (
            <Label label={row.label as LabelType} />
          )}
        </div>
        <div className={Styles.uniboxCellSource}>
          {(() => {
            const playName = resolvePlayDisplayName(
              row.playId,
              row.sourceStage,
              row.playTitle,
              row.sequenceStep,
              instanceById
            );
            const colorScheme = getPlayColorScheme(row.playId || playName);
            const PlayIcon = getIconForPlay(playName);
            return (
              <div className={Styles.uniboxPlayTag} title={playName}>
                <div className={Styles.uniboxPlayTagIcon} style={{ backgroundColor: colorScheme.primary }}>
                  <PlayIcon size={12} strokeWidth={2.5} color="white" />
                </div>
                <span className={Styles.uniboxPlayTagText}>{playName}</span>
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  if (!companyId || !playId) return null;

  const showSearchResults = isSearchActive && searchQuery.trim().length > 0;
  const showSearchLoading = showSearchResults && searchInitialLoading && searchPages.length === 0;
  const showSearchError = showSearchResults && searchError;
  const showSearchEmpty =
    showSearchResults &&
    !searchInitialLoading &&
    !searchError &&
    (searchResponse?.metadata?.total === 0 || searchItems.length === 0);

  return (
    <>
      <div className={Styles.uniboxHeader}>
        <div className={Styles.uniboxHeaderLeft} style={{ justifyContent: "space-between", width: "100%" }}>
          <div className={Styles.uniboxTabsContainer}>
            <div className={Styles.uniboxTabs}>
              <button
                type="button"
                className={`${Styles.uniboxTab} ${activeTab === "inbox" ? Styles.uniboxTabActive : ""} ${isTabsDisabled ? Styles.uniboxTabDisabled : ""}`}
                onClick={() => handleTabChange("inbox")}
                disabled={isTabsDisabled}
              >
                <img src={InboxIcon} alt="Inbox" className={Styles.uniboxTabIcon} />
                <span className={Styles.uniboxTabText}>Inbox</span>
              </button>
              <button
                type="button"
                className={`${Styles.uniboxTab} ${activeTab === "outbox" ? Styles.uniboxTabActive : ""} ${isTabsDisabled ? Styles.uniboxTabDisabled : ""}`}
                onClick={() => handleTabChange("outbox")}
                disabled={isTabsDisabled}
              >
                <img src={OutboxIcon} alt="Outbox" className={Styles.uniboxTabIcon} />
                <span className={Styles.uniboxTabText}>Outbox</span>
              </button>
            </div>
            {isTabsDisabled && (
              <p className={Styles.uniboxSearchMessage}>Search results include both inbox and outbox</p>
            )}
          </div>
          <UniboxSearchBar
            value={searchQuery}
            onChange={handleSearchQueryChange}
            onSearch={handleSearch}
            placeholder="Search names, emails, or phones..."
          />
        </div>
        <div className={Styles.uniboxHeaderRight} />
      </div>

      <div className={Styles.uniboxTableWrapper}>
        {showSearchLoading ? (
          <UniboxTableShimmer rows={10} />
        ) : showSearchError ? (
          <div className={Styles.uniboxEmpty}>
            <h3 className={Styles.uniboxEmptyTitle}>Unable to search</h3>
            <p className={Styles.uniboxEmptyText}>Please try again in a moment.</p>
          </div>
        ) : showSearchEmpty ? (
          <div className={Styles.uniboxEmpty}>
            <h3 className={Styles.uniboxEmptyTitle}>No results found</h3>
            <p className={Styles.uniboxEmptyText}>
              We couldn&apos;t find any prospects matching &quot;{searchQuery}&quot;.
            </p>
          </div>
        ) : showInboxLoading || showOutboxLoading ? (
          <UniboxTableShimmer rows={10} />
        ) : activeTab === "inbox" && inboxError ? (
          <div className={Styles.uniboxEmpty}>
            <h3 className={Styles.uniboxEmptyTitle}>Unable to load inbox</h3>
            <p className={Styles.uniboxEmptyText}>Please try again in a moment.</p>
          </div>
        ) : activeTab === "outbox" && outboxError ? (
          <div className={Styles.uniboxEmpty}>
            <h3 className={Styles.uniboxEmptyTitle}>Unable to load outbox</h3>
            <p className={Styles.uniboxEmptyText}>Please try again in a moment.</p>
          </div>
        ) : (
          <div className={Styles.uniboxTable}>
            <div className={Styles.uniboxTableInner}>
              <div className={Styles.uniboxHeaderRow}>
                <div className={Styles.uniboxCellRecipient}>
                  {isSearchActive || activeTab === "outbox" ? "Recipient" : "Sender"}
                </div>
                <div className={Styles.uniboxCellCompany}>Company</div>
                <div className={Styles.uniboxCellChannel} />
                <div className={Styles.uniboxCellContent}>Content</div>
                <div className={Styles.uniboxCellLabel}>
                  {activeTab === "inbox" && !isSearchActive ? "Label" : "Steps & Status"}
                </div>
                <div className={Styles.uniboxCellSource}>{isSearchActive ? "Play" : "Lead From"}</div>
              </div>
              <div className={Styles.uniboxTableBody}>
                {currentItems.map((row, rowIndex) =>
                  renderRow(row, rowIndex, !isSearchActive && activeTab === "inbox")
                )}
                {currentItems.length === 0 &&
                  !(showSearchResults
                    ? searchInitialLoading
                    : activeTab === "inbox"
                      ? inboxInitialLoading
                      : outboxInitialLoading) && <EmptyState />}
                {hasMore &&
                  isFetching &&
                  Array.from({ length: 3 }).map((_, index) => (
                    <div key={`loading-${index}`} className={Styles.uniboxRow}>
                      <div className={Styles.uniboxCellRecipient}>
                        <div className={Styles.uniboxProfileInfoContainer}>
                          <div className={Styles.uniboxAvatarContainer}>
                            <div
                              className={Styles.uniboxShimmer}
                              style={{ width: 32, height: 32, borderRadius: "50%" }}
                            />
                          </div>
                          <div className={Styles.uniboxTextContainer}>
                            <div className={Styles.uniboxShimmer} style={{ width: 120, height: 16, marginBottom: 4 }} />
                            <div className={Styles.uniboxShimmer} style={{ width: 80, height: 12 }} />
                          </div>
                        </div>
                      </div>
                      <div className={Styles.uniboxCellCompany}>
                        <div className={Styles.uniboxShimmer} style={{ width: 100, height: 16 }} />
                      </div>
                      <div className={Styles.uniboxCellChannel} />
                      <div className={Styles.uniboxCellContent}>
                        <div className={Styles.uniboxShimmer} style={{ width: 200, height: 16 }} />
                      </div>
                      <div className={Styles.uniboxCellLabel}>
                        <div className={Styles.uniboxShimmer} style={{ width: 80, height: 16 }} />
                      </div>
                      <div className={Styles.uniboxCellSource}>
                        <div className={Styles.uniboxShimmer} style={{ width: 100, height: 24, borderRadius: 4 }} />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {activeItem && (
        <OutboxDetailDrawer
          contact={convertUniboxItemToOutboxContact(activeItem)}
          open={!!activeItem}
          onClose={() => setActiveItem(null)}
          onPageUp={() => {
            const idx = currentItems.findIndex((i) => i.id === activeItem.id);
            const next = idx >= 0 && idx < currentItems.length - 1 ? currentItems[idx + 1] : null;
            if (next) setActiveItem(next);
          }}
          onPageDown={() => {
            const idx = currentItems.findIndex((i) => i.id === activeItem.id);
            const prev = idx > 0 ? currentItems[idx - 1] : null;
            if (prev) setActiveItem(prev);
          }}
          canGoUp={(() => {
            const idx = currentItems.findIndex((i) => i.id === activeItem.id);
            return idx >= 0 && idx < currentItems.length - 1;
          })()}
          canGoDown={(() => {
            const idx = currentItems.findIndex((i) => i.id === activeItem.id);
            return idx > 0;
          })()}
          leadShortCode={activeItem.leadShortCode}
          threadId={activeItem.id}
        />
      )}
    </>
  );
};

export default UniboxInboxOutboxTable;
