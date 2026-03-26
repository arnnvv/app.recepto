import React from "react";
import { CheckCircle2, Users, Pencil } from "lucide-react";
import { Persona } from "@services/api";
import { FilterField } from "@/types/persona-filters";
import styles from "./index.module.scss";
import { useNavigate } from "react-router-dom";

type PersonaSuccessScreenProps = {
  persona: Persona;
  availableFilters?: FilterField[];
  onEdit: () => void;
  onClose: () => void;
  onCreateAnother: () => void;
  onSuccess?: (persona: Persona) => void;
};

// Helper to format filter value for display in a generic, backend-agnostic way
const formatFilterValue = (filter: any, availableFilters: FilterField[] = []): string[] => {
  if (!filter || !Array.isArray(filter.parameters) || filter.parameters.length === 0) {
    return [];
  }

  // Get widget_type from filter or availableFilters
  let widget_type = filter.widget_type;
  if (!widget_type) {
    const filterField = availableFilters.find((af) => af.id === filter.id);
    widget_type = filterField?.widget_type;
  }

  // Handle range filters (e.g., company size with min/max)
  if (widget_type === "range" || widget_type === "date_range") {
    const paramObj: Record<string, any> = {};
    filter.parameters.forEach((p: any) => {
      if (p?.value !== null && p?.value !== undefined && p?.value !== "") {
        paramObj[p.key] = p.value;
      }
    });

    const minKey = Object.keys(paramObj).find(
      (k) => k.includes("min") || k.includes("lower") || k.includes("start") || k.includes("from")
    );
    const maxKey = Object.keys(paramObj).find(
      (k) => k.includes("max") || k.includes("upper") || k.includes("end") || k.includes("to")
    );

    if (minKey || maxKey) {
      const minVal = minKey ? paramObj[minKey] : null;
      const maxVal = maxKey ? paramObj[maxKey] : null;

      // Format dates nicely if it's a date range
      if (widget_type === "date_range" || minKey?.includes("date") || maxKey?.includes("date")) {
        const formatDate = (dateStr: string | null) => {
          if (!dateStr) return "";
          const date = new Date(dateStr);
          return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        };
        if (minVal && maxVal) {
          return [`${formatDate(minVal)} → ${formatDate(maxVal)}`];
        }
        if (minVal) return [`From ${formatDate(minVal)}`];
        if (maxVal) return [`Until ${formatDate(maxVal)}`];
      }

      // Format numeric ranges
      if (minVal !== null && maxVal !== null) {
        return [`${minVal} – ${maxVal}`];
      }
      if (minVal !== null) {
        return [`${minVal}+`];
      }
      if (maxVal !== null) {
        return [`Up to ${maxVal}`];
      }
    }
  }

  // Prefer parameters that have a non-empty value
  const paramWithValue = filter.parameters.find((p: any) => {
    const value = p?.value;
    if (value === null || value === undefined || value === "") return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  });

  if (!paramWithValue) return [];

  const { value } = paramWithValue;

  if (Array.isArray(value)) {
    return value.map((v: any) => String(v));
  }

  // If backend sends comma-separated string, split it
  if (typeof value === "string" && value.includes(",")) {
    return value
      .split(",")
      .map((v: string) => v.trim())
      .filter(Boolean);
  }

  return [String(value)];
};

const PersonaSuccessScreen: React.FC<PersonaSuccessScreenProps> = ({
  persona,
  availableFilters = [],
  onEdit,
  onClose,
  onCreateAnother,
  onSuccess,
}) => {
  const navigate = useNavigate();

  // Process all filters with values - show each filter individually
  const filterGroups = React.useMemo(() => {
    // Helper to get filter title from persona filter or availableFilters
    const getFilterTitle = (filter: any): string => {
      if (filter?.title) return filter.title;
      const filterField = availableFilters.find((af) => af.id === filter.id);
      return filterField?.title ?? "";
    };

    // Process all filters that have values
    const groups: Array<{
      label: string;
      filters: Array<{ filter: any; filterField?: FilterField; values: string[] }>;
    }> = [];

    persona.filters.forEach((filter) => {
      const values = formatFilterValue(filter, availableFilters);
      if (values.length === 0) return;

      const filterField = availableFilters.find((af) => af.id === filter.id);
      const title = getFilterTitle(filter);

      if (title) {
        groups.push({
          label: title,
          filters: [
            {
              filter,
              filterField,
              values,
            },
          ],
        });
      }
    });

    return groups;
  }, [persona.filters, availableFilters]);

  const handleManagePersonas = () => {
    onClose();
    navigate("/dashboard/configure/personas");
  };

  const handleDone = () => {
    if (onSuccess) {
      onSuccess(persona);
      onClose();
    }
    onClose();
  };

  return (
    <div className={styles.successScreen}>
      {/* Close button */}
      {/* <button className={styles.closeButton} onClick={onClose}>
        <X size={20} />
      </button> */}

      {/* Confetti effect */}
      <div className={styles.confettiContainer}>
        {Array.from({ length: 50 }).map((_, i) => (
          <div
            key={i}
            className={styles.confetti}
            style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 2}s` }}
          />
        ))}
      </div>

      <div className={styles.successLayout}>
        {/* Static header (not scrollable) */}
        <div className={styles.successHeader}>
          <div className={styles.successIcon}>
            <CheckCircle2 size={48} strokeWidth={2} />
          </div>
          <h2 className={styles.successTitle}>Start Prospecting with Your New Persona!</h2>
          <p className={styles.successSubtitle}>
            Use your Persona as a filter to find and convert your ideal customers.
          </p>
        </div>

        {/* Scrollable content */}
        <div className={styles.successContent}>
          <div className={styles.personaDetails}>
            <div className={styles.personaName}>
              <div className={[styles.iconBox, styles.iconBoxBlue].join(" ")}>
                <Users size={18} />
              </div>
              <span>{persona.name}</span>
            </div>

            <div className={styles.personaAttributes}>
              {filterGroups.map((group, idx) => {
                const values = group.filters[0]?.values || [];

                return (
                  <div key={idx} className={styles.attributeGroup}>
                    <div className={styles.attributeLabel}>{group.label}:</div>
                    <div className={styles.attributeValues}>
                      {values.map((value, vIdx) => (
                        <span key={vIdx} className={styles.attributeBadge}>
                          {value}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <button className={styles.editLink} onClick={onEdit}>
              <Pencil size={14} />
              Edit
            </button>
          </div>
        </div>

        {/* Action buttons (fixed within the modal, not scrollable with content) */}
        <div className={styles.successActions}>
          <button className={styles.managePersonasLink} onClick={handleManagePersonas}>
            Manage Personas
          </button>
          <div className={styles.actionButtons}>
            <button className={styles.createAnotherButton} onClick={onCreateAnother}>
              Create Another
            </button>
            <button className={styles.doneButton} onClick={handleDone}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonaSuccessScreen;
