import React, { useState, useEffect } from "react";
import Drawer from "@app/components/Drawer";
import { Plus, Trash2, X } from "lucide-react";
import Styles from "./index.module.scss";
import { Segment, ConditionGroup, Condition } from "../types";
import { useFetchHubSpotContactPropertiesQuery, useCreateHubSpotSegmentMutation } from "@services/api/backend/crm";
import { transformUIToSegmentRequest } from "../segmentTransformations";
import { showToast } from "@components/CustomToast";
import { getErrorMessage } from "@utils/error";
import LoadingIcons from "react-loading-icons";

interface CreateEditSegmentProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  initialSegment?: Segment;
  hasIntegration?: boolean;
}

const OPERATOR_OPTIONS = ["is equal to", "is not equal to", "is known", "is unknown"];

// --- Internal Components ---

interface ConditionRowProps {
  condition: Condition;
  onChange: (c: Condition) => void;
  onRemove: () => void;
  showLogicLabel?: string | null;
}

interface ConditionRowPropsWithProperties extends ConditionRowProps {
  propertyOptions: Array<{ name: string; label: string }>;
}

interface ConditionRowPropsWithError extends ConditionRowPropsWithProperties {
  error?: string;
  onErrorClear?: () => void;
}

const ConditionRow: React.FC<ConditionRowPropsWithError> = ({
  condition,
  onChange,
  onRemove,
  showLogicLabel,
  propertyOptions,
  error,
  onErrorClear,
}) => {
  const handlePropertyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...condition, property: e.target.value });
    if (onErrorClear) onErrorClear();
  };

  const handleOperatorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...condition, operator: e.target.value });
    if (onErrorClear) onErrorClear();
  };

  const handleValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...condition, values: e.target.value.split(",").map((v) => v.trim()) });
    if (onErrorClear) onErrorClear();
  };

  return (
    <div
      className={`${Styles.conditionRow} ${showLogicLabel ? Styles.withConnector : ""} ${error ? Styles.conditionRowError : ""}`}
      data-logic={showLogicLabel}
    >
      <div className={Styles.conditionRowContent}>
        <div className={Styles.conditionInputs}>
          <select
            className={`${Styles.selectInput} ${error && !condition.property ? Styles.inputError : ""}`}
            value={condition.property}
            onChange={handlePropertyChange}
          >
            <option value="" disabled>
              Select Property
            </option>
            {propertyOptions.map((opt) => (
              <option key={opt.name} value={opt.name}>
                {opt.label}
              </option>
            ))}
          </select>

          <select className={Styles.selectInput} value={condition.operator} onChange={handleOperatorChange}>
            {OPERATOR_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <input
            type="text"
            className={`${Styles.textInput} ${error && !condition.values.some((v) => v.trim()) && condition.operator !== "is known" && condition.operator !== "is unknown" ? Styles.inputError : ""}`}
            placeholder="Value"
            value={condition.values.join(", ")}
            onChange={handleValueChange}
            disabled={condition.operator === "is known" || condition.operator === "is unknown"}
          />
        </div>
        <button className={Styles.removeConditionBtn} onClick={onRemove} title="Remove condition">
          <X size={16} />
        </button>
      </div>
      {error && <span className={Styles.conditionErrorText}>{error}</span>}
    </div>
  );
};

interface ConditionGroupProps {
  group: ConditionGroup;
  onChange: (g: ConditionGroup) => void;
  onRemove: () => void;
  index: number;
  propertyOptions: Array<{ name: string; label: string }>;
  errors?: { [conditionIndex: number]: string };
  onErrorClear?: (conditionIndex: number) => void;
}

const ConditionGroupItem: React.FC<ConditionGroupProps> = ({
  group,
  onChange,
  onRemove,
  index,
  propertyOptions,
  errors,
  onErrorClear,
}) => {
  const handleLogicChange = (newLogic: "AND" | "OR") => {
    onChange({ ...group, logic: newLogic });
  };

  const handleConditionChange = (idx: number, newCondition: Condition) => {
    const newConditions = [...group.conditions];
    newConditions[idx] = newCondition;
    onChange({ ...group, conditions: newConditions });
  };

  const addCondition = () => {
    onChange({
      ...group,
      conditions: [...group.conditions, { property: "", operator: "is equal to", values: [] }],
    });
  };

  const removeCondition = (idx: number) => {
    const newConditions = group.conditions.filter((_, i) => i !== idx);
    onChange({ ...group, conditions: newConditions });
  };

  return (
    <div className={Styles.groupCard}>
      <div className={Styles.groupHeader}>
        <span className={Styles.groupTitle}>Group {index + 1}</span>
        <div className={Styles.groupActions}>
          <div className={Styles.logicToggle}>
            <button className={group.logic === "AND" ? Styles.active : ""} onClick={() => handleLogicChange("AND")}>
              Match ALL
            </button>
            <button
              className={`${group.logic === "OR" ? Styles.active : ""} ${group.logic === "OR" ? Styles.isOr : ""}`}
              onClick={() => handleLogicChange("OR")}
            >
              Match ANY
            </button>
          </div>
          <button className={Styles.deleteBtn} onClick={onRemove} title="Delete Group">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className={Styles.conditionsList}>
        {group.conditions.length === 0 && errors?.[0] && <div className={Styles.groupError}>{errors[0]}</div>}
        {group.conditions.map((cond, idx) => (
          <ConditionRow
            key={idx}
            condition={cond}
            onChange={(c) => handleConditionChange(idx, c)}
            onRemove={() => removeCondition(idx)}
            showLogicLabel={idx > 0 ? group.logic : null}
            propertyOptions={propertyOptions}
            error={errors?.[idx]}
            onErrorClear={() => onErrorClear?.(idx)}
          />
        ))}

        <div className={Styles.addConditionParams}>
          <button className={Styles.addConditionButton} onClick={addCondition}>
            <Plus size={14} /> Add Condition
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Main Component ---

const CreateEditSegment: React.FC<CreateEditSegmentProps> = ({
  isOpen,
  onClose,
  onSave,
  initialSegment,
  hasIntegration,
}) => {
  const [name, setName] = useState("");
  const [groups, setGroups] = useState<ConditionGroup[]>([]);
  const [errors, setErrors] = useState<{
    name?: string;
    groups?: { [groupId: string]: { [conditionIndex: number]: string } };
    general?: string;
  }>({});

  // Fetch contact properties
  const { data: contactProperties, isLoading: isLoadingProperties } = useFetchHubSpotContactPropertiesQuery(undefined, {
    skip: !hasIntegration || !isOpen,
  });

  // Create segment mutation
  const [createSegment, { isLoading: isCreating }] = useCreateHubSpotSegmentMutation();

  // Map contact properties to options format
  const propertyOptions = Array.isArray(contactProperties)
    ? contactProperties.map((prop) => ({
        name: prop.name,
        label: prop.name,
      }))
    : [];

  // Initialize state when initialSegment changes or modal opens
  useEffect(() => {
    if (isOpen) {
      if (initialSegment) {
        setName(initialSegment.name);
        setGroups(initialSegment.groups);
      } else {
        // Default new state
        setName("");
        setGroups([
          {
            id: Date.now().toString(),
            logic: "AND",
            conditions: [{ property: "", operator: "is equal to", values: [] }],
          },
        ]);
      }
      // Clear errors when opening
      setErrors({});
    }
  }, [isOpen, initialSegment]);

  const handleAddGroup = () => {
    setGroups([
      ...groups,
      {
        id: Date.now().toString(),
        logic: "AND",
        conditions: [{ property: "", operator: "is equal to", values: [] }],
      },
    ]);
  };

  const handleGroupChange = (idx: number, newGroup: ConditionGroup) => {
    const newGroups = [...groups];
    newGroups[idx] = newGroup;
    setGroups(newGroups);
  };

  const handleRemoveGroup = (idx: number) => {
    setGroups(groups.filter((_, i) => i !== idx));
  };

  // Validate all fields
  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    // Validate segment name
    if (!name.trim()) {
      newErrors.name = "Segment name is required";
    }

    // Validate groups and conditions
    const groupErrors: { [groupId: string]: { [conditionIndex: number]: string } } = {};
    let hasValidCondition = false;

    groups.forEach((group) => {
      if (group.conditions.length === 0) {
        groupErrors[group.id] = { 0: "Group must have at least one condition" };
        return;
      }

      group.conditions.forEach((condition, conditionIndex) => {
        const conditionErrors: string[] = [];

        // Validate property
        if (!condition.property) {
          conditionErrors.push("Property is required");
        }

        // Validate values for operators that require them
        if (condition.operator !== "is known" && condition.operator !== "is unknown") {
          if (condition.values.length === 0 || condition.values.every((v) => !v.trim())) {
            conditionErrors.push("Value is required");
          }
        }

        if (conditionErrors.length > 0) {
          if (!groupErrors[group.id]) {
            groupErrors[group.id] = {};
          }
          groupErrors[group.id][conditionIndex] = conditionErrors.join(", ");
        } else if (condition.property) {
          hasValidCondition = true;
        }
      });
    });

    if (Object.keys(groupErrors).length > 0) {
      newErrors.groups = groupErrors;
    }

    // Validate that at least one valid condition exists
    if (!hasValidCondition && groups.length > 0) {
      newErrors.general = "Please add at least one complete condition with a property and value";
    }

    // Validate that at least one group exists
    if (groups.length === 0) {
      newErrors.general = "Please add at least one condition group";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    // Clear previous errors
    setErrors({});

    // Validate form
    if (!validateForm()) {
      showToast.error("Please fix the errors before saving");
      return;
    }

    if (!hasIntegration) {
      showToast.error("HubSpot integration not connected");
      return;
    }

    try {
      // Transform UI format to API format
      const segmentRequest = transformUIToSegmentRequest({ name, groups });

      // Call API to create segment
      await createSegment(segmentRequest).unwrap();

      showToast.success("Segment created successfully");
      onSave();
    } catch (error: unknown) {
      console.error("Failed to create segment:", error);
      const errorMessage = getErrorMessage(error) ?? "Failed to create segment. Please try again.";
      setErrors({ general: errorMessage });
      showToast.error(errorMessage);
    }
  };

  const footer = (
    <>
      <button className={Styles.cancelButton} onClick={onClose} disabled={isCreating}>
        Cancel
      </button>
      <button className={Styles.saveButton} onClick={handleSave} disabled={isCreating || !hasIntegration}>
        {isCreating ? (
          <>
            <LoadingIcons.TailSpin
              className={Styles.buttonLoader}
              stroke="#fff"
              strokeWidth={3}
              width={14}
              height={14}
            />
            Creating...
          </>
        ) : (
          "Save Segment"
        )}
      </button>
    </>
  );

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={initialSegment ? "Edit Segment" : "Create New Segment"}
      width="600px"
      footer={footer}
    >
      <div className={Styles.container}>
        {errors.general && <div className={Styles.errorMessage}>{errors.general}</div>}

        <div className={Styles.inputGroup}>
          <label>
            Segment Name <span className={Styles.required}>*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) {
                setErrors({ ...errors, name: undefined });
              }
            }}
            placeholder="e.g. High Value Leads"
            autoFocus
            className={errors.name ? Styles.inputError : ""}
          />
          {errors.name && <span className={Styles.errorText}>{errors.name}</span>}
        </div>

        {isLoadingProperties ? (
          <div style={{ display: "flex", justifyContent: "center", padding: "40px" }}>
            <LoadingIcons.TailSpin stroke="#2859df" strokeWidth={3} width={32} height={32} />
          </div>
        ) : (
          <div className={Styles.groupsContainer}>
            {groups.map((group, idx) => (
              <React.Fragment key={group.id}>
                {idx > 0 && <div className={Styles.orDivider}>OR</div>}
                <ConditionGroupItem
                  group={group}
                  index={idx}
                  onChange={(g) => handleGroupChange(idx, g)}
                  onRemove={() => handleRemoveGroup(idx)}
                  propertyOptions={propertyOptions}
                  errors={errors.groups?.[group.id]}
                  onErrorClear={(conditionIndex) => {
                    const newErrors = { ...errors };
                    if (newErrors.groups?.[group.id]) {
                      delete newErrors.groups[group.id][conditionIndex];
                      if (Object.keys(newErrors.groups[group.id]).length === 0) {
                        delete newErrors.groups[group.id];
                      }
                      if (Object.keys(newErrors.groups || {}).length === 0) {
                        delete newErrors.groups;
                      }
                    }
                    setErrors(newErrors);
                  }}
                />
              </React.Fragment>
            ))}
          </div>
        )}

        <button className={Styles.addGroupButton} onClick={handleAddGroup} style={{ marginTop: 8 }}>
          <Plus size={16} /> Add Logic Group
        </button>
      </div>
    </Drawer>
  );
};

export default CreateEditSegment;
