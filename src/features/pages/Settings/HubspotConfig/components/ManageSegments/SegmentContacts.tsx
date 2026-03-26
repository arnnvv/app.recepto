import React, { useState, useEffect } from "react";
import Button from "@app/components/Button";
import Styles from "./index.module.scss";
import { User, Mail, Building, Briefcase, Loader2 } from "lucide-react";
import { useFetchHubSpotContactsQuery, HubSpotContact } from "@services/api/backend/crm";
import { format } from "date-fns";

interface SegmentContactsProps {
  segmentId: number;
  isVisible: boolean;
}

const CONTACTS_PER_PAGE = 50;

const SegmentContacts: React.FC<SegmentContactsProps> = ({ segmentId, isVisible }) => {
  const [offset, setOffset] = useState(0);
  const [allContacts, setAllContacts] = useState<HubSpotContact[]>([]);

  const {
    data: contactsData,
    isLoading: isLoadingContacts,
    error: contactsError,
    refetch: refetchContacts,
  } = useFetchHubSpotContactsQuery(
    {
      limit: CONTACTS_PER_PAGE,
      offset,
      segment_id: segmentId,
    },
    {
      skip: !isVisible,
      refetchOnMountOrArgChange: true,
    }
  );

  // Reset when segment changes or becomes visible
  useEffect(() => {
    if (isVisible) {
      setOffset(0);
      setAllContacts([]);
      refetchContacts();
    }
  }, [isVisible, segmentId, refetchContacts]);

  // Accumulate contacts when loading more pages
  useEffect(() => {
    if (contactsData?.contacts) {
      if (offset === 0) {
        setAllContacts(contactsData.contacts);
      } else {
        setAllContacts((prev) => [...prev, ...contactsData.contacts]);
      }
    }
  }, [contactsData?.contacts, offset]);

  const handleLoadMore = () => {
    if (contactsData?.has_more && !isLoadingContacts) {
      setOffset((prev) => prev + CONTACTS_PER_PAGE);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  if (!isVisible) return null;

  if (isLoadingContacts && allContacts.length === 0) {
    return (
      <div className={Styles.contactsLoading}>
        <ContentShimmer variant="list" rows={4} ariaLabel="Loading contacts" />
      </div>
    );
  }

  if (contactsError) {
    return <div className={Styles.contactsError}>Failed to load contacts. Please try again.</div>;
  }

  if (allContacts.length === 0) {
    return <div className={Styles.contactsEmpty}>No contacts found in this segment.</div>;
  }

  return (
    <div className={Styles.contactsSection}>
      <h5 className={Styles.contactsSectionTitle}>Contacts in Segment</h5>
      <div className={Styles.contactsList}>
        {allContacts.map((contact) => (
          <div key={contact.id} className={Styles.contactItem}>
            <div className={Styles.contactIcon}>
              <User size={16} />
            </div>
            <div className={Styles.contactInfo}>
              <div className={Styles.contactName}>{contact.full_name}</div>
              <div className={Styles.contactDetails}>
                <span className={Styles.contactDetailItem}>
                  <Mail size={12} />
                  {contact.email}
                </span>
                {contact.company && (
                  <span className={Styles.contactDetailItem}>
                    <Building size={12} />
                    {contact.company}
                  </span>
                )}
                {contact.position && (
                  <span className={Styles.contactDetailItem}>
                    <Briefcase size={12} />
                    {contact.position}
                  </span>
                )}
              </div>
              {contact.created_at && (
                <div className={Styles.contactMeta}>
                  <span>Created: {formatDate(contact.created_at)}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {contactsData?.has_more && (
          <div className={Styles.loadMoreContainer}>
            <Button
              variant="whiteOutline"
              onClick={handleLoadMore}
              disabled={isLoadingContacts}
              className={Styles.loadMoreButton}
            >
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
      </div>
    </div>
  );
};

export default SegmentContacts;
