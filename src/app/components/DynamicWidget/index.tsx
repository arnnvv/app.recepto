import React, { useRef, useState } from "react";
import { Calendar, ArrowRight, HelpCircle } from "lucide-react";
import { FilterField, SearchableSelectOption } from "@/types/persona-filters";
import SearchableSelect from "@components/SearchableSelect";
import TagInput from "@components/TagInput";
import RangeInput from "@components/RangeInput";
import CsvUploadModal from "@components/CsvUploadModal";
import Tooltip from "@components/Tooltip";
import { getQuickOptionsForWidget } from "@utils/widgetQuickOptions";
import Styles from "./index.module.scss";

interface DynamicWidgetProps {
  field: FilterField;
  value: unknown;
  onChange: (key: string, value: unknown) => void;
  className?: string;
  showLabel?: boolean;
  tagInputMode?: "default" | "linkedin" | "website";
  tagInputPlaceholder?: string;
  tagsFileHint?: string;
}

const isValidLinkedInUrl = (url: string): boolean => {
  if (!url || !url.trim()) return false;

  const trimmed = url.trim();
  const lower = trimmed.toLowerCase();

  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return false;
  }

  if (!lower.includes("linkedin.com/")) {
    return false;
  }

  try {
    const urlObj = new URL(trimmed);
    const hostname = urlObj.hostname.toLowerCase();

    if (hostname !== "www.linkedin.com" && hostname !== "linkedin.com") {
      return false;
    }

    const pathname = urlObj.pathname.toLowerCase();
    if (!pathname.startsWith("/in/") && !pathname.startsWith("/company/")) {
      return false;
    }

    const pathParts = pathname.split("/").filter(Boolean);
    if (pathParts.length < 2 || !pathParts[1]) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
};

const extractLinkedInUrlFromLine = (line: string): string | null => {
  const trimmed = line.trim();
  if (isValidLinkedInUrl(trimmed)) {
    return trimmed;
  }

  const linkedInPattern = /https?:\/\/(www\.)?linkedin\.com\/(in|company)\/[^\s,?&#]+/gi;
  const matches = line.match(linkedInPattern);
  if (matches && matches.length > 0) {
    const extracted = matches[0].trim();
    if (isValidLinkedInUrl(extracted)) {
      return extracted;
    }
  }

  return null;
};

const normalizeWebsiteDomain = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const websiteUrl = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    const hostname = websiteUrl.hostname.toLowerCase().replace(/^www\./, "");

    if (!hostname.includes(".") || hostname.includes("linkedin.com")) {
      return null;
    }

    return hostname;
  } catch {
    return null;
  }
};

const extractWebsiteDomainFromLine = (line: string): string | null => {
  const normalizedDomain = normalizeWebsiteDomain(line);
  if (normalizedDomain) {
    return normalizedDomain;
  }

  const urlMatch = line.match(/https?:\/\/[^\s,]+/i);
  if (urlMatch && urlMatch[0]) {
    const extractedUrlDomain = normalizeWebsiteDomain(urlMatch[0]);
    if (extractedUrlDomain) {
      return extractedUrlDomain;
    }
  }

  const domainMatch = line.match(
    /(?:^|[\s,;])((?:www\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+)(?:[\/\s,;]|$)/i
  );
  if (domainMatch && domainMatch[1]) {
    return normalizeWebsiteDomain(domainMatch[1]);
  }

  return null;
};

const normalizeWebsiteTags = (tags: string[]): string[] => {
  return Array.from(
    new Set(tags.map((tag) => normalizeWebsiteDomain(tag)).filter((tag): tag is string => tag !== null))
  );
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

const isStringRecord = (value: unknown): value is Record<string, string> => {
  return isRecord(value) && Object.values(value).every((recordValue) => typeof recordValue === "string");
};

const DynamicWidget: React.FC<DynamicWidgetProps> = ({
  field,
  value,
  onChange,
  className = "",
  showLabel = true,
  tagInputMode = "default",
  tagInputPlaceholder,
  tagsFileHint,
}) => {
  const [selectedCount, setSelectedCount] = useState(0);
  const { id, widget_type, title, description, widget_parameters, parameters_type } = field;

  // Use field ID as the unique state key to avoid conflicts between fields with same parameter keys
  const stateKey = id;
  const [showCsvUploadModal, setShowCsvUploadModal] = useState(false);
  const isWebsiteTagMode = tagInputMode === "website";
  const isLinkedInTagMode =
    tagInputMode === "linkedin" ||
    (tagInputMode === "default" &&
      (field.key === "person.contacts.url" ||
        field.key === "organization.contacts.url" ||
        (field.id ?? "").toLowerCase().includes("linkedin")));
  const resolvedTagsFileHint =
    tagsFileHint ??
    (isWebsiteTagMode
      ? "Upload a CSV with one website per line, or add websites manually below."
      : "Upload a CSV with one LinkedIn URL per line, or add URLs manually below.");

  // Helper to normalize options to SearchableSelectOption format
  const normalizeOptions = (options: string[] | SearchableSelectOption[]): SearchableSelectOption[] => {
    if (!options || options.length === 0) return [];

    if (typeof options[0] === "string") {
      return (options as string[]).map((opt, idx) => ({
        id: `${idx}`,
        label: opt,
        value: opt,
      }));
    }

    return options as SearchableSelectOption[];
  };

  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentValueForKey = (stateKeyValue: string) => {
    if (!isRecord(value)) {
      return undefined;
    }

    return value[stateKeyValue];
  };

  const getWidgetParameterString = (key: string): string | undefined => {
    const parameterValue = widget_parameters[key];
    return typeof parameterValue === "string" ? parameterValue : undefined;
  };

  const getInputValue = (inputValue: unknown): string | number => {
    return typeof inputValue === "string" || typeof inputValue === "number" ? inputValue : "";
  };

  const getCheckboxValue = (inputValue: unknown): boolean => {
    return typeof inputValue === "boolean" ? inputValue : false;
  };

  const getStringArrayValue = (inputValue: unknown): string[] => {
    return Array.isArray(inputValue) ? inputValue.filter((item): item is string => typeof item === "string") : [];
  };

  const getRecordInputValue = (inputValue: unknown): Record<string, unknown> => {
    return isRecord(inputValue) ? inputValue : {};
  };

  const getRecordFieldValue = (inputValue: Record<string, unknown>, key: string): string => {
    const fieldValue = inputValue[key];
    return typeof fieldValue === "string" || typeof fieldValue === "number" ? String(fieldValue) : "";
  };

  const normalizeTagValues = (tags: string[]): string[] => {
    if (isWebsiteTagMode) {
      return normalizeWebsiteTags(tags);
    }

    return Array.from(new Set(tags));
  };

  const handleTagValuesChange = (stateKeyValue: string, tags: string[]) => {
    onChange(stateKeyValue, normalizeTagValues(tags));
  };

  const mergeTagsFromCsv = (stateKeyValue: string, newTags: string[]) => {
    const currentTags = currentValueForKey(stateKeyValue);
    const existingTags = Array.isArray(currentTags)
      ? currentTags.filter((tag): tag is string => typeof tag === "string")
      : [];
    const merged = normalizeTagValues([...existingTags, ...newTags]);
    onChange(stateKeyValue, merged);
  };

  const handleTagsFileUpload = (fileOrEvent: File | React.ChangeEvent<HTMLInputElement>) => {
    // Handle both File object and event
    let file: File | null = null;
    let inputElement: HTMLInputElement | null = null;

    if (fileOrEvent instanceof File) {
      file = fileOrEvent;
    } else {
      file = fileOrEvent.target.files?.[0] || null;
      inputElement = fileOrEvent.target as HTMLInputElement;
    }

    if (!file) {
      return;
    }

    // Reset error on new upload
    setUploadError(null);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      const errorMsg = isWebsiteTagMode
        ? "Please upload a .csv file with one website per line."
        : "Please upload a .csv file with one LinkedIn URL per line.";
      setUploadError(errorMsg);
      if (inputElement) {
        inputElement.value = "";
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = (reader.result as string) || "";
        const lines = text.split(/\r?\n/).map((line) => line.trim());

        const nonEmptyLines = lines.filter((line) => line.length > 0);

        const MAX_ROWS = 5000;
        if (nonEmptyLines.length > MAX_ROWS) {
          const errorMsg = `CSV has more than ${MAX_ROWS} rows. Please upload a smaller file.`;
          setUploadError(errorMsg);
          if (inputElement) {
            inputElement.value = "";
          }
          return;
        }

        const validValues: string[] = [];
        let invalidCount = 0;

        nonEmptyLines.forEach((line) => {
          const extractedValue = isWebsiteTagMode
            ? extractWebsiteDomainFromLine(line)
            : extractLinkedInUrlFromLine(line);
          if (extractedValue) {
            validValues.push(extractedValue);
          } else {
            invalidCount += 1;
          }
        });

        if (validValues.length === 0) {
          const errorMsg = isWebsiteTagMode
            ? "No valid websites found in CSV. Ensure one website per line."
            : "No valid LinkedIn URLs found in CSV. Ensure one LinkedIn URL per line.";
          setUploadError(errorMsg);
          if (inputElement) {
            inputElement.value = "";
          }
          return;
        }

        mergeTagsFromCsv(stateKey, validValues);

        if (invalidCount > 0) {
          const warningMsg = isWebsiteTagMode
            ? `${invalidCount} row${invalidCount > 1 ? "s were" : " was"} skipped because they did not contain a valid website.`
            : `${invalidCount} row${invalidCount > 1 ? "s were" : " was"} skipped because they were not valid LinkedIn URLs.`;
          setUploadError(warningMsg);
        } else {
          setUploadError(null);
        }
      } catch (_err) {
        setUploadError("Failed to read CSV file. Please try again with a valid CSV.");
      } finally {
        // Allow re-uploading the same file
        if (inputElement) {
          inputElement.value = "";
        }
      }
    };

    reader.onerror = () => {
      setUploadError("Failed to read CSV file. Please try again with a valid CSV.");
      if (inputElement) {
        inputElement.value = "";
      }
    };

    reader.readAsText(file);
  };

  // Render different widget types
  const renderWidget = () => {
    const currentValue = currentValueForKey(stateKey);

    switch (widget_type) {
      case "text":
        return (
          <input
            type="text"
            className={Styles.dynamicWidgetInput}
            value={getInputValue(currentValue)}
            onChange={(e) => onChange(stateKey, e.target.value)}
            placeholder={parameters_type[0]?.hint || ""}
          />
        );

      case "number":
        return (
          <input
            type="number"
            className={Styles.dynamicWidgetInput}
            value={getInputValue(currentValue)}
            onChange={(e) => onChange(stateKey, e.target.value)}
            placeholder={parameters_type[0]?.hint || ""}
            min={widget_parameters.min}
            max={widget_parameters.max}
          />
        );

      case "checkbox":
      case "check":
        return (
          <label className={Styles.dynamicWidgetCheckbox}>
            <input
              type="checkbox"
              checked={getCheckboxValue(currentValue)}
              onChange={(e) => onChange(stateKey, e.target.checked)}
            />
            <span>{title}</span>
          </label>
        );

      case "checklist": {
        // Try to extract options from multiple possible locations
        let options: Array<{ id: string; label: string; value: string }> = [];

        // First try: parameters_type where key === "options"
        const optionsParam = parameters_type.find((p) => p.key === "options");

        if (optionsParam?.options) {
          options = optionsParam.options.map((opt, idx) => ({
            id: opt.value || `${idx}`,
            label: opt.label,
            value: opt.value,
          }));
        }

        // Second try: widget_parameters.options
        if (options.length === 0 && widget_parameters.options) {
          if (Array.isArray(widget_parameters.options)) {
            options = widget_parameters.options.map((opt, idx) => {
              if (typeof opt === "string") {
                return { id: `${idx}`, label: opt, value: opt };
              } else {
                return { id: opt.value || `${idx}`, label: opt.label, value: opt.value };
              }
            });
          }
        }

        // Third try: look for any parameter with options
        if (options.length === 0) {
          for (const param of parameters_type) {
            if (param.options && Array.isArray(param.options)) {
              options = param.options.map((opt, idx) => ({
                id: opt.value || `${idx}`,
                label: opt.label,
                value: opt.value,
              }));
              break;
            }
          }
        }

        // Handle multi-select with checkboxes
        const selectedValues = getStringArrayValue(currentValue);

        const handleChecklistToggle = (optionValue: string) => {
          const newSelected = selectedValues.includes(optionValue)
            ? selectedValues.filter((val: string) => val !== optionValue)
            : [...selectedValues, optionValue];
          onChange(stateKey, newSelected);
        };

        if (options.length === 0) {
          return <div className={Styles.dynamicWidgetError}>No options available for checklist.</div>;
        }

        return (
          <div className={Styles.dynamicWidgetChecklistGroup}>
            {options.map((option) => (
              <label key={option.id} className={Styles.dynamicWidgetChecklistLabel}>
                <input
                  type="checkbox"
                  value={option.value}
                  checked={selectedValues.includes(option.value)}
                  onChange={() => handleChecklistToggle(option.value)}
                  className={Styles.dynamicWidgetChecklistInput}
                />
                <span className={Styles.dynamicWidgetChecklistText}>{option.label}</span>
              </label>
            ))}
          </div>
        );
      }

      case "single_select": {
        // Extract options from parameters_type where key === "options"
        const optionsParam = parameters_type.find((p) => p.key === "options");
        let options: SearchableSelectOption[] = [];

        if (optionsParam?.options) {
          options = optionsParam.options.map((opt: any, idx: number) => ({
            id: opt.value || `${idx}`,
            label: opt.label,
            value: opt.value,
          }));
        } else {
          options = normalizeOptions(widget_parameters.options || []);
        }

        // SearchableSelect expects an array for selected value
        const selected = typeof currentValue === "string" ? [currentValue] : [];
        return (
          <SearchableSelect
            options={options}
            selected={selected}
            onSelectionChange={(selectedVal) => onChange(stateKey, selectedVal[0] || "")}
            searchPlaceholder={
              getWidgetParameterString("search_hint") || parameters_type[0]?.hint || "Select option..."
            }
            multiple={false}
            onSelectionChangeCount={(selectedCount) => setSelectedCount(selectedCount)}
            showSelectAll={false}
            description={description}
          />
        );
      }

      case "multi_select": {
        // Extract options from parameters_type where key === "options"
        const optionsParam = parameters_type.find((p) => p.key === "options");
        const hasPresetOptions = optionsParam?.options && optionsParam.options.length > 0;

        // Map options to include id field for SearchableSelectOption compatibility
        // Check if options are grouped (have nested options property)
        const options = hasPresetOptions
          ? (optionsParam.options || []).map((opt: any, idx) => {
              // Check if this is a grouped option (has nested options)
              if (opt.options && Array.isArray(opt.options)) {
                return {
                  id: opt.value || `group-${idx}`,
                  label: opt.label,
                  value: opt.value,
                  options: opt.options.map((nestedOpt: any, nestedIdx: number) => ({
                    id: nestedOpt.value || `${idx}-${nestedIdx}`,
                    label: nestedOpt.label,
                    value: nestedOpt.value,
                  })),
                };
              }

              // Flat option
              return {
                id: opt.value || `${idx}`,
                label: opt.label,
                value: opt.value,
              };
            })
          : [];

        // If no preset options, this might be a user-input multi-select (like industries search)
        if (!hasPresetOptions) {
          const tagInputValue = Array.isArray(currentValue)
            ? currentValue.filter((tag): tag is string => typeof tag === "string")
            : [];
          // Use TagInput for user-defined multi-select options
          return (
            <TagInput
              tags={tagInputValue}
              onTagsChange={(tags) => onChange(stateKey, tags)}
              placeholder={getWidgetParameterString("search_hint") || parameters_type[0]?.hint || "Enter values..."}
            />
          );
        }

        const reverseMapping = isStringRecord(widget_parameters.reverse_mapping)
          ? widget_parameters.reverse_mapping
          : null;
        const selectedValues = getStringArrayValue(currentValue);

        return (
          <SearchableSelect
            options={options}
            selected={selectedValues}
            onSelectionChange={(selected) => onChange(stateKey, selected)}
            searchPlaceholder={getWidgetParameterString("search_hint") || parameters_type[0]?.hint || "Search..."}
            multiple={true}
            onSelectionChangeCount={(selectedCount) => setSelectedCount(selectedCount)}
            reverseMapping={reverseMapping}
            showSelectAll={true}
            description={description}
          />
        );
      }

      case "tag_input":
      case "tags": {
        const tagValue = Array.isArray(currentValue)
          ? normalizeTagValues(currentValue.filter((tag): tag is string => typeof tag === "string"))
          : [];
        return (
          <TagInput
            tags={tagValue}
            onTagsChange={(tags) => handleTagValuesChange(stateKey, tags)}
            placeholder={
              tagInputPlaceholder ||
              (isWebsiteTagMode ? "Enter company websites..." : parameters_type[0]?.hint || "Enter values...")
            }
            validationMode={isWebsiteTagMode ? "website" : isLinkedInTagMode ? "linkedin" : "none"}
            validateLinkedInUrl={isLinkedInTagMode}
          />
        );
      }

      case "tags_file": {
        const tagsValue = Array.isArray(currentValue)
          ? normalizeTagValues(currentValue.filter((tag): tag is string => typeof tag === "string"))
          : [];
        const csvModalTitle = isWebsiteTagMode
          ? "Import Company Websites From a CSV File"
          : "Import LinkedIn URLs From a CSV File";
        const csvModalDescription = isWebsiteTagMode
          ? "Make sure your CSV file matches the required format. We will keep only the root domain for each website."
          : "Make sure your CSV file matches the required format.";
        const csvModalInstructions = isWebsiteTagMode
          ? [
              "One website per line (no headers needed)",
              { text: "Full URLs are supported, but only the root domain is stored, e.g. ", code: "recepto.ai" },
              { text: "Example: ", code: "https://recepto.ai/about?ref=1 -> recepto.ai" },
              "Maximum 5,000 websites per file",
              "Empty lines will be automatically skipped",
            ]
          : [
              "One LinkedIn URL per line (no headers needed)",
              { text: "URLs must start with ", code: "https://www.linkedin.com/" },
              { text: " or contain ", code: "linkedin.com/" },
              "Maximum 5,000 URLs per file",
              "Empty lines will be automatically skipped",
            ];

        const handleCsvModalFileSelect = (file: File) => {
          // Pass the file directly to handleTagsFileUpload (now accepts File or Event)
          handleTagsFileUpload(file);
          setShowCsvUploadModal(false);
        };

        return (
          <>
            <div className={Styles.dynamicWidgetTagsFile}>
              <div className={Styles.dynamicWidgetTagsFileHeader}>
                {resolvedTagsFileHint ? (
                  <span className={Styles.dynamicWidgetTagsFileHint}>{resolvedTagsFileHint}</span>
                ) : null}
                <button
                  type="button"
                  className={Styles.dynamicWidgetTagsFileUploadButton}
                  onClick={() => setShowCsvUploadModal(true)}
                >
                  Upload CSV
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className={Styles.dynamicWidgetTagsFileInput}
                onChange={handleTagsFileUpload}
              />

              {uploadError && <div className={Styles.dynamicWidgetTagsFileError}>{uploadError}</div>}

              <TagInput
                tags={tagsValue}
                onTagsChange={(tags) => handleTagValuesChange(stateKey, tags)}
                placeholder={
                  tagInputPlaceholder ||
                  (isWebsiteTagMode
                    ? "Paste or type company websites..."
                    : parameters_type[0]?.hint || "Paste or type LinkedIn URLs...")
                }
                validationMode={isWebsiteTagMode ? "website" : isLinkedInTagMode ? "linkedin" : "none"}
                validateLinkedInUrl={isLinkedInTagMode}
              />
            </div>

            <CsvUploadModal
              isOpen={showCsvUploadModal}
              onClose={() => setShowCsvUploadModal(false)}
              onFileSelect={handleCsvModalFileSelect}
              title={csvModalTitle}
              description={csvModalDescription}
              instructions={csvModalInstructions}
            />
          </>
        );
      }

      case "range": {
        // Range expects two parameter keys: min/max or lower_limit/upper_limit, etc.
        const minParam = parameters_type.find(
          (p) => p.key.includes("min") || p.key === "min" || p.key.includes("lower") || p.key.includes("min_date")
        );
        const maxParam = parameters_type.find(
          (p) => p.key.includes("max") || p.key === "max" || p.key.includes("upper") || p.key.includes("max_date")
        );

        if (!minParam || !maxParam) {
          console.warn(`Range widget missing min/max parameters for field: ${field.id}`, parameters_type);
          return null;
        }

        // Store range values as an object: { minKey: value, maxKey: value }
        const rangeValue = getRecordInputValue(currentValue);

        // Check if this is a date range (based on widget_parameters or parameter type)
        const isDateRange =
          widget_parameters.min_date ||
          widget_parameters.max_date ||
          minParam.key.includes("date") ||
          maxParam.key.includes("date");

        if (isDateRange) {
          // Render as date inputs with improved UI
          const minInputId = `${stateKey}-${minParam.key}`;
          const maxInputId = `${stateKey}-${maxParam.key}`;

          return (
            <div className={Styles.dynamicWidgetDateRange}>
              <div className={Styles.dynamicWidgetDateRangeInputWrapper}>
                <label htmlFor={minInputId} className={Styles.dynamicWidgetDateRangeLabel}>
                  <Calendar size={14} />
                  {minParam.hint || "Start Date"}
                </label>
                <input
                  id={minInputId}
                  type="date"
                  className={Styles.dynamicWidgetDateRangeInput}
                  value={getRecordFieldValue(rangeValue, minParam.key)}
                  onChange={(e) => onChange(stateKey, { ...rangeValue, [minParam.key]: e.target.value })}
                />
              </div>

              <div className={Styles.dynamicWidgetDateRangeSeparator}>
                <ArrowRight size={16} />
              </div>

              <div className={Styles.dynamicWidgetDateRangeInputWrapper}>
                <label htmlFor={maxInputId} className={Styles.dynamicWidgetDateRangeLabel}>
                  <Calendar size={14} />
                  {maxParam.hint || "End Date"}
                </label>
                <input
                  id={maxInputId}
                  type="date"
                  className={Styles.dynamicWidgetDateRangeInput}
                  value={getRecordFieldValue(rangeValue, maxParam.key)}
                  onChange={(e) => onChange(stateKey, { ...rangeValue, [maxParam.key]: e.target.value })}
                />
              </div>
            </div>
          );
        }

        const quickOptions = getQuickOptionsForWidget(field.id);
        const hasQuickOptions = quickOptions && quickOptions.length > 0;

        // Check if current value matches any quick option
        const matchingQuickOption = hasQuickOptions
          ? quickOptions.find(
              (opt) =>
                getRecordFieldValue(rangeValue, minParam.key) === opt.min &&
                getRecordFieldValue(rangeValue, maxParam.key) === opt.max
            )
          : undefined;

        // Show inputs if either there are no quick options, OR the user has selected custom values
        // If there's no value at all, we show the quick options and hide inputs (unless they click "Custom")
        const [showCustomInputs, setShowCustomInputs] = useState(
          !hasQuickOptions || (rangeValue[minParam.key] !== undefined && !matchingQuickOption)
        );

        return (
          <>
            {hasQuickOptions && (
              <div className={Styles.dynamicWidgetQuickOptions}>
                {quickOptions.map((opt) => {
                  const isActive =
                    getRecordFieldValue(rangeValue, minParam.key) === opt.min &&
                    getRecordFieldValue(rangeValue, maxParam.key) === opt.max;
                  const chipClassName = [
                    Styles.dynamicWidgetQuickOptionChip,
                    isActive && Styles.dynamicWidgetQuickOptionChipSelected,
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      className={chipClassName}
                      onClick={() => {
                        onChange(stateKey, {
                          [minParam.key]: opt.min,
                          [maxParam.key]: opt.max,
                        });
                        setShowCustomInputs(false);
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={[
                    Styles.dynamicWidgetQuickOptionChip,
                    showCustomInputs &&
                      !matchingQuickOption &&
                      rangeValue[minParam.key] !== undefined &&
                      Styles.dynamicWidgetQuickOptionChipSelected,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => setShowCustomInputs(true)}
                >
                  Custom
                </button>
              </div>
            )}

            {(!hasQuickOptions || showCustomInputs) && (
              <div className={hasQuickOptions ? Styles.dynamicWidgetCustomRangeContainer : ""}>
                <RangeInput
                  minValue={getRecordFieldValue(rangeValue, minParam.key)}
                  maxValue={getRecordFieldValue(rangeValue, maxParam.key)}
                  onMinChange={(val) => {
                    onChange(stateKey, { ...rangeValue, [minParam.key]: val });
                  }}
                  onMaxChange={(val) => {
                    onChange(stateKey, { ...rangeValue, [maxParam.key]: val });
                  }}
                  minPlaceholder={minParam.hint || "Min"}
                  maxPlaceholder={maxParam.hint || "Max"}
                  type={minParam.type === "int" ? "number" : "text"}
                />
              </div>
            )}
          </>
        );
      }

      case "date":
        return (
          <input
            type="date"
            className={Styles.dynamicWidgetInput}
            value={getInputValue(currentValue)}
            onChange={(e) => onChange(stateKey, e.target.value)}
          />
        );

      case "date_range": {
        // Date range expects two parameter keys: start and end (or similar)
        const startParam = parameters_type.find((p) => p.key.includes("start") || p.key.includes("from"));
        const endParam = parameters_type.find((p) => p.key.includes("end") || p.key.includes("to"));

        if (!startParam || !endParam) {
          console.warn(`Date range widget missing start/end parameters for field: ${field.id}`);
          return null;
        }

        const dateRangeValue = getRecordInputValue(currentValue);
        const startInputId = `${stateKey}-${startParam.key}`;
        const endInputId = `${stateKey}-${endParam.key}`;

        return (
          <div className={Styles.dynamicWidgetDateRange}>
            <div className={Styles.dynamicWidgetDateRangeInputWrapper}>
              <label htmlFor={startInputId} className={Styles.dynamicWidgetDateRangeLabel}>
                <Calendar size={14} />
                {startParam.hint || "Start Date"}
              </label>
              <input
                id={startInputId}
                type="date"
                className={Styles.dynamicWidgetDateRangeInput}
                value={getRecordFieldValue(dateRangeValue, startParam.key)}
                onChange={(e) => onChange(stateKey, { ...dateRangeValue, [startParam.key]: e.target.value })}
              />
            </div>

            <div className={Styles.dynamicWidgetDateRangeSeparator}>
              <ArrowRight size={16} />
            </div>

            <div className={Styles.dynamicWidgetDateRangeInputWrapper}>
              <label htmlFor={endInputId} className={Styles.dynamicWidgetDateRangeLabel}>
                <Calendar size={14} />
                {endParam.hint || "End Date"}
              </label>
              <input
                id={endInputId}
                type="date"
                className={Styles.dynamicWidgetDateRangeInput}
                value={getRecordFieldValue(dateRangeValue, endParam.key)}
                onChange={(e) => onChange(stateKey, { ...dateRangeValue, [endParam.key]: e.target.value })}
              />
            </div>
          </div>
        );
      }

      default:
        console.warn(`Unknown widget type: ${widget_type} for field: ${field.id}`);
        return <div className={Styles.dynamicWidgetError}>Unsupported widget type: {widget_type}</div>;
    }
  };
  // Check if any parameter is required
  const isRequired = field.parameters_type?.some((p) => p.is_required === true) || false;

  // Don't show title/label for checkbox (it's inline) or when explicitly disabled
  const shouldShowLabel = showLabel && widget_type !== "checkbox";
  const hasSelections = selectedCount > 0;

  return (
    <div className={`${Styles.dynamicWidget} ${className}`}>
      {shouldShowLabel && title && (
        <label className={Styles.dynamicWidgetLabel}>
          <span className={Styles.dynamicWidgetLabelText}>{title}</span>
          {description && (
            <Tooltip content={description}>
              <HelpCircle size={14} className={Styles.dynamicWidgetInfoIcon} />
            </Tooltip>
          )}
          {isRequired && <span className={Styles.dynamicWidgetRequired}>*</span>}
          {hasSelections && <span className={Styles.dynamicWidgetSelectedCount}>{selectedCount} selected</span>}
        </label>
      )}
      {renderWidget()}
    </div>
  );
};

export default DynamicWidget;
