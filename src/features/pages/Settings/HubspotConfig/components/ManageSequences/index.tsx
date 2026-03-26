import React, { useState } from "react";
import Button from "@app/components/Button";
import Styles from "./index.module.scss";
import { Play, UserPlus } from "lucide-react";
import AddContactsModal from "./AddContactsModal";
import { useFetchHubSpotStatusQuery, useFetchHubSpotSequencesQuery } from "@services/api/backend/crm";
import LoadingIcons from "react-loading-icons";
import { showToast } from "@components/CustomToast";
import { format } from "date-fns";

const ManageSequences: React.FC = () => {
  const [selectedSequence, setSelectedSequence] = useState<{ id: string; name: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch HubSpot integration status
  const { data: hubSpotIntegration } = useFetchHubSpotStatusQuery();

  // Fetch sequences from API
  const {
    data: sequences,
    isLoading: isLoadingSequences,
    error: sequencesError,
  } = useFetchHubSpotSequencesQuery(undefined, {
    skip: !hubSpotIntegration,
  });

  // Show error toast if sequences fetch fails
  React.useEffect(() => {
    if (sequencesError && hubSpotIntegration) {
      showToast.error("Failed to load sequences. Please try again.");
    }
  }, [sequencesError, hubSpotIntegration]);

  const handleAddContacts = (sequence: { id: string; name: string }) => {
    setSelectedSequence(sequence);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedSequence(null);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  return (
    <div className={Styles.manageSequences}>
      <div className={Styles.sectionTitle}>
        <Play size={18} />
        <h3>Sequences Management</h3>
      </div>

      <p className={Styles.sectionDescription}>
        View and manage HubSpot sequences. Add contacts to sequences to enroll them in automated email campaigns.
      </p>

      <div className={Styles.sequencesList}>
        {isLoadingSequences && hubSpotIntegration ? (
          <div className={Styles.loadingContainer}>
            <LoadingIcons.TailSpin stroke="#2859df" strokeWidth={3} width={32} height={32} />
          </div>
        ) : sequences && sequences.length === 0 && hubSpotIntegration ? (
          <div className={Styles.emptyState}>No sequences found. Create sequences in HubSpot to get started.</div>
        ) : !hubSpotIntegration ? (
          <div className={Styles.emptyState}>Please connect your HubSpot integration to manage sequences.</div>
        ) : (
          sequences?.map((sequence) => (
            <div key={sequence.id} className={Styles.sequenceCard}>
              <div className={Styles.sequenceHeader}>
                <div className={Styles.sequenceInfo}>
                  <h4 className={Styles.sequenceName}>{sequence.name}</h4>
                  <div className={Styles.sequenceMeta}>
                    <span className={Styles.sequenceId}>ID: {sequence.id}</span>
                    <span className={Styles.sequenceDate}>Created: {formatDate(sequence.created_at)}</span>
                    {sequence.updated_at !== sequence.created_at && (
                      <span className={Styles.sequenceDate}>Updated: {formatDate(sequence.updated_at)}</span>
                    )}
                  </div>
                </div>
                <Button
                  variant="whiteOutline"
                  className={Styles.addContactsButton}
                  onClick={() => handleAddContacts({ id: sequence.id, name: sequence.name })}
                >
                  <UserPlus size={16} />
                  Add Contacts
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedSequence && (
        <AddContactsModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          sequenceId={selectedSequence.id}
          sequenceName={selectedSequence.name}
        />
      )}
    </div>
  );
};

export default ManageSequences;
