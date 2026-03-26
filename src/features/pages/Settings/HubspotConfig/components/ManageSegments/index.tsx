import React, { useState, useEffect } from "react";
import Button from "@app/components/Button";
import Styles from "./index.module.scss";
import { Plus, ChevronDown, ChevronUp, ListFilter } from "lucide-react";
import CreateEditSegment from "../CreateEditSegment";
import { useFetchHubSpotStatusQuery, useFetchHubSpotSegmentsQuery } from "@services/api/backend/crm";
import { transformApiSegmentToUI } from "../segmentTransformations";
import LoadingIcons from "react-loading-icons";
import { showToast } from "@components/CustomToast";
import { Segment } from "../types";
import SegmentContacts from "./SegmentContacts";

const ManageSegments: React.FC = () => {
  const [expandedSegments, setExpandedSegments] = useState<Set<number>>(new Set());

  // Fetch HubSpot integration status
  const { data: hubSpotIntegration } = useFetchHubSpotStatusQuery();

  // Fetch segments from API
  const {
    data: apiSegments,
    isLoading: isLoadingSegments,
    error: segmentsError,
    refetch: refetchSegments,
  } = useFetchHubSpotSegmentsQuery(undefined, {
    skip: !hubSpotIntegration,
  });

  // Transform API segments to UI format
  const [segments, setSegments] = useState<Segment[]>([]);

  useEffect(() => {
    if (apiSegments) {
      const transformedSegments = apiSegments.map(transformApiSegmentToUI);
      setSegments(transformedSegments);
    } else if (!hubSpotIntegration) {
      setSegments([]);
    }
  }, [apiSegments, hubSpotIntegration]);

  // Show error toast if segments fetch fails
  useEffect(() => {
    if (segmentsError && hubSpotIntegration) {
      showToast.error("Failed to load segments. Please try again.");
    }
  }, [segmentsError, hubSpotIntegration]);

  const toggleSegmentExpansion = (segmentId: number) => {
    const newExpanded = new Set(expandedSegments);
    if (newExpanded.has(segmentId)) {
      newExpanded.delete(segmentId);
    } else {
      newExpanded.add(segmentId);
    }
    setExpandedSegments(newExpanded);
  };

  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const handleCreateNew = () => {
    setIsEditorOpen(true);
  };

  return (
    <div className={Styles.manageSegments}>
      <div className={Styles.sectionTitle}>
        <ListFilter size={18} />
        <h3>Segments Management</h3>
      </div>

      <p className={Styles.sectionDescription}>
        Create and manage contact segments that should be synchronized with HubSpot when push conditions are met.
      </p>

      <div className={Styles.segmentsList}>
        {isLoadingSegments && hubSpotIntegration ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px" }}>
            <LoadingIcons.TailSpin stroke="#2859df" strokeWidth={3} width={32} height={32} />
          </div>
        ) : segments.length === 0 && hubSpotIntegration ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
            No segments found. Create your first segment to get started.
          </div>
        ) : !hubSpotIntegration ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
            Please connect your HubSpot integration to manage segments.
          </div>
        ) : (
          segments.map((segment) => {
            const isExpanded = expandedSegments.has(segment.id);

            return (
              <div key={segment.id} className={`${Styles.segmentCard} ${isExpanded ? Styles.expanded : ""}`}>
                <div className={Styles.segmentHeaderRow}>
                  <div className={Styles.segmentMain}>
                    {/* <div className={Styles.dragHandle}>:::</div> */}
                    <div className={Styles.segmentInfo}>
                      <div className={Styles.nameRow}>
                        <h4>{segment.name}</h4>
                        {segment.hs_list_size && (
                          <span className={Styles.conditionCount}>{segment.hs_list_size} contacts in the segment</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={Styles.segmentControls}>
                    <button className={Styles.iconButton} onClick={() => toggleSegmentExpansion(segment.id)}>
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className={Styles.segmentBody}>
                    <SegmentContacts segmentId={segment.id} isVisible={isExpanded} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className={Styles.addButtonRow} onClick={() => hubSpotIntegration && handleCreateNew()}>
        <Button variant="whiteOutline" className={Styles.addSegmentBtn} disabled={!hubSpotIntegration}>
          <Plus size={16} />
          Create New Segment
        </Button>
      </div>

      <CreateEditSegment
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        onSave={async () => {
          if (hubSpotIntegration) {
            await refetchSegments();
          }
          setIsEditorOpen(false);
        }}
        hasIntegration={!!hubSpotIntegration}
      />
    </div>
  );
};

export default ManageSegments;
