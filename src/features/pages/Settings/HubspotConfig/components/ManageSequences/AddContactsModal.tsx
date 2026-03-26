import React, { useState, useEffect } from "react";
import Styles from "./AddContactsModal.module.scss";
import { X, Search, Check, Loader2 } from "lucide-react";
import Button from "@app/components/Button";
import ContentShimmer from "@app/components/ContentShimmer";
import {
  useFetchHubSpotContactsQuery,
  useEnrollContactsToSequenceMutation,
  useFetchHubSpotSegmentsQuery,
  HubSpotContact,
} from "@services/api/backend/crm";
import { showToast } from "@components/CustomToast";
import { getErrorMessage } from "@utils/error";
import { format } from "date-fns";

interface AddContactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  sequenceId: string;
  sequenceName: string;
}

const CONTACTS_PER_PAGE = 50;

const AddContactsModal: React.FC<AddContactsModalProps> = ({ isOpen, onClose, sequenceId, sequenceName }) => {
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSegmentId, setSelectedSegmentId] = useState<number | undefined>(undefined);
  const [offset, setOffset] = useState(0);
  const [senderEmail, setSenderEmail] = useState("");
  const [allContacts, setAllContacts] = useState<HubSpotContact[]>([]);

  // Fetch segments for filter dropdown
  const { data: segments } = useFetchHubSpotSegmentsQuery();

  // Fetch contacts with pagination and optional segment filter
  const {
    data: contactsData,
    isLoading: isLoadingContacts,
    error: contactsError,
    refetch: refetchContacts,
  } = useFetchHubSpotContactsQuery(
    {
      limit: CONTACTS_PER_PAGE,
      offset,
      segment_id: selectedSegmentId,
    },
    {
      skip: !isOpen,
      refetchOnMountOrArgChange: true,
    }
  );

  const [enrollContacts, { isLoading: isEnrolling }] = useEnrollContactsToSequenceMutation();

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      // Reset all state when modal opens
      setSelectedContactIds(new Set());
      setSearchQuery("");
      setOffset(0);
      setSelectedSegmentId(undefined);
      setAllContacts([]);
      setSenderEmail("");
    } else {
      // Clear state when modal closes
      setAllContacts([]);
      setSelectedContactIds(new Set());
      setSearchQuery("");
      setOffset(0);
      setSelectedSegmentId(undefined);
      setSenderEmail("");
    }
  }, [isOpen]);

  // Refetch contacts when modal opens (force fresh data)
  useEffect(() => {
    if (isOpen) {
      // Reset offset and contacts first
      setOffset(0);
      setAllContacts([]);
      // Refetch with a small delay to ensure state is reset
      const timer = setTimeout(() => {
        refetchContacts();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, sequenceId, refetchContacts]);

  // Reset and refetch when segment filter changes
  useEffect(() => {
    if (isOpen && selectedSegmentId !== undefined) {
      setAllContacts([]);
      setOffset(0);
      setSelectedContactIds(new Set());
      refetchContacts();
    }
  }, [selectedSegmentId, isOpen, refetchContacts]);

  // Accumulate contacts when loading more pages
  useEffect(() => {
    if (contactsData?.contacts) {
      if (offset === 0) {
        // Reset contacts when starting fresh (new filter or initial load)
        setAllContacts(contactsData.contacts);
      } else {
        // Append new contacts when loading more
        setAllContacts((prev) => [...prev, ...contactsData.contacts]);
      }
    }
  }, [contactsData?.contacts, offset]);

  // Filter contacts by search query
  const filteredContacts =
    !allContacts.length || !searchQuery.trim()
      ? allContacts
      : allContacts.filter((contact) => {
          const query = searchQuery.toLowerCase();
          return (
            contact.full_name.toLowerCase().includes(query) ||
            contact.email.toLowerCase().includes(query) ||
            (contact.company?.toLowerCase().includes(query) ?? false) ||
            (contact.position?.toLowerCase().includes(query) ?? false)
          );
        });

  const toggleContactSelection = (externalId: string) => {
    setSelectedContactIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(externalId)) {
        newSet.delete(externalId);
      } else {
        newSet.add(externalId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedContactIds.size === filteredContacts.length) {
      setSelectedContactIds(new Set());
    } else {
      setSelectedContactIds(new Set(filteredContacts.map((c) => c.external_id)));
    }
  };

  const handleLoadMore = () => {
    if (contactsData?.has_more && !isLoadingContacts) {
      setOffset((prev) => prev + CONTACTS_PER_PAGE);
    }
  };

  const handleEnroll = async () => {
    if (selectedContactIds.size === 0) {
      showToast.error("Please select at least one contact to enroll.");
      return;
    }

    if (!senderEmail.trim()) {
      showToast.error("Please enter a sender email address.");
      return;
    }

    try {
      await enrollContacts({
        sequence_id: sequenceId,
        sender_email: senderEmail.trim(),
        contact_ids: Array.from(selectedContactIds),
      }).unwrap();

      showToast.success(`Successfully enrolled ${selectedContactIds.size} contact(s) to "${sequenceName}"`);
      onClose();
    } catch (error: unknown) {
      showToast.error(getErrorMessage(error) ?? "Failed to enroll contacts. Please try again.");
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  if (!isOpen) return null;

  const allSelected = filteredContacts.length > 0 && selectedContactIds.size === filteredContacts.length;

  return (
    <div className={Styles.modalOverlay} onClick={onClose}>
      <div className={Styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={Styles.modalHeader}>
          <div className={Styles.headerInfo}>
            <h3>Add Contacts to Sequence</h3>
            <p className={Styles.sequenceName}>{sequenceName}</p>
          </div>
          <button className={Styles.closeButton} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className={Styles.modalBody}>
          {/* Sender Email Input */}
          <div className={Styles.senderEmailSection}>
            <label className={Styles.label}>Sender Email *</label>
            <input
              type="email"
              className={Styles.senderEmailInput}
              placeholder="connected_inbox@example.com"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
            />
            <p className={Styles.helperText}>Email address from your connected inbox</p>
          </div>

          {/* Filters */}
          <div className={Styles.filtersSection}>
            <div className={Styles.searchWrapper}>
              <Search size={14} className={Styles.searchIcon} />
              <input
                type="text"
                className={Styles.searchInput}
                placeholder="Search contacts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {segments && segments.length > 0 && (
              <div className={Styles.segmentFilter}>
                <label className={Styles.label}>Filter by Segment</label>
                <select
                  className={Styles.segmentSelect}
                  value={selectedSegmentId || ""}
                  onChange={(e) => setSelectedSegmentId(e.target.value ? Number(e.target.value) : undefined)}
                >
                  <option value="">All Contacts</option>
                  {segments.map((segment) => (
                    <option key={segment.listId} value={parseInt(segment.listId, 10)}>
                      {segment.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Selection Controls */}
          <div className={Styles.selectionControls}>
            <button
              className={Styles.selectAllButton}
              onClick={toggleSelectAll}
              disabled={filteredContacts.length === 0}
            >
              {allSelected ? "Deselect All" : "Select All"}
            </button>
            {selectedContactIds.size > 0 && (
              <span className={Styles.selectedCount}>{selectedContactIds.size} selected</span>
            )}
          </div>

          {/* Contacts List */}
          <div className={Styles.contactsList}>
            {isLoadingContacts && offset === 0 ? (
              <div className={Styles.loadingContainer}>
                <ContentShimmer variant="list" rows={5} ariaLabel="Loading contacts" />
              </div>
            ) : contactsError ? (
              <div className={Styles.errorContainer}>
                <span>Failed to load contacts. Please try again.</span>
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className={Styles.emptyState}>
                {searchQuery ? "No contacts match your search." : "No contacts found."}
              </div>
            ) : (
              <>
                {filteredContacts.map((contact) => {
                  const isSelected = selectedContactIds.has(contact.external_id);
                  return (
                    <div
                      key={contact.id}
                      className={`${Styles.contactItem} ${isSelected ? Styles.selected : ""}`}
                      onClick={() => toggleContactSelection(contact.external_id)}
                    >
                      <div className={Styles.checkbox}>{isSelected && <Check size={14} />}</div>
                      <div className={Styles.contactInfo}>
                        <div className={Styles.contactName}>{contact.full_name}</div>
                        <div className={Styles.contactDetails}>
                          <span>{contact.email}</span>
                          {contact.company && <span> • {contact.company}</span>}
                          {contact.position && <span> • {contact.position}</span>}
                        </div>
                        {contact.created_at && (
                          <div className={Styles.contactMeta}>
                            <span>Created: {formatDate(contact.created_at!)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {contactsData?.has_more && (
                  <div className={Styles.loadMoreContainer}>
                    <Button variant="whiteOutline" onClick={handleLoadMore} disabled={isLoadingContacts}>
                      {isLoadingContacts && offset > 0 ? (
                        <>
                          <Loader2 size={14} className={Styles.spinner} />
                          Loading...
                        </>
                      ) : (
                        "Load More"
                      )}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className={Styles.modalFooter}>
          <Button variant="whiteOutline" onClick={onClose} disabled={isEnrolling}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleEnroll}
            disabled={selectedContactIds.size === 0 || !senderEmail.trim() || isEnrolling}
          >
            {isEnrolling ? (
              <>
                <Loader2 size={16} className={Styles.spinner} />
                Enrolling...
              </>
            ) : (
              `Enroll ${selectedContactIds.size > 0 ? `${selectedContactIds.size} ` : ""}Contact${selectedContactIds.size !== 1 ? "s" : ""}`
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AddContactsModal;
