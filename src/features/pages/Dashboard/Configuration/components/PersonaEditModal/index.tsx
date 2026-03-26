import { useState, useEffect, useMemo } from "react";
import { Save, ChevronDown, ChevronUp, Info, User } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import ContentShimmer from "@app/components/ContentShimmer";
import { Icon } from "@iconify/react";
import {
  Persona,
  useCreatePersonaMutation,
  useFetchPersonaFiltersQuery,
  useUpdatePersonaMutation,
  useGetCompanyPlaysQuery,
} from "@services/api";
import { FilterField } from "@/types/persona-filters";
import LoadingIcons from "react-loading-icons";
import styles from "./index.module.scss";
import DynamicWidget from "@components/DynamicWidget";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { generateAvatarConfig } from "@utils/avatar/generateAvatarFromSeed";
import PersonaSuccessScreen from "./components/PersonaSuccessScreen";
import { getFilterIcon } from "./components/getFilterIcon";
import PersonaBasicInfo from "./components/PersonaBasicInfo";
import ActivePlaysBanner from "./components/ActivePlaysBanner";

const CUSTOMER_PROFILE_NAME_MIN_LENGTH = 15;

type PersonaEditModalProps = {
  persona: Persona | null;
  onClose: () => void;
  isOpen: boolean;
  onSuccess?: (persona: Persona) => void;
};

type SelectedFilter = {
  filterId: string;
  filterField: FilterField;
  value: any; // Value can be array, object, or primitive depending on widget type
};

const PersonaEditModal = ({ persona, onClose, isOpen, onSuccess }: PersonaEditModalProps) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatarConfig, setAvatarConfig] = useState(generateAvatarConfig());
  const [selectedFilters, setSelectedFilters] = useState<SelectedFilter[]>([]);
  const [expandedFilters, setExpandedFilters] = useState<Set<string>>(new Set());
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [savedPersona, setSavedPersona] = useState<Persona | null>(null);
  const [nameInputError, setNameInputError] = useState<string | null>(null);
  const { data: availableFilters, isLoading: isLoadingFilters } = useFetchPersonaFiltersQuery();
  const [createPersona, { isLoading: isCreating }] = useCreatePersonaMutation();
  const [updatePersona, { isLoading: isUpdating }] = useUpdatePersonaMutation();
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: plays } = useGetCompanyPlaysQuery({ companyId: activeCompany?.id || "" }, { skip: !activeCompany?.id });
  // Consider it edit mode if we have persona prop or savedPersona (for newly created personas)
  const isEditMode = !!persona || !!savedPersona;
  const isSaving = isCreating || isUpdating;

  // Initialize form with persona data
  useEffect(() => {
    // Use savedPersona if we have it and are not showing success screen, otherwise use persona prop
    const personaToUse = !showSuccessScreen && savedPersona ? savedPersona : persona;

    if (personaToUse && !showSuccessScreen) {
      setName(personaToUse.name || "");
      setDescription(personaToUse.description || "");

      // Parse avatar config from seed
      try {
        const config = JSON.parse(personaToUse.avatar_seed || "{}");
        setAvatarConfig(config);
      } catch {
        // Use default config if parsing fails
      }

      // Convert persona filters to selected filters
      // We need to wait for availableFilters to load to get the full filter definitions
      // NOTE: Exclude watchlist filter fields (person.contacts.url, organization.contacts.url)
      //       as these are handled by TrackListPersonaModal for watchlist-style profiles.
      if (availableFilters) {
        const filters: SelectedFilter[] = personaToUse.filters
          .map((f) => {
            // Get the filter ID (could be nested in icp_filter or directly on f)
            const filterId = f?.id;

            // Find the full filter definition from availableFilters
            const filterField = availableFilters.find((af) => af.id === filterId);

            if (!filterField) {
              console.warn("Filter definition not found for ID:", filterId);
              return null;
            }

            // Skip watchlist filter fields - they should be handled by TrackListPersonaModal
            if (filterField.key === "person.contacts.url" || filterField.key === "organization.contacts.url") {
              return null;
            }

            // Convert parameters array to value based on widget type
            let value: any;

            switch (filterField.widget_type) {
              case "multi_select":
              case "checklist":
                // For array-based widgets, find the "options" parameter and get its value
                const optionsParam = f.parameters.find((param) => param.key === "options");
                if (optionsParam && Array.isArray(optionsParam.value)) {
                  // Flatten any nested arrays and remove duplicates
                  const flatValues = optionsParam.value.flatMap((val) => {
                    // If value contains comma-separated items, split them
                    // if (typeof val === "string" && val.includes(",")) {
                    //   return val.split(",").map((v) => v.trim());
                    // }
                    return val;
                  });
                  // Remove duplicates using Set
                  value = Array.from(new Set(flatValues));
                } else {
                  value = [];
                }
                break;
              case "range":
              case "date_range":
                // For range widgets, create an object with parameter keys
                value = {};
                f.parameters.forEach((param) => {
                  value[param.key] = param.value;
                });
                break;

              case "tags":
              case "tag_input":
                value = f.parameters.find((param) => param.key === "tags")?.value || [];
                break;
              default:
                // For single value widgets, use the first parameter's value
                value = f.parameters.length > 0 ? f.parameters[0].value : "";
            }

            return {
              filterId: filterField.id,
              filterField: filterField,
              value: value,
            };
          })
          .filter(Boolean) as SelectedFilter[];

        setSelectedFilters(filters);
      }
    } else if (!personaToUse && !showSuccessScreen) {
      // Reset form for create mode
      setName("");
      setDescription("");
      setSelectedFilters([]);
      setExpandedFilters(new Set());
    }
  }, [persona, availableFilters, showSuccessScreen, savedPersona]);

  // Avatar randomization options
  const randomizeAvatar = () => {
    setAvatarConfig(generateAvatarConfig());
  };

  // Get filter value or initialize if not exists
  const getFilterValue = (filterId: string): any => {
    const existing = selectedFilters.find((f) => f.filterId === filterId);
    if (existing) return existing.value;

    const filterField = availableFilters?.find((f) => f.id === filterId);
    if (!filterField) return null;

    // Initialize value based on widget type
    switch (filterField.widget_type) {
      case "multi_select":
      case "tags":
      case "tag_input":
      case "checklist":
        return [];
      case "range":
      case "date_range":
        return {};
      default:
        if (filterField.parameters_type.length > 0) {
          const firstParam = filterField.parameters_type[0];
          return firstParam.type === "boolean" || firstParam.type === "bool" ? false : "";
        }
        return "";
    }
  };

  const handleFilterValueChange = (filterId: string, value: any) => {
    const existingIndex = selectedFilters.findIndex((f) => f.filterId === filterId);
    const filterField = availableFilters?.find((f) => f.id === filterId);

    if (!filterField) return;

    if (existingIndex >= 0) {
      // Update existing filter
      const updated = [...selectedFilters];
      updated[existingIndex].value = value;
      // Remove filter if value is empty
      const isEmpty =
        value === "" ||
        value === null ||
        value === undefined ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === "object" && Object.keys(value).length === 0);

      if (isEmpty) {
        setSelectedFilters(updated.filter((_, i) => i !== existingIndex));
      } else {
        setSelectedFilters(updated);
      }
    } else {
      // Add new filter if value is not empty
      const isEmpty =
        value === "" ||
        value === null ||
        value === undefined ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === "object" && Object.keys(value).length === 0);

      if (!isEmpty) {
        setSelectedFilters([
          ...selectedFilters,
          {
            filterId,
            filterField,
            value,
          },
        ]);
      }
    }
  };

  const toggleFilterExpansion = (filterId: string) => {
    const newExpanded = new Set(expandedFilters);
    if (newExpanded.has(filterId)) {
      // If already expanded, just close it
      newExpanded.delete(filterId);
    } else {
      // Find the filter's group to determine which column it belongs to
      const filter = availableFilters?.find((f) => f.id === filterId);
      if (filter) {
        // Close all other filters in the same column/group
        availableFilters?.forEach((f) => {
          if (f.id !== filterId && f.group === filter.group) {
            newExpanded.delete(f.id);
          }
        });
      }
      // Open the clicked filter
      newExpanded.add(filterId);
    }
    setExpandedFilters(newExpanded);
  };

  const clearFilter = (filterId: string) => {
    // Remove from selected filters
    setSelectedFilters(selectedFilters.filter((f) => f.filterId !== filterId));
    // Optionally collapse the filter
    const newExpanded = new Set(expandedFilters);
    newExpanded.delete(filterId);
    setExpandedFilters(newExpanded);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameInputError("Please enter a Customer Profile name.");
      return;
    }
    if (trimmedName.length < CUSTOMER_PROFILE_NAME_MIN_LENGTH) {
      setNameInputError(`Customer Profile name must be at least ${CUSTOMER_PROFILE_NAME_MIN_LENGTH} characters.`);
      return;
    }
    setNameInputError(null);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      avatar_seed: JSON.stringify(avatarConfig),
      filters: selectedFilters
        .filter((f) => {
          // Only include filters with non-empty values
          const value = f.value;
          return (
            value !== "" &&
            value !== null &&
            value !== undefined &&
            !(Array.isArray(value) && value.length === 0) &&
            !(typeof value === "object" && Object.keys(value).length === 0)
          );
        })
        .map((f) => {
          let parameters: Array<{ key: string; value: any }> = [];

          switch (f.filterField.widget_type) {
            case "multi_select":
            case "tags":
            case "tag_input":
            case "checklist":
              // For array-based widgets, create parameters for each value
              parameters = [
                {
                  key: f.filterField.parameters_type[0]?.key,
                  value: (() => {
                    const paramType = f.filterField.parameters_type[0]?.type;
                    const valuesArray = Array.isArray(f.value) ? f.value : [];
                    // If parameter type is integer (or list containing int), coerce to integers
                    if (paramType === "int" || (typeof paramType === "string" && paramType.includes("int"))) {
                      const mapped = valuesArray
                        .map((v: any) => {
                          const n = parseInt(String(v), 10);
                          return Number.isNaN(n) ? null : n;
                        })
                        .filter((v: number | null): v is number => v !== null);
                      return Array.from(new Set(mapped));
                    }
                    // If parameter type is float (or list containing float), coerce to floats
                    if (paramType === "float" || (typeof paramType === "string" && paramType.includes("float"))) {
                      const mapped = valuesArray
                        .map((v: any) => {
                          const n = parseFloat(String(v));
                          return Number.isNaN(n) ? null : n;
                        })
                        .filter((v: number | null): v is number => v !== null);
                      return Array.from(new Set(mapped));
                    }
                    // Otherwise, send as strings (deduped)
                    return Array.from(new Set(valuesArray.map((value: any) => value?.toString?.() ?? String(value))));
                  })(),
                },
              ];
              break;
            case "range":
            case "date_range":
              // For range widgets, create parameters for each key-value pair
              if (typeof f.value === "object" && f.value !== null) {
                parameters = Object.entries(f.value)
                  .filter(([_, value]) => value !== "" && value !== null && value !== undefined)
                  .map(([key, value]) => {
                    const paramDef = f.filterField.parameters_type.find((p) => p.key === key);
                    let parsedValue: any = value;
                    if (paramDef?.type === "int") {
                      const n = parseInt(String(value), 10);
                      parsedValue = Number.isNaN(n) ? value : n;
                    } else if (paramDef?.type === "float") {
                      const n = parseFloat(String(value));
                      parsedValue = Number.isNaN(n) ? value : n;
                    }
                    return { key, value: parsedValue };
                  });
              }
              break;
            default:
              // For single value widgets, create a single parameter
              if (f.value && f.value !== "" && f.value !== null && f.value !== undefined) {
                const paramKey = f.filterField.parameters_type[0]?.key || "value";
                const paramType =
                  f.filterField.parameters_type.find((p) => p.key === paramKey)?.type ??
                  f.filterField.parameters_type[0]?.type;
                let parsedValue: any = f.value;
                if (paramType === "int") {
                  const n = parseInt(String(f.value), 10);
                  parsedValue = Number.isNaN(n) ? f.value : n;
                } else if (paramType === "float") {
                  const n = parseFloat(String(f.value));
                  parsedValue = Number.isNaN(n) ? f.value : n;
                }
                parameters = [{ key: paramKey, value: parsedValue }];
              }
          }

          return {
            id: f.filterId,
            parameters,
          };
        }),
    };

    try {
      let result;
      // Use savedPersona id if available (for editing newly created), otherwise use persona id
      const personaId = savedPersona?.id || persona?.id;
      if (isEditMode && personaId) {
        result = await updatePersona({ id: personaId, payload, companyId: activeCompany?.id || "" }).unwrap();
      } else {
        result = await createPersona({ companyId: activeCompany?.id || "", payload }).unwrap();
      }

      // Show success screen instead of closing
      setSavedPersona(result);
      setShowSuccessScreen(true);
    } catch (error) {
      console.error("Failed to save persona:", error);
      alert("Failed to save persona. Please try again.");
    }
  };

  const attachedPlayInstances = useMemo(() => {
    if (!isEditMode || !persona?.id || !plays) return [];

    return plays
      .filter((play) => play.instances?.some((instance: any) => instance.attached_persona_ids?.includes(persona.id)))
      .flatMap((play) => {
        const attachedInstances =
          play.instances?.filter((instance: any) => instance.attached_persona_ids?.includes(persona.id)) || [];

        return attachedInstances.map((instance: any) => ({
          playId: play.id,
          playTitle: play.title,
          instanceId: instance.id,
          instanceTitle: instance.title,
          isActive: instance.is_active,
        }));
      });
  }, [isEditMode, persona?.id, plays]);

  const { personFilters, orgFilters } = useMemo(() => {
    if (!availableFilters) return { personFilters: [], orgFilters: [] };

    const person = availableFilters.filter((f) => f.group === "person_filter" && f.key !== "person.contacts.url");
    const org = availableFilters.filter(
      (f) => f.group === "organization_filter" && f.key !== "organization.contacts.url"
    );

    return { personFilters: person, orgFilters: org };
  }, [availableFilters]);

  // Get selected count for a filter
  const getSelectedCount = (filterId: string): number => {
    const filter = selectedFilters.find((f) => f.filterId === filterId);
    if (!filter) return 0;
    const value = filter.value;
    if (Array.isArray(value)) {
      return value.length;
    }
    if (typeof value === "object" && value !== null) {
      const keys = Object.keys(value).filter((k) => value[k] !== "" && value[k] !== null && value[k] !== undefined);
      return keys.length;
    }
    if (value !== "" && value !== null && value !== undefined) {
      return 1;
    }
    return 0;
  };

  // Check if filter has value
  const hasFilterValue = (filterId: string): boolean => {
    return getSelectedCount(filterId) > 0;
  };

  const handleSuccessEdit = () => {
    // Return to edit mode, keeping the saved persona data
    setShowSuccessScreen(false);
    // The form will re-initialize with the saved persona data on next render
  };

  const handleSuccessCreateAnother = () => {
    // Reset form for creating another persona
    setName("");
    setDescription("");
    setSelectedFilters([]);
    setExpandedFilters(new Set());
    setAvatarConfig(generateAvatarConfig());
    setSavedPersona(null);
    setShowSuccessScreen(false);
  };

  // Render individual filter field
  const renderFilterField = (filter: FilterField) => {
    const isExpanded = expandedFilters.has(filter.id);
    const selectedCount = getSelectedCount(filter.id);
    const hasValue = hasFilterValue(filter.id);
    const Icon = getFilterIcon(filter);
    const filterValue = selectedFilters.find((f) => f.filterId === filter.id)?.value ?? getFilterValue(filter.id);

    return (
      <div key={filter.id} className={styles.filterField}>
        <button
          className={`${styles.filterFieldButton} ${hasValue ? styles.filterFieldButtonActive : ""}`}
          onClick={() => toggleFilterExpansion(filter.id)}
        >
          <div className={styles.filterFieldButtonContent}>
            <Icon size={18} className={styles.filterFieldIcon} />
            <span className={styles.filterFieldTitle}>{filter.title}</span>
            {selectedCount > 0 && <span className={styles.filterFieldBadge}>{selectedCount}</span>}
          </div>
          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        <div className={`${styles.filterFieldContent} ${isExpanded ? styles.filterFieldContentExpanded : ""}`}>
          <div className={styles.filterFieldContentInner}>
            <DynamicWidget
              field={filter}
              value={{ [filter.id]: filterValue }}
              onChange={(_key, value) => handleFilterValueChange(filter.id, value)}
              className={styles.dynamicWidget}
              showLabel={false}
            />
            {filter.description && (
              <div className={styles.filterFieldNudge}>
                <Info size={14} />
                <span>{filter.description}</span>
              </div>
            )}
            {hasValue && (
              <button className={styles.clearFilterButton} onClick={() => clearFilter(filter.id)}>
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  // Show success screen
  if (showSuccessScreen && savedPersona) {
    return (
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
            setShowSuccessScreen(false);
            setSavedPersona(null);
          }
        }}
      >
        <DialogContent showCloseButton={true} className={styles.personaEditModalContent}>
          <PersonaSuccessScreen
            persona={savedPersona}
            availableFilters={availableFilters}
            onEdit={handleSuccessEdit}
            onClose={() => {
              if (onSuccess && savedPersona) {
                onSuccess(savedPersona);
                setShowSuccessScreen(false);
                setSavedPersona(null);
              }
              onClose();
              setShowSuccessScreen(false);
              setSavedPersona(null);
            }}
            onCreateAnother={handleSuccessCreateAnother}
            onSuccess={onSuccess}
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={true} className={styles.personaEditModalContent}>
        <DialogHeader className={styles.personaEditModalHeader}>
          <DialogTitle icon={<User size={24} />}>
            {isEditMode && (persona || savedPersona) ? "Edit Profile" : "New Customer Profile"}
          </DialogTitle>
          {isLoadingFilters && (
            <div className={styles.modalHeaderLoading}>
              <ContentShimmer variant="generic" rows={1} ariaLabel="Loading filters" />
            </div>
          )}
        </DialogHeader>

        <DialogBody className={styles.personaEditModalBody}>
          <div className={styles.modalBodyContent}>
            {/* Left Column: Avatar, Basic Info & Active Plays */}
            <div className={styles.leftColumn}>
              <PersonaBasicInfo
                avatarConfig={avatarConfig}
                onAvatarChange={randomizeAvatar}
                name={name}
                onNameChange={(value) => {
                  setName(value);
                  setNameInputError(null);
                }}
                placeholder="e.g., B2B SaaS Leaders in Europe for Product#3"
                avatarSize={80}
                useTextarea={true}
                minLength={CUSTOMER_PROFILE_NAME_MIN_LENGTH}
                errorMessage={nameInputError}
              />

              {/* Active on Plays Banner - Edit Mode Only */}
              {isEditMode && attachedPlayInstances.length > 0 && (
                <ActivePlaysBanner playInstances={attachedPlayInstances} />
              )}
            </div>

            {/* Right Column: Filters Section */}
            <div className={styles.rightColumn}>
              <div className={styles.filtersSection}>
                <div className={styles.filtersGrid}>
                  {/* Organization Filters Column */}
                  <div className={styles.filterColumn}>
                    <div className={styles.filterColumnHeader}>
                      <div className={[styles.iconBox, styles.iconBoxGreen].join(" ")}>
                        <Icon icon="lsicon:building-filled" width="18" height="18" />
                      </div>
                      <h4>Company Criteria</h4>
                      <span className={styles.filterColumnCount}>
                        {orgFilters.filter((f) => hasFilterValue(f.id)).length} / {orgFilters.length}
                      </span>
                    </div>
                    <div className={styles.filterColumnContent}>
                      {isLoadingFilters ? (
                        <div className={styles.filterLoading}>
                          <ContentShimmer variant="generic" rows={3} ariaLabel="Loading filters" />
                        </div>
                      ) : orgFilters.length === 0 ? (
                        <div className={styles.filterEmpty}>No company filters available</div>
                      ) : (
                        orgFilters.map(renderFilterField)
                      )}
                    </div>
                  </div>
                  {/* Person Filters Column */}
                  <div className={styles.filterColumn}>
                    <div className={styles.filterColumnHeader}>
                      <div className={[styles.iconBox, styles.iconBoxBlue].join(" ")}>
                        <Icon icon="ic:round-person-pin" width="18" height="18" />
                      </div>
                      <h4>People Characteristics</h4>
                      <span className={styles.filterColumnCount}>
                        {personFilters.filter((f) => hasFilterValue(f.id)).length} / {personFilters.length}
                      </span>
                    </div>
                    <div className={styles.filterColumnContent}>
                      {isLoadingFilters ? (
                        <div className={styles.filterLoading}>
                          <ContentShimmer variant="generic" rows={3} ariaLabel="Loading filters" />
                        </div>
                      ) : personFilters.length === 0 ? (
                        <div className={styles.filterEmpty}>No person filters available</div>
                      ) : (
                        personFilters.map(renderFilterField)
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <button className={styles.cancelButton} onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button className={styles.saveButton} onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <LoadingIcons.TailSpin stroke="#ffffff" strokeWidth={3} width={16} height={16} />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                {isEditMode ? "Update Profile" : "Create Profile"}
              </>
            )}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PersonaEditModal;
