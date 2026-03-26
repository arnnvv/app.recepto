import React, { useState, useRef, useEffect } from "react";
import Styles from "../index.module.scss";
import {
  Search,
  RotateCw,
  Plus,
  Trash2,
  ArrowRightLeft,
  ChevronDown,
  User,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Building,
  Factory,
  Settings,
} from "lucide-react";
import FieldMappingDropdown, { FieldOption } from "./FieldMappingDropdown";
import {
  useFetchHubSpotFieldMappingQuery,
  useFetchHubSpotContactPropertiesQuery,
  useUpdateHubSpotFieldMappingMutation,
  HubSpotFieldMapping,
} from "@services/api/backend/crm";
import LoadingIcons from "react-loading-icons";
import { showToast } from "@components/CustomToast";
import { getErrorMessage } from "@utils/error";

// Icon mapping function
const getFieldIcon = (fieldName: string, size: number = 16) => {
  const iconProps = { size };
  const lowerName = fieldName.toLowerCase();

  if (lowerName.includes("firstname") || lowerName.includes("lastname") || lowerName.includes("name")) {
    return <User {...iconProps} />;
  }
  if (lowerName.includes("email")) {
    return <Mail {...iconProps} />;
  }
  if (lowerName.includes("phone")) {
    return <Phone {...iconProps} />;
  }
  if (lowerName.includes("job") || lowerName.includes("title")) {
    return <Briefcase {...iconProps} />;
  }
  if (lowerName.includes("city") || lowerName.includes("location") || lowerName.includes("address")) {
    return <MapPin {...iconProps} />;
  }
  if (lowerName.includes("company")) {
    return <Building {...iconProps} />;
  }
  if (lowerName.includes("industry")) {
    return <Factory {...iconProps} />;
  }
  return <Settings {...iconProps} />;
};

interface Mapping {
  id: number;
  source: string;
  target: string;
  sourceField: string;
  targetField: string;
  disabled?: boolean;
}

// Transform API field_mapping object to UI mapping format
const transformFieldMappingToUI = (
  fieldMapping: HubSpotFieldMapping,
  sourceFields: FieldOption[],
  targetFields: FieldOption[]
): Mapping[] => {
  return Object.entries(fieldMapping).map(([sourceField, targetField], index) => {
    const sourceFieldOption = sourceFields.find((f) => f.name === sourceField);
    const targetFieldOption = targetFields.find((f) => f.name === targetField);

    return {
      id: index + 1,
      source: sourceFieldOption?.label || sourceField,
      target: targetFieldOption?.label || targetField,
      sourceField,
      targetField,
      disabled: false,
    };
  });
};

// Transform UI mappings array to API payload format
const transformUIToFieldMappingPayload = (mappings: Mapping[]): { properties: HubSpotFieldMapping } => {
  const properties: HubSpotFieldMapping = {};
  mappings.forEach((mapping) => {
    properties[mapping.sourceField] = mapping.targetField;
  });
  return { properties };
};

const FieldMappings: React.FC = () => {
  // Fetch field mappings from API
  const {
    data: fieldMapping,
    isLoading: isLoadingMapping,
    error: mappingError,
    refetch: refetchMapping,
  } = useFetchHubSpotFieldMappingQuery();

  // Update field mapping mutation
  const [updateFieldMapping, { isLoading: isUpdating }] = useUpdateHubSpotFieldMappingMutation();

  // Fetch HubSpot contact properties for target fields
  const {
    data: hubSpotProperties,
    isLoading: isLoadingProperties,
    error: propertiesError,
  } = useFetchHubSpotContactPropertiesQuery();

  // State for dropdowns
  const [openDropdown, setOpenDropdown] = useState<{ type: "source" | "target"; id: number } | null>(null);
  const sourceDropdownRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const targetDropdownRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Source fields (Recepto fields) - static for now
  const sourceFields: FieldOption[] = [
    { id: "1", name: "first_name", label: "First name", type: "Single-line text", icon: "user", category: "Contact" },
    { id: "2", name: "last_name", label: "Last name", type: "Single-line text", icon: "user", category: "Contact" },
    { id: "3", name: "email", label: "Primary email", type: "Email", icon: "mail", category: "Contact" },
    { id: "4", name: "mobile", label: "Mobile", type: "Phone number", icon: "phone", category: "Contact" },
    {
      id: "5",
      name: "designation",
      label: "Designation",
      type: "Single-line text",
      icon: "briefcase",
      category: "Contact",
    },
    { id: "6", name: "company", label: "Company", type: "Single-line text", icon: "building", category: "Company" },
    { id: "7", name: "industry", label: "Industry", type: "Single-line text", icon: "factory", category: "Company" },
    {
      id: "8",
      name: "no_of_employees",
      label: "No. of Employees",
      type: "Number",
      icon: "settings",
      category: "Company",
    },
    { id: "9", name: "source_link", label: "Source Link", type: "URL", icon: "settings", category: "Contact" },
    { id: "10", name: "lead_link", label: "Lead Link", type: "URL", icon: "settings", category: "Contact" },
  ];

  // Transform HubSpot properties to FieldOption format
  const targetFields: FieldOption[] =
    !hubSpotProperties || hubSpotProperties.length === 0
      ? [
          {
            id: "1",
            name: "firstname",
            label: "First Name",
            type: "Single-line text",
            icon: "user",
            category: "Contact",
          },
          {
            id: "2",
            name: "lastname",
            label: "Last Name",
            type: "Single-line text",
            icon: "user",
            category: "Contact",
          },
          { id: "3", name: "email", label: "Email", type: "Email", icon: "mail", category: "Contact" },
          {
            id: "4",
            name: "mobilephone",
            label: "Mobile Phone",
            type: "Phone number",
            icon: "phone",
            category: "Contact",
          },
          {
            id: "5",
            name: "jobtitle",
            label: "Job Title",
            type: "Single-line text",
            icon: "briefcase",
            category: "Contact",
          },
          {
            id: "6",
            name: "company",
            label: "Company",
            type: "Single-line text",
            icon: "building",
            category: "Company",
          },
          {
            id: "7",
            name: "industry",
            label: "Industry",
            type: "Single-line text",
            icon: "factory",
            category: "Company",
          },
          {
            id: "8",
            name: "numberofemployees",
            label: "Number of Employees",
            type: "Number",
            icon: "settings",
            category: "Company",
          },
          {
            id: "9",
            name: "sourcelink",
            label: "Source Link",
            type: "URL",
            icon: "settings",
            category: "Contact",
          },
          {
            id: "10",
            name: "leadlink",
            label: "Lead Link",
            type: "URL",
            icon: "settings",
            category: "Contact",
          },
        ]
      : hubSpotProperties.map((prop, index) => ({
          id: String(index + 1),
          name: prop.name,
          label: prop.name,
          type: prop.fieldType,
          icon: "settings",
          category: "Contact",
        }));

  // Transform API field mapping to UI format
  const apiMappings: Mapping[] =
    !fieldMapping || Object.keys(fieldMapping).length === 0
      ? []
      : transformFieldMappingToUI(fieldMapping, sourceFields, targetFields);

  // Local state for mappings (allows editing before saving)
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [isAddingMapping, setIsAddingMapping] = useState(false);
  const [hasLocalChanges, setHasLocalChanges] = useState(false);

  // Update local mappings when API data changes (only if no local changes)
  useEffect(() => {
    // Only sync from API if there are no local unsaved changes
    if (!hasLocalChanges && apiMappings.length >= 0) {
      setMappings(apiMappings);
    }
  }, [apiMappings, hasLocalChanges]);

  // Show error toast if API calls fail
  useEffect(() => {
    if (mappingError) {
      showToast.error("Failed to load field mappings. Please try again.");
    }
    if (propertiesError) {
      showToast.error("Failed to load HubSpot properties. Please try again.");
    }
  }, [mappingError, propertiesError]);

  // Close dropdown when component unmounts or when navigating away
  useEffect(() => {
    // Close dropdown on mount to ensure clean state
    setOpenDropdown(null);

    return () => {
      // Cleanup on unmount - ensure dropdown is closed
      setOpenDropdown(null);
    };
  }, []);

  const handleAddMapping = (e: React.MouseEvent) => {
    // Prevent event propagation and default behavior
    e.preventDefault();
    e.stopPropagation();

    // Prevent multiple simultaneous additions
    if (isAddingMapping || isLoading) {
      return;
    }

    setIsAddingMapping(true);
    setHasLocalChanges(true);

    try {
      // Generate unique ID (use max existing ID + 1, or start from 1 if no mappings)
      const maxId = mappings.length > 0 ? Math.max(...mappings.map((m) => m.id)) : 0;
      const newId = maxId + 1;

      // Validate that we have a valid ID
      if (!newId || newId <= 0 || !isFinite(newId)) {
        throw new Error("Failed to generate a valid mapping ID");
      }

      const newMapping: Mapping = {
        id: newId,
        source: "",
        target: "",
        sourceField: "",
        targetField: "",
        disabled: false,
      };

      // Validate mapping object
      if (!newMapping || typeof newMapping.id !== "number") {
        throw new Error("Failed to create mapping object");
      }

      // Use functional update to ensure we have the latest state
      setMappings((prevMappings) => {
        // Check for duplicate IDs (safety check)
        const hasDuplicate = prevMappings.some((m) => m.id === newId);
        if (hasDuplicate) {
          const newMaxId = prevMappings.length > 0 ? Math.max(...prevMappings.map((m) => m.id)) : 0;
          newMapping.id = newMaxId + 1;
        }
        return [...prevMappings, newMapping];
      });

      showToast.success("New mapping row added. Please select source and target fields.");

      // Auto-open source dropdown for better UX
      const dropdownId = newMapping.id;
      setTimeout(() => {
        try {
          setOpenDropdown({ type: "source", id: dropdownId });
        } catch (dropdownError) {
          // Non-critical error - mapping was added successfully, just dropdown failed
        }
      }, 0);
    } catch (error: unknown) {
      // Show user-friendly error message
      const errorMessage = getErrorMessage(error) ?? "Failed to add new field mapping. Please try again.";
      showToast.error(errorMessage);
      console.error("Error adding field mapping:", error);
      setHasLocalChanges(false);
    } finally {
      // Reset adding state after a short delay to prevent rapid clicks
      setTimeout(() => {
        setIsAddingMapping(false);
      }, 100);
    }
  };

  const handleFieldSelect = async (mappingId: number, type: "source" | "target", field: FieldOption) => {
    // Update local state immediately for responsive UI
    const updatedMappings = mappings.map((m) =>
      m.id === mappingId
        ? {
            ...m,
            [type === "source" ? "source" : "target"]: field.label,
            [type === "source" ? "sourceField" : "targetField"]: field.name,
          }
        : m
    );

    // Find the updated mapping
    const updatedMapping = updatedMappings.find((m) => m.id === mappingId);

    // Check for duplicates (same sourceField already mapped to another target)
    if (type === "source" && updatedMapping?.sourceField) {
      const existingMapping = updatedMappings.find(
        (m) => m.id !== mappingId && m.sourceField === updatedMapping.sourceField && m.sourceField !== ""
      );
      if (existingMapping) {
        showToast.error(`Source field "${field.label}" is already mapped. Please select a different field.`);
        return; // Don't update state if duplicate
      }
    }

    setMappings(updatedMappings);
    setHasLocalChanges(true);
    setOpenDropdown(null);

    // Only save if both fields are selected
    if (updatedMapping?.sourceField && updatedMapping?.targetField) {
      try {
        // Filter out incomplete mappings before saving
        const completeMappings = updatedMappings.filter((m) => m.sourceField && m.targetField);
        const payload = transformUIToFieldMappingPayload(completeMappings);
        await updateFieldMapping(payload).unwrap();
        showToast.success("Field mapping saved successfully");
        // Reset local changes flag since we've saved
        setHasLocalChanges(false);
        // Refetch to get latest data from server
        refetchMapping();
      } catch (error: unknown) {
        // Revert to previous state on error
        setMappings(apiMappings);
        setHasLocalChanges(false);
        const errorMessage = getErrorMessage(error) ?? "Failed to save field mapping. Please try again.";
        showToast.error(errorMessage);
      }
    }
  };

  const isLoading = isLoadingMapping || isLoadingProperties || isUpdating || isAddingMapping;

  return (
    <div className={Styles.fieldMappings}>
      <div className={Styles.mappingsHeader}>
        <h3>
          <ArrowRightLeft size={18} />
          Field Mappings
        </h3>
        <p className={Styles.mappingsDescriptionMain}>
          Map your contact fields to HubSpot properties to ensure data consistency.
        </p>
      </div>

      <div className={Styles.mappingsControls}>
        <div className={Styles.searchWrapper}>
          <Search size={14} className={Styles.searchIcon} />
          <input type="text" placeholder="Search" className={Styles.searchInput} />
        </div>
        <div className={Styles.controlsRight}>
          <button
            className={Styles.refreshButton}
            onClick={() => refetchMapping()}
            disabled={isLoading}
            title="Refresh mappings"
          >
            <RotateCw size={16} />
          </button>
          <button
            className={Styles.addMappingButton}
            onClick={handleAddMapping}
            disabled={isLoading}
            type="button"
            aria-label="Add new field mapping"
          >
            {isAddingMapping ? (
              <>
                <LoadingIcons.TailSpin stroke="#6b7280" strokeWidth={3} width={14} height={14} />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <Plus size={16} />
                <span>Add field mapping</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={Styles.mappingsHeaderLabels}>
        <span>RECEPTO FIELDS</span>
        <span></span>
        <span>HUBSPOT CONTACT FIELDS</span>
        <span></span>
      </div>

      <div className={Styles.mappingsList}>
        {isLoading ? (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "40px" }}>
            <LoadingIcons.TailSpin stroke="#2859df" strokeWidth={3} width={32} height={32} />
          </div>
        ) : mappings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px", color: "#666" }}>
            No field mappings found. Add your first mapping to get started.
          </div>
        ) : (
          mappings.map((mapping) => {
            const sourceField = sourceFields.find((f) => f.name === mapping.sourceField);
            const targetField = targetFields.find((f) => f.name === mapping.targetField);
            const isSourceOpen = openDropdown?.type === "source" && openDropdown?.id === mapping.id;
            const isTargetOpen = openDropdown?.type === "target" && openDropdown?.id === mapping.id;

            return (
              <div key={mapping.id} className={`${Styles.mappingRow} ${mapping.disabled ? Styles.disabled : ""}`}>
                <div className={Styles.fieldCol}>
                  <div
                    ref={(el) => {
                      sourceDropdownRefs.current[mapping.id] = el;
                    }}
                    className={Styles.mappingSelectWrapper}
                  >
                    <div
                      className={`${Styles.mappingSelect} ${isSourceOpen ? Styles.open : ""} ${!mapping.sourceField ? Styles.placeholder : ""}`}
                      onClick={() => {
                        if (!mapping.disabled) {
                          setOpenDropdown(isSourceOpen ? null : { type: "source", id: mapping.id });
                        }
                      }}
                    >
                      {mapping.sourceField && (
                        <span className={Styles.fieldIcon}>{getFieldIcon(mapping.sourceField, 16)}</span>
                      )}
                      <span className={!mapping.sourceField ? Styles.placeholderText : ""}>
                        {mapping.source || "Select source field..."}
                      </span>
                      {!mapping.disabled && <ChevronDown size={14} className={Styles.dropdownArrow} />}
                    </div>
                    <FieldMappingDropdown
                      isOpen={isSourceOpen}
                      onClose={() => setOpenDropdown(null)}
                      onSelect={(field) => handleFieldSelect(mapping.id, "source", field)}
                      fields={sourceFields}
                      triggerRef={
                        { current: sourceDropdownRefs.current[mapping.id] } as React.RefObject<HTMLDivElement>
                      }
                      position="left"
                    />
                  </div>
                  <span className={Styles.fieldType}>{sourceField?.type || "Single-line text"}</span>
                </div>

                <div className={Styles.mappingArrow}>
                  <ArrowRightLeft size={16} />
                </div>

                <div className={Styles.fieldCol}>
                  <div
                    ref={(el) => {
                      targetDropdownRefs.current[mapping.id] = el;
                    }}
                    className={Styles.mappingSelectWrapper}
                  >
                    <div
                      className={`${Styles.mappingSelect} ${isTargetOpen ? Styles.open : ""} ${!mapping.targetField ? Styles.placeholder : ""}`}
                      onClick={() => {
                        if (!mapping.disabled) {
                          setOpenDropdown(isTargetOpen ? null : { type: "target", id: mapping.id });
                        }
                      }}
                    >
                      {mapping.targetField && (
                        <span className={Styles.hubspotIcon}>{getFieldIcon(mapping.targetField, 16)}</span>
                      )}
                      <span className={!mapping.targetField ? Styles.placeholderText : ""}>
                        {mapping.target || "Select target field..."}
                      </span>
                      {!mapping.disabled && <ChevronDown size={14} className={Styles.dropdownArrow} />}
                    </div>
                    <FieldMappingDropdown
                      isOpen={isTargetOpen}
                      onClose={() => setOpenDropdown(null)}
                      onSelect={(field) => handleFieldSelect(mapping.id, "target", field)}
                      fields={targetFields}
                      triggerRef={
                        { current: targetDropdownRefs.current[mapping.id] } as React.RefObject<HTMLDivElement>
                      }
                      position="right"
                    />
                  </div>
                  <span className={Styles.fieldType}>{targetField?.type || "Single-line text"}</span>
                </div>

                <button className={Styles.deleteButton} disabled={mapping.disabled} aria-label="Delete mapping">
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default FieldMappings;
