import { useState, useMemo, useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronUp,
  Edit2,
  MoreVertical,
  Plus,
  Trash2,
  Users,
  Settings,
  Copy,
  Link2,
  Filter,
  Zap,
} from "lucide-react";
import { useFetchPersonasQuery, useDeletePersonaMutation, Persona, useCreatePersonaMutation } from "@services/api";
import { useFetchPersonaFiltersQuery } from "@services/api/backend/persona-filters";
import { useGetCompanyPlaysQuery } from "@services/api";
import ContentShimmer from "@app/components/ContentShimmer";
import styles from "./index.module.scss";
import PersonaEditModal from "../PersonaEditModal";
import ProfileCreationChooser from "../ProfileCreationChooser";
import BusinessAvatar from "@app/components/BusinessAvatar";
import { showToast } from "@app/components/CustomToast";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import PlayConfigSidebar from "@components/PlayConfigSidebar";
import CustomerProfileIcon from "@assets/icons/config/customer-profile.png";
import ModalWrapper from "@components/Modal";
import CampaignCreationDialog from "@features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog";
import TrackListPersonaModal from "../TrackListPersonaModal";
import { getFilterIcon } from "../PersonaEditModal/components/getFilterIcon";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getErrorMessage } from "@utils/error";

type PersonaRowProps = {
  persona: Persona;
  onEdit: (persona: Persona) => void;
  onDelete: (id: string) => void;
  filterLookup: Record<string, any>;
  playsCount: number;
  onDuplicate: (persona: Persona) => void;
  plays?: any[];
  onPlayClick?: (play: any, instanceId: string | null) => void;
};

const PersonaRow = ({
  persona,
  onEdit,
  onDelete,
  onDuplicate,
  filterLookup,
  playsCount,
  plays,
  onPlayClick,
}: PersonaRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setShowActions(false);
      }
    };

    if (showActions) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showActions]);

  // Parse avatar config from seed
  let avatarConfig;
  try {
    avatarConfig = JSON.parse(persona.avatar_seed || "{}");
  } catch {
    avatarConfig = {
      avatarStyle: "Circle",
      topType: "ShortHairShortFlat",
      accessoriesType: "Blank",
      hairColor: "BrownDark",
      facialHairType: "Blank",
      clotheType: "Hoodie",
      clotheColor: "Blue01",
      eyeType: "Happy",
      eyebrowType: "Default",
      mouthType: "Smile",
      skinColor: "Light",
    };
  }

  // Get filter count
  const filterCount = persona.filters?.length || 0;

  // Check if this is a watchlist-type persona
  // NOTE: For now we check if any filter has key "person.contacts.url" or "organization.contacts.url"
  // TODO: When backend exposes a `mode` field, use that instead of key-based detection
  const isWatchlistPersona = useMemo(() => {
    if (!persona.filters || !filterLookup) return false;
    return persona.filters.some((filter) => {
      const filterDef = filterLookup[filter.id];
      return filterDef?.key === "person.contacts.url" || filterDef?.key === "organization.contacts.url";
    });
  }, [persona.filters, filterLookup]);

  // Determine status
  const status = filterCount === 0 ? "draft" : persona.status || "active";

  const getStatusConfig = () => {
    switch (status) {
      case "active":
        return { label: "Active", className: "statusActive", icon: "🟢" };
      case "draft":
        return { label: "Setup Required", className: "statusDraft", icon: "⚠️" };
      case "paused":
        return { label: "Paused", className: "statusPaused", icon: "⏸️" };
      default:
        return { label: "Draft", className: "statusDraft", icon: "⚠️" };
    }
  };

  const statusConfig = getStatusConfig();

  const formatWatchlistUrl = (url: string) => {
    try {
      if (url.includes("linkedin.com/in/")) {
        const match = url.match(/linkedin\.com\/in\/([^/]+)/);
        if (match && match[1]) return match[1];
      }
      if (url.includes("linkedin.com/company/")) {
        const match = url.match(/linkedin\.com\/company\/([^/]+)/);
        if (match && match[1]) return match[1];
      }
      const urlObj = new URL(url.startsWith("http") ? url : `https://${url}`);
      const host = urlObj.hostname.replace("www.", "");
      return host + (urlObj.pathname !== "/" ? "/..." : "");
    } catch {
      return url.length > 25 ? url.substring(0, 25) + "..." : url;
    }
  };

  const formatFilterValue = (filter: any) => {
    const { widget_type, parameters } = filter;

    if (!parameters || parameters.length === 0) return { type: "single", value: "No value set" };

    // Helper to format individual values
    const formatValue = (value: any): string => {
      if (value === null || value === undefined) return "";
      if (typeof value === "boolean") return value ? "Yes" : "No";
      if (Array.isArray(value)) return value.join(", ");
      return String(value);
    };

    // Format based on widget type
    switch (widget_type) {
      case "range":
      case "date_range": {
        // For ranges, combine min/max or start/end parameters
        const paramObj: Record<string, any> = {};
        parameters.forEach((p: any) => {
          paramObj[p.key] = p.value;
        });

        const minKey = Object.keys(paramObj).find(
          (k) => k.includes("min") || k.includes("lower") || k.includes("start") || k.includes("from")
        );
        const maxKey = Object.keys(paramObj).find(
          (k) => k.includes("max") || k.includes("upper") || k.includes("end") || k.includes("to")
        );

        if (minKey && maxKey) {
          const minVal = paramObj[minKey];
          const maxVal = paramObj[maxKey];

          // Format dates nicely if it's a date range
          if (widget_type === "date_range" || minKey.includes("date") || maxKey.includes("date")) {
            const formatDate = (dateStr: string) => {
              if (!dateStr) return "";
              const date = new Date(dateStr);
              return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
            };
            return { type: "single", value: `${formatDate(minVal)} → ${formatDate(maxVal)}` };
          }
          return { type: "single", value: `${minVal} – ${maxVal ? maxVal : "None"}` };
        }
        break;
      }

      case "multi_select":
      case "checklist": {
        // For multi-select and checklist widgets, look for the options parameter
        const optionsParam = parameters.find((p: any) => p.key === "options");
        const value = optionsParam?.value;

        if (!value || value === null) return { type: "single", value: "None selected" };

        // Handle both array and string values
        if (Array.isArray(value)) {
          if (value.length === 0) return { type: "single", value: "None selected" };
          return { type: "multiple", values: value };
        }

        // Single value as string
        return { type: "single", value: String(value) };
      }

      case "tags":
      case "tag_input": {
        // For tags widgets, look for the tags parameter
        const tagsParam = parameters.find((p: any) => p.key === "tags");
        const values = tagsParam?.value;

        if (!values || values === null) return { type: "single", value: "None selected" };

        if (Array.isArray(values)) {
          if (values.length === 0) return { type: "single", value: "None selected" };
          return { type: "multiple", values: values };
        }

        return { type: "single", value: String(values) };
      }

      case "single_select":
      case "select": {
        const optionsParam = parameters.find((p: any) => p.key === "options");
        const value = optionsParam?.value;
        return { type: "single", value: value ? String(value) : "None selected" };
      }

      case "checkbox":
      case "check":
      case "boolean": {
        const optionsParam = parameters.find((p: any) => p.key === "options");
        const value = optionsParam?.value;
        return { type: "single", value: value ? "Yes" : "No" };
      }

      case "date": {
        const optionsParam = parameters.find((p: any) => p.key === "options");
        const dateStr = optionsParam?.value;
        if (dateStr) {
          const date = new Date(dateStr);
          return {
            type: "single",
            value: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          };
        }
        return { type: "single", value: "No date set" };
      }

      case "text":
      case "textarea":
      case "input": {
        const optionsParam = parameters.find((p: any) => p.key === "options");
        const value = optionsParam?.value;
        return { type: "single", value: value ? String(value) : "No value" };
      }

      case "number":
      case "integer": {
        const optionsParam = parameters.find((p: any) => p.key === "options");
        const value = optionsParam?.value;
        return { type: "single", value: value !== null && value !== undefined ? String(value) : "No value" };
      }

      default: {
        // For unknown types, try to intelligently display the value
        // Look for any parameter with a non-null value
        const paramWithValue = parameters.find((p: any) => p.value !== null && p.value !== undefined);

        if (paramWithValue) {
          const value = paramWithValue.value;
          if (value === "") {
            return { type: "single", value: "No value" };
          }
          return { type: "single", value: formatValue(value) };
        }

        // If no parameters have values, show "No value"
        return { type: "single", value: "No value" };
      }
    }

    // Fallback if switch didn't return
    const paramWithValue = parameters.find((p: any) => p.value !== null && p.value !== undefined);
    if (paramWithValue) {
      return { type: "single", value: formatValue(paramWithValue.value) };
    }

    return { type: "single", value: "No value" };
  };

  const handleDelete = (personaId?: string) => {
    if (!personaId) return;
    onDelete(personaId);
  };

  return (
    <div className={styles.personaRow}>
      <div className={styles.personaRowHeader} onClick={() => setIsExpanded(!isExpanded)} style={{ cursor: "pointer" }}>
        <div className={styles.personaRowHeaderLeft}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className={styles.expandArrowButton}
            title={isExpanded ? "Collapse" : "Expand"}
          >
            {isExpanded ? (
              <ChevronUp size={16} className={styles.expandArrowIcon} />
            ) : (
              <ChevronDown size={16} className={styles.expandArrowIcon} />
            )}
          </button>
          <div className={styles.personaAvatarWrapper}>
            <BusinessAvatar {...avatarConfig} size={40} showName={false} />
          </div>
          <div className={styles.personaInfo}>
            <div className={styles.personaNameRow}>
              <h4 className={styles.personaName}>{persona.name}</h4>
              {isWatchlistPersona && <span className={styles.watchlistTag}>Watchlist</span>}
            </div>
            {persona.description && <p className={styles.personaDescription}>{persona.description}</p>}
          </div>
        </div>

        <div className={styles.personaRowHeaderRight}>
          <div className={styles.personaFiltersCount}>
            <span>{filterCount}</span>
          </div>
          <div className={styles.personaPlaysCount}>
            <span>{playsCount}</span>
          </div>
          <div className={[styles.personaStatus, styles[statusConfig.className]].join(" ")}>
            <div className={styles.personaStatusDot} />
            <span className={styles.personaStatusText}>{statusConfig.label}</span>
          </div>

          <div className={styles.personaActions} onClick={(e) => e.stopPropagation()}>
            <div className={styles.actionMenu} ref={actionMenuRef}>
              <button className={styles.actionButton} onClick={() => setShowActions(!showActions)} title="More actions">
                <MoreVertical size={16} />
              </button>
              {showActions && (
                <div className={styles.actionMenuDropdown}>
                  <button onClick={() => onEdit(persona)}>
                    <Edit2 size={14} />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      onDuplicate(persona);
                      setShowActions(false);
                    }}
                  >
                    <Copy size={14} />
                    Duplicate
                  </button>
                  <button onClick={() => handleDelete(persona?.id)} className={styles.deleteAction}>
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className={styles.personaRowExpanded}>
          {filterCount === 0 ? (
            <div className={styles.personaRowExpandedEmpty}>
              <Users size={32} className={styles.emptyIcon} />
              <p className={styles.emptyTitle}>No Filters Set</p>
              <p className={styles.emptyDescription}>
                Add targeting filters to start generating leads for this persona.
              </p>
              <button className={styles.emptyButton} onClick={() => onEdit(persona)}>
                Set Up Filters
              </button>
            </div>
          ) : (
            <div className={styles.expandedContentGrid}>
              <div className={styles.expandedSection}>
                <h5 className={styles.sectionTitle}>
                  <Filter size={16} /> Filters <span className={styles.sectionBadge}>{filterCount}</span>
                </h5>
                <div className={styles.filtersList}>
                  {persona.filters.map((filter, index) => {
                    if (!filter) return null;

                    const FilterIcon = getFilterIcon(filter);
                    const filterDef = filterLookup[filter.id];
                    const watchlistLabel =
                      filterDef?.key === "person.contacts.url"
                        ? "People Watchlist"
                        : filterDef?.key === "organization.contacts.url"
                          ? "Company Watchlist"
                          : null;
                    const filterTitle = watchlistLabel ?? filter.title;

                    return (
                      <div key={index} className={styles.filterItemCard}>
                        <div className={styles.filterHeader}>
                          <div className={styles.filterIconSquare}>
                            <FilterIcon size={16} strokeWidth={2} />
                          </div>
                          <span className={styles.filterTitleText}>{filterTitle}</span>
                        </div>

                        <div className={styles.filterContent}>
                          {(() => {
                            const formattedValue = formatFilterValue({
                              widget_type: filter.widget_type,
                              parameters: filter.parameters,
                            });

                            const isUrlFilter =
                              filterDef?.key === "person.contacts.url" ||
                              filterDef?.key === "organization.contacts.url";

                            if (
                              isUrlFilter &&
                              formattedValue.type === "single" &&
                              formattedValue.value &&
                              typeof formattedValue.value === "string" &&
                              formattedValue.value.includes(",")
                            ) {
                              const urlValues = formattedValue.value
                                .split(",")
                                .map((url: string) => url.trim())
                                .filter((url: string) => url.length > 0);

                              const maxUrlPreview = 25;
                              const visibleUrls = urlValues.slice(0, maxUrlPreview);
                              const extraCount = urlValues.length - maxUrlPreview;

                              return (
                                <div className={styles.filterTagsWrapper}>
                                  {visibleUrls.map((value: string, idx: number) => (
                                    <span key={idx} className={styles.filterTagWatchlist} title={value}>
                                      <Link2 size={12} strokeWidth={2.5} />
                                      {formatWatchlistUrl(value)}
                                    </span>
                                  ))}
                                  {extraCount > 0 && <span className={styles.filterTag}>+{extraCount} more</span>}
                                </div>
                              );
                            }

                            if (formattedValue.type === "multiple" && formattedValue.values) {
                              return (
                                <div className={styles.filterTagsWrapper}>
                                  {formattedValue.values.map((value: string, index: number) => (
                                    <span key={index} className={styles.filterTag}>
                                      {value}
                                    </span>
                                  ))}
                                </div>
                              );
                            }

                            return <span className={styles.filterValueSingle}>{formattedValue.value}</span>;
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {plays && playsCount > 0 && (
                <div className={styles.expandedSection}>
                  <h5 className={styles.sectionTitle}>
                    <Zap size={16} /> Attached Plays <span className={styles.sectionBadge}>{playsCount}</span>
                  </h5>
                  <div className={styles.playsList}>
                    {plays
                      .filter((play) =>
                        play.instances?.some((instance: any) => instance.attached_persona_ids?.includes(persona.id))
                      )
                      .flatMap((play) => {
                        const attachedInstances =
                          play.instances?.filter((instance: any) =>
                            instance.attached_persona_ids?.includes(persona.id)
                          ) || [];

                        return attachedInstances.map((instance: any) => {
                          const playName = instance.title || play.title;
                          const colorScheme = getPlayColorScheme(instance.id);
                          const PlayIcon = getIconForPlay(playName);

                          return (
                            <div
                              key={instance.id}
                              className={styles.playCard}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onPlayClick) {
                                  onPlayClick(play, instance.id);
                                }
                              }}
                            >
                              <div className={styles.playCardLeft}>
                                <div className={styles.playCardIcon} style={{ backgroundColor: colorScheme.primary }}>
                                  <PlayIcon className={styles.playCardIconInner} size={16} strokeWidth={2.5} />
                                </div>
                                <div className={styles.playCardInfo}>
                                  <span className={styles.playCardTitle} title={instance.title}>
                                    {instance.title}
                                  </span>
                                  <div className={styles.playCardStatus}>
                                    <div className={instance.is_active ? styles.statusActive : styles.statusInactive}>
                                      <div className={styles.statusDot} />
                                    </div>
                                    <span className={instance.is_active ? styles.statusActive : styles.statusInactive}>
                                      {instance.is_active ? "Active" : "Inactive"}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className={styles.playCardAction} title="Configure instance">
                                <Settings size={14} />
                              </div>
                            </div>
                          );
                        });
                      })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const PersonaManagement = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const {
    data: personas,
    isLoading,
    error,
  } = useFetchPersonasQuery({ companyId: activeCompany?.id || "" }, { skip: !activeCompany?.id });
  const { data: filterDefinitions } = useFetchPersonaFiltersQuery();
  const { data: plays } = useGetCompanyPlaysQuery({ companyId: activeCompany?.id }, { skip: !activeCompany?.id });
  const [deletePersona] = useDeletePersonaMutation();
  const [createPersona, { isSuccess: isCreateSuccess, isError: isCreateError }] = useCreatePersonaMutation();
  const [editingPersona, setEditingPersona] = useState<Persona | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showPlayConfigSidebar, setShowPlayConfigSidebar] = useState(false);
  const [selectedPlayData, setSelectedPlayData] = useState<any>(null);
  const [selectedPlayInstanceId, setSelectedPlayInstanceId] = useState<string | null>(null);

  // State for outreach confirmation dialog
  const [showOutreachDialog, setShowOutreachDialog] = useState(false);
  const [outreachDialogData, setOutreachDialogData] = useState<{
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: any;
  } | null>(null);

  // State for campaign creation dialog (replaces deprecated TemplateSelectionModal)
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // Create a lookup map for filter definitions by ID
  const filterLookup = useMemo(() => {
    if (!filterDefinitions) return {};
    return filterDefinitions.reduce(
      (acc, filter) => {
        acc[filter.id] = filter;
        return acc;
      },
      {} as Record<string, (typeof filterDefinitions)[0]>
    );
  }, [filterDefinitions]);

  // Calculate play instances count for each persona
  const personaPlaysCount = useMemo(() => {
    if (!personas || !plays) return {};

    const counts: Record<string, number> = {};

    personas.forEach((persona) => {
      const personaId = persona.id;
      if (!personaId) return;

      let instanceCount = 0;

      plays.forEach((play) => {
        play.instances.forEach((instance) => {
          if (instance.attached_persona_ids?.includes(personaId)) {
            instanceCount++;
          }
        });
      });

      counts[personaId] = instanceCount;
    });

    return counts;
  }, [personas, plays]);

  const [showCreateProfileChooser, setShowCreateProfileChooser] = useState(false);
  const [showTrackListPersonaModal, setShowTrackListPersonaModal] = useState(false);
  const [editingWatchlistPersona, setEditingWatchlistPersona] = useState<Persona | null>(null);

  // Helper to check if a persona is a watchlist type
  const isWatchlistPersona = (persona: Persona): boolean => {
    if (!persona.filters || !filterLookup) return false;
    return persona.filters.some((filter) => {
      const filterDef = filterLookup[filter.id];
      return filterDef?.key === "person.contacts.url" || filterDef?.key === "organization.contacts.url";
    });
  };

  const handleEdit = (persona: Persona) => {
    if (isWatchlistPersona(persona)) {
      setEditingWatchlistPersona(persona);
    } else {
      setEditingPersona(persona);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this persona? This action cannot be undone.")) {
      try {
        await deletePersona({ companyId: activeCompany?.id || "", personaId: id }).unwrap();
        showToast.success("Persona deleted successfully", "Deleted");
      } catch (error: unknown) {
        console.error("Failed to delete persona:", error);
        const errorMessage = getErrorMessage(error) ?? "Failed to delete persona. Please try again.";
        showToast.error(errorMessage, "Delete Failed");
      }
    }
  };

  const handleCloseModal = () => {
    setEditingPersona(null);
    setIsCreating(false);
    setEditingWatchlistPersona(null);
  };

  const handlePlayClick = (play: any, instanceId: string | null) => {
    setSelectedPlayData(play);
    setSelectedPlayInstanceId(instanceId);
    setShowPlayConfigSidebar(true);
  };

  const handleClosePlayConfigSidebar = () => {
    setShowPlayConfigSidebar(false);
    setSelectedPlayData(null);
    setSelectedPlayInstanceId(null);
  };

  // Handler for when automation is saved successfully
  const handleAutomationSaveSuccess = (playData: {
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: any;
  }) => {
    setOutreachDialogData(playData);
    setShowOutreachDialog(true);
  };

  // Handler for starting outreach
  const handleStartOutreach = () => {
    setShowOutreachDialog(false);
    setShowTemplateModal(true);
  };

  // Handler for skipping outreach
  const handleSkipOutreach = () => {
    setShowOutreachDialog(false);
    setOutreachDialogData(null);
  };

  // Handler for template modal close
  const handleTemplateModalClose = () => {
    setShowTemplateModal(false);
    setOutreachDialogData(null);
  };

  const handleDuplicatePersona = (persona: Persona) => {
    const { id: _id, ...personaWithoutId } = persona;
    const newPersona = {
      ...personaWithoutId,
      name: `${persona.name} Copy`,
    };
    createPersona({ companyId: activeCompany?.id || "", payload: newPersona });
  };

  useEffect(() => {
    if (isCreateSuccess) {
      showToast.success("Persona Duplicated successfully", "Duplicated");
    }
    if (isCreateError) {
      showToast.error("Failed to duplicate persona", "Error");
    }
  }, [isCreateSuccess, isCreateError]);

  if (isLoading) {
    return (
      <div className={styles.personaManagement}>
        <div className={styles.personaListContainer}>
          <div className={styles.personaManagementHeader}>
            <div className={styles.headerLeft}>
              <img className={styles.headerIcon} src={CustomerProfileIcon} alt="Customer Profiles" />
              <div className={styles.headerText}>
                <h3 className={styles.headerTitle}>Customer Profiles</h3>
                <p className={styles.headerSubtitle}>Create and manage personas to target qualified leads.</p>
              </div>
            </div>
          </div>
          <div className={styles.loadingContainer}>
            <ContentShimmer variant="list" rows={5} ariaLabel="Loading personas" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.personaManagement}>
        <div className={styles.personaListContainer}>
          <div className={styles.personaManagementHeader}>
            <div className={styles.headerLeft}>
              <img className={styles.headerIcon} src={CustomerProfileIcon} alt="Customer Profiles" />
              <div className={styles.headerText}>
                <h3 className={styles.headerTitle}>Customer Profiles</h3>
                <p className={styles.headerSubtitle}>Create and manage personas to target qualified leads.</p>
              </div>
            </div>
          </div>
          <div className={styles.errorContainer}>
            <p>Failed to load personas. Please try again.</p>
          </div>
        </div>
      </div>
    );
  }

  const personaCount = personas?.length || 0;

  return (
    <div className={styles.personaManagement}>
      {personaCount === 0 ? (
        <div className={styles.emptyState}>
          <Users size={64} className={styles.emptyStateIcon} />
          <h4 className={styles.emptyStateTitle}>No Personas Yet</h4>
          <p className={styles.emptyStateDescription}>
            Create your first profile to start targeting and generating qualified leads.
          </p>
          <button className={styles.emptyStateButton} onClick={() => setShowCreateProfileChooser(true)}>
            <Plus size={18} />
            Create Your First Profile
          </button>
        </div>
      ) : (
        <div className={styles.personaListContainer}>
          <div className={styles.personaManagementHeader}>
            <div className={styles.headerLeft}>
              <img className={styles.headerIcon} src={CustomerProfileIcon} alt="Customer Profiles" />
              <div className={styles.headerText}>
                <h3 className={styles.headerTitle}>Customer Profiles</h3>
                <p className={styles.headerSubtitle}>Create and manage personas to target qualified leads.</p>
              </div>
            </div>
            <button className={styles.createButton} onClick={() => setShowCreateProfileChooser(true)}>
              <Plus size={18} strokeWidth={2.5} />
              Create New Profile
            </button>
          </div>

          <div className={styles.personaList}>
            <div className={styles.personaListHeader}>
              <div className={styles.personaListHeaderLeft}>
                <span>Customer Profile Name</span>
              </div>
              <div className={styles.personaListHeaderRight}>
                <span>Filters</span>
                <span>Plays</span>
                <span>Status</span>
                <span>Actions</span>
              </div>
            </div>

            {personas?.map((persona: Persona) => (
              <PersonaRow
                key={persona.id || persona.name}
                persona={persona}
                onEdit={handleEdit}
                onDelete={handleDelete}
                filterLookup={filterLookup}
                playsCount={persona.id ? personaPlaysCount[persona.id] || 0 : 0}
                plays={plays}
                onDuplicate={handleDuplicatePersona}
                onPlayClick={handlePlayClick}
              />
            ))}
          </div>
        </div>
      )}

      {(editingPersona || isCreating) && (
        <PersonaEditModal
          persona={editingPersona}
          onClose={handleCloseModal}
          isOpen={editingPersona !== null || isCreating}
        />
      )}

      <ProfileCreationChooser
        isOpen={showCreateProfileChooser}
        onClose={() => setShowCreateProfileChooser(false)}
        onSelect={(option) => {
          if (option === "define") {
            setIsCreating(true);
          } else if (option === "track-list") {
            setShowTrackListPersonaModal(true);
          }
        }}
      />

      <TrackListPersonaModal
        isOpen={showTrackListPersonaModal || editingWatchlistPersona !== null}
        persona={editingWatchlistPersona}
        onClose={() => {
          setShowTrackListPersonaModal(false);
          setEditingWatchlistPersona(null);
        }}
        onSuccess={(_persona) => {
          if (editingWatchlistPersona) {
            showToast.success("Watchlist profile updated successfully", "Updated");
          } else {
            showToast.success("Watchlist profile created successfully", "Created");
          }
          setShowTrackListPersonaModal(false);
          setEditingWatchlistPersona(null);
        }}
      />

      {showPlayConfigSidebar && selectedPlayData && (
        <PlayConfigSidebar
          mode="edit"
          playData={selectedPlayData}
          companyPlayId={selectedPlayInstanceId || selectedPlayData.id}
          selectedInstanceId={selectedPlayInstanceId || ""}
          onClose={handleClosePlayConfigSidebar}
          onAutomationSaveSuccess={handleAutomationSaveSuccess}
        />
      )}

      {/* Outreach Confirmation Dialog */}
      {showOutreachDialog && outreachDialogData && (
        <ModalWrapper onClose={handleSkipOutreach} title="">
          <div className={styles.outreachDialog}>
            <div className={styles.outreachDialogHeader}>
              <h3 className={styles.outreachDialogTitle}>
                Great! Automation is enabled for this play. Would you also like to start outreach now?
              </h3>
              <span className={styles.recommendedTag}>Strongly Recommended</span>
            </div>
            <div className={styles.outreachDialogButtons}>
              <button className={styles.outreachDialogButtonSecondary} onClick={handleSkipOutreach}>
                Maybe Later
              </button>
              <button className={styles.outreachDialogButtonPrimary} onClick={handleStartOutreach}>
                Start Outreach
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}

      {/* Campaign Creation Dialog (replaces deprecated TemplateSelectionModal) */}
      {outreachDialogData && (
        <CampaignCreationDialog
          isOpen={showTemplateModal}
          onClose={handleTemplateModalClose}
          playId={outreachDialogData.companyPlayId}
        />
      )}
    </div>
  );
};

export default PersonaManagement;
