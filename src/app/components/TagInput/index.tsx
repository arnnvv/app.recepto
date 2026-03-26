import React, { useState, KeyboardEvent, useMemo, useEffect, useRef, startTransition } from "react";
import { X, Plus, Undo2, Loader2, HelpCircle } from "lucide-react";
import Tooltip from "@components/Tooltip";
import Styles from "./index.module.scss";

const TAG_BATCH_SIZE = 100;

interface TagInputProps {
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  placeholder?: string;
  label?: string;
  description?: string;
  className?: string;
  separator?: string[];
  validateLinkedInUrl?: boolean; // New prop to enable LinkedIn URL validation
  validationMode?: "none" | "linkedin" | "website";
  tagBatchSize?: number; // Tags to render per batch when scrolling (default 100)
}

const TagInput: React.FC<TagInputProps> = ({
  tags,
  onTagsChange,
  placeholder = "Enter tags...",
  label,
  description,
  className = "",
  separator = [",", "Enter"],
  validateLinkedInUrl = false,
  validationMode,
  tagBatchSize = TAG_BATCH_SIZE,
}) => {
  const [inputValue, setInputValue] = useState<string>("");
  const [showUndo, setShowUndo] = useState(false);
  const [visibleTagCount, setVisibleTagCount] = useState(tagBatchSize);
  const [isLoadingMoreTags, setIsLoadingMoreTags] = useState(false);
  const previousTagsRef = useRef<string[]>([]);
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const tagsLoadMoreRef = useRef<HTMLDivElement>(null);
  const tagsContainerRef = useRef<HTMLDivElement>(null);
  const lastManualLoadRef = useRef<number>(0);
  const effectiveValidationMode = validationMode ?? (validateLinkedInUrl ? "linkedin" : "none");

  // LinkedIn URL validation function - strict validation
  const isValidLinkedInUrl = (url: string): boolean => {
    if (!url || !url.trim()) return false;

    const trimmed = url.trim();
    const lower = trimmed.toLowerCase();

    // Must start with http:// or https://
    if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
      return false;
    }

    // Must contain linkedin.com/ (with trailing slash)
    if (!lower.includes("linkedin.com/")) {
      return false;
    }

    // Must have a valid path after linkedin.com/
    // Valid patterns: /in/username, /company/companyname, etc.
    try {
      const urlObj = new URL(trimmed);
      const hostname = urlObj.hostname.toLowerCase();

      // Hostname must be exactly www.linkedin.com or linkedin.com
      if (hostname !== "www.linkedin.com" && hostname !== "linkedin.com") {
        return false;
      }

      // Pathname must start with /in/ or /company/
      const pathname = urlObj.pathname.toLowerCase();
      if (!pathname.startsWith("/in/") && !pathname.startsWith("/company/")) {
        return false;
      }

      // Must have at least one character after /in/ or /company/
      const pathParts = pathname.split("/").filter(Boolean);
      if (pathParts.length < 2 || !pathParts[1]) {
        return false;
      }

      return true;
    } catch {
      // If URL parsing fails, it's not a valid URL
      return false;
    }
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

  const splitInputEntries = (value: string): string[] => {
    return value
      .split(/[,\n\r\t]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  };

  const extractLinkedInCandidate = (input: string): string | null => {
    if (!input || !input.trim()) return null;

    if (isValidLinkedInUrl(input)) {
      return input.trim();
    }

    const linkedInPattern = /https?:\/\/(www\.)?linkedin\.com\/(in|company)\/[^\s,?&#]+/gi;
    const matches = input.match(linkedInPattern);
    if (matches && matches.length > 0) {
      const extracted = matches[0].trim();
      if (isValidLinkedInUrl(extracted)) {
        return extracted;
      }
    }

    return null;
  };

  const getLinkedInErrorMessage = (value: string): string => {
    const normalizedValue = value.trim().toLowerCase();

    if (
      normalizedValue.includes("linkedin.com") &&
      !normalizedValue.startsWith("http://") &&
      !normalizedValue.startsWith("https://")
    ) {
      return "Use the full LinkedIn URL including https://www.linkedin.com/...";
    }

    return "Enter a full LinkedIn profile or company URL, e.g. https://www.linkedin.com/in/name or https://www.linkedin.com/company/acme.";
  };

  const getWebsiteErrorMessage = (value: string): string => {
    if (value.toLowerCase().includes("linkedin.com")) {
      return "Use the LinkedIn field for LinkedIn URLs. This field is for company websites only.";
    }

    return "Enter a valid company website or domain like recepto.ai or https://recepto.ai. We'll save only the root domain.";
  };

  const parsedInputState = useMemo(() => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue) {
      return {
        validTags: [] as string[],
        invalidEntries: [] as string[],
        duplicateCount: 0,
        message: null as string | null,
        severity: null as "error" | "warning" | "info" | null,
      };
    }

    if (effectiveValidationMode === "none") {
      const validTags = trimmedValue
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0 && !tags.includes(tag));

      const duplicateCount = trimmedValue
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0 && tags.includes(tag)).length;

      return {
        validTags,
        invalidEntries: [],
        duplicateCount,
        message: validTags.length === 0 && duplicateCount > 0 ? "This value is already added." : null,
        severity: validTags.length === 0 && duplicateCount > 0 ? ("info" as const) : null,
      };
    }

    const items = splitInputEntries(trimmedValue);
    const validTags: string[] = [];
    const invalidEntries: string[] = [];
    let duplicateCount = 0;

    items.forEach((item) => {
      const normalizedValue =
        effectiveValidationMode === "linkedin" ? extractLinkedInCandidate(item) : normalizeWebsiteDomain(item);

      if (!normalizedValue) {
        invalidEntries.push(item);
        return;
      }

      if (tags.includes(normalizedValue) || validTags.includes(normalizedValue)) {
        duplicateCount += 1;
        return;
      }

      validTags.push(normalizedValue);
    });

    let message: string | null = null;
    let severity: "error" | "warning" | "info" | null = null;

    if (validTags.length === 0 && invalidEntries.length === 1 && duplicateCount === 0) {
      message =
        effectiveValidationMode === "linkedin"
          ? getLinkedInErrorMessage(invalidEntries[0])
          : getWebsiteErrorMessage(invalidEntries[0]);
      severity = "error";
    } else if (validTags.length === 0 && invalidEntries.length > 1 && duplicateCount === 0) {
      message =
        effectiveValidationMode === "linkedin"
          ? `${invalidEntries.length} entries need full LinkedIn profile or company URLs.`
          : `${invalidEntries.length} entries need valid company websites or domains.`;
      severity = "error";
    } else if (validTags.length === 0 && invalidEntries.length === 0 && duplicateCount > 0) {
      message = duplicateCount === 1 ? "This value is already added." : `${duplicateCount} entries are already added.`;
      severity = "info";
    } else if (validTags.length > 0 && invalidEntries.length > 0) {
      message =
        effectiveValidationMode === "linkedin"
          ? `${invalidEntries.length} invalid LinkedIn entr${invalidEntries.length === 1 ? "y" : "ies"} will be skipped.`
          : `${invalidEntries.length} invalid website entr${invalidEntries.length === 1 ? "y" : "ies"} will be skipped.`;
      severity = "warning";
    } else if (validTags.length > 0 && duplicateCount > 0) {
      message =
        duplicateCount === 1
          ? "1 duplicate entry will be skipped."
          : `${duplicateCount} duplicate entries will be skipped.`;
      severity = "warning";
    }

    return {
      validTags,
      invalidEntries,
      duplicateCount,
      message,
      severity,
    };
  }, [effectiveValidationMode, inputValue, tags]);

  const isCurrentInputValid = useMemo(() => {
    return parsedInputState.validTags.length > 0;
  }, [parsedInputState.validTags.length]);

  // Filter out invalid LinkedIn URLs from existing tags when validation is enabled
  useEffect(() => {
    if (validateLinkedInUrl && tags.length > 0) {
      const validTags = tags.filter((tag) => isValidLinkedInUrl(tag));
      if (validTags.length !== tags.length) {
        // Some tags were invalid, update the tags list
        onTagsChange(validTags);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validateLinkedInUrl]); // Only run when validateLinkedInUrl changes, not on every tag change

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (separator.includes(e.key)) {
      e.preventDefault();
      addTags();
    }
  };

  const addTags = () => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue) return;

    if (effectiveValidationMode !== "none") {
      if (parsedInputState.validTags.length > 0) {
        onTagsChange([...parsedInputState.validTags, ...tags]);
        setInputValue(parsedInputState.invalidEntries.join(", "));
      }
      return;
    }

    // If LinkedIn validation is not enabled, use original behavior
    // Split by comma if multiple values, otherwise use single value
    const newTags = trimmedValue
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => {
        if (!tag.length) return false;
        if (tags.includes(tag)) return false;
        return true;
      });

    if (newTags.length > 0) {
      onTagsChange([...newTags, ...tags]);
      setInputValue("");
    }
  };

  const handleAddClick = () => {
    if (isCurrentInputValid) {
      addTags();
    }
  };

  const removeTag = (tagToRemove: string) => {
    onTagsChange(tags.filter((tag) => tag !== tagToRemove));
  };

  const clearAllTags = () => {
    // Store current tags for undo
    previousTagsRef.current = [...tags];
    onTagsChange([]);
    setShowUndo(true);

    // Clear any existing timeout
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current);
    }

    // Hide undo after 5 seconds
    undoTimeoutRef.current = setTimeout(() => {
      setShowUndo(false);
      previousTagsRef.current = [];
    }, 5000);
  };

  const handleUndo = () => {
    if (previousTagsRef.current.length > 0) {
      onTagsChange(previousTagsRef.current);
      setShowUndo(false);
      previousTagsRef.current = [];

      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
        undoTimeoutRef.current = null;
      }
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
      }
    };
  }, []);

  // Filter tags (valid LinkedIn URLs when validation is enabled)
  const filteredTags = useMemo(() => {
    if (effectiveValidationMode === "linkedin") {
      return tags.filter((tag) => isValidLinkedInUrl(tag));
    }
    return tags;
  }, [tags, effectiveValidationMode]);

  // Tag virtualization: only render a batch, load more on scroll
  const effectiveVisibleCount = Math.min(visibleTagCount, filteredTags.length);
  const visibleTags = useMemo(
    () => filteredTags.slice(0, effectiveVisibleCount),
    [filteredTags, effectiveVisibleCount]
  );
  const hasMoreTags = filteredTags.length > effectiveVisibleCount;
  const remainingTagCount = filteredTags.length - effectiveVisibleCount;

  // Reset visible count when selection shrinks below it
  useEffect(() => {
    if (filteredTags.length < visibleTagCount) {
      setVisibleTagCount(Math.min(tagBatchSize, filteredTags.length));
    }
  }, [filteredTags.length, visibleTagCount, tagBatchSize]);

  // Intersection Observer: load more tags when user scrolls to bottom
  useEffect(() => {
    const sentinel = tagsLoadMoreRef.current;
    const root = tagsContainerRef.current;
    if (!hasMoreTags || !sentinel || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry?.isIntersecting || isLoadingMoreTags) return;
        if (Date.now() - lastManualLoadRef.current < 400) return;

        setIsLoadingMoreTags(true);
        startTransition(() => {
          setVisibleTagCount((prev) => Math.min(prev + tagBatchSize, filteredTags.length));
          requestAnimationFrame(() => setIsLoadingMoreTags(false));
        });
      },
      { root, rootMargin: "80px", threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreTags, isLoadingMoreTags, filteredTags.length, tagBatchSize]);

  // Extract LinkedIn URL from a string (handles CSV rows that may contain multiple fields)
  const extractLinkedInUrl = (input: string): string | null => {
    if (!input || !input.trim()) return null;

    // If it's already a clean LinkedIn URL, return it
    if (isValidLinkedInUrl(input)) {
      return input.trim();
    }

    // Try to find LinkedIn URL in the string (handles CSV rows)
    // More strict pattern: must have proper URL structure
    const linkedInPattern = /https?:\/\/(www\.)?linkedin\.com\/(in|company)\/[^\s,?&#]+/gi;
    const matches = input.match(linkedInPattern);
    if (matches && matches.length > 0) {
      const extracted = matches[0].trim();
      // Validate the extracted URL
      if (isValidLinkedInUrl(extracted)) {
        return extracted;
      }
    }

    // No valid LinkedIn URL found
    return null;
  };

  // Remove "linkedin.com/" from display text when showing LinkedIn URLs (icon/context already shows it)
  const formatLinkedInDisplayUrl = (url: string): string => {
    if (!url || !url.toLowerCase().includes("linkedin.com")) return url;
    return url.replace(/^https?:\/\/(www\.)?linkedin\.com\/?/i, "") || url;
  };

  // Extract display information from LinkedIn URL
  const getLinkedInDisplayInfo = (url: string): { name: string; initials: string; displayUrl: string } => {
    // First, extract the LinkedIn URL from the input (handles CSV rows)
    const cleanUrl = extractLinkedInUrl(url);

    // If no valid URL found, return fallback
    if (!cleanUrl) {
      const shortUrl = url.length > 40 ? url.substring(0, 37) + "..." : url;
      return { name: shortUrl, initials: "?", displayUrl: url };
    }

    try {
      const urlObj = new URL(cleanUrl);
      const pathParts = urlObj.pathname.split("/").filter(Boolean);

      if (pathParts[0] === "in" && pathParts[1]) {
        // Personal profile: /in/username/
        const username = pathParts[1];
        const displayName = username
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
        const initials = username
          .split("-")
          .slice(0, 2)
          .map((word) => word.charAt(0).toUpperCase())
          .join("");
        return { name: displayName, initials: initials || username.charAt(0).toUpperCase(), displayUrl: cleanUrl };
      } else if (pathParts[0] === "company" && pathParts[1]) {
        // Company profile: /company/companyname/
        const companyName = pathParts[1]
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
        const initials = pathParts[1]
          .split("-")
          .slice(0, 2)
          .map((word) => word.charAt(0).toUpperCase())
          .join("");
        return { name: companyName, initials: initials || companyName.charAt(0).toUpperCase(), displayUrl: cleanUrl };
      }
    } catch {
      // Invalid URL format - try regex fallback
      const urlMatch = cleanUrl.match(/linkedin\.com\/(?:in|company)\/([^\/\?&#]+)/i);
      if (urlMatch && urlMatch[1]) {
        const username = urlMatch[1];
        const displayName = username
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
        const initials = username
          .split("-")
          .slice(0, 2)
          .map((word) => word.charAt(0).toUpperCase())
          .join("");
        return { name: displayName, initials: initials || username.charAt(0).toUpperCase(), displayUrl: cleanUrl };
      }
    }

    // Fallback: use a shortened version of the URL
    const shortUrl = cleanUrl.length > 40 ? cleanUrl.substring(0, 37) + "..." : cleanUrl;
    return { name: shortUrl, initials: "L", displayUrl: cleanUrl };
  };

  return (
    <div className={`${Styles.tagInput} ${className}`}>
      {label && (
        <div className={Styles.tagInputHeaderWrapper}>
          <label className={Styles.tagInputLabel}>{label}</label>
          {description && (
            <Tooltip content={description}>
              <HelpCircle size={14} className={Styles.tagInputInfoIcon} />
            </Tooltip>
          )}
        </div>
      )}
      {!label && description && <p className={Styles.tagInputDescription}>{description}</p>}

      <div className={Styles.tagInputContainer}>
        <div className={Styles.tagInputFieldWrapper}>
          <input
            className={[
              Styles.tagInputField,
              parsedInputState.severity === "error" && inputValue.trim().length > 0 ? Styles.tagInputFieldInvalid : "",
            ]
              .filter(Boolean)
              .join(" ")}
            type="text"
            placeholder={placeholder}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={effectiveValidationMode === "none" ? addTags : undefined}
            aria-invalid={parsedInputState.severity === "error" && inputValue.trim().length > 0}
          />
          <button
            type="button"
            className={`${Styles.tagInputAddButton} ${isCurrentInputValid ? Styles.tagInputAddButtonActive : ""}`}
            onClick={handleAddClick}
            disabled={!isCurrentInputValid}
            aria-label={
              effectiveValidationMode === "linkedin"
                ? "Add LinkedIn URL"
                : effectiveValidationMode === "website"
                  ? "Add company website"
                  : "Add tag"
            }
          >
            <Plus size={18} strokeWidth={2.5} />
          </button>
        </div>

        {inputValue.trim().length > 0 && parsedInputState.message && (
          <p
            className={[
              Styles.tagInputValidationText,
              parsedInputState.severity === "error" && Styles.tagInputValidationTextError,
              parsedInputState.severity === "warning" && Styles.tagInputValidationTextWarning,
              parsedInputState.severity === "info" && Styles.tagInputValidationTextInfo,
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {parsedInputState.message}
          </p>
        )}

        {showUndo && tags.length === 0 && (
          <div className={Styles.tagInputUndoBanner}>
            <span className={Styles.tagInputUndoBannerText}>
              {previousTagsRef.current.length} {previousTagsRef.current.length === 1 ? "item" : "items"} cleared
            </span>
            <button
              type="button"
              className={Styles.tagInputUndoButton}
              onClick={handleUndo}
              aria-label="Undo clear all"
            >
              <Undo2 size={14} />
              Undo
            </button>
          </div>
        )}
        {filteredTags.length > 0 && (
          <div
            ref={tagsContainerRef}
            className={effectiveValidationMode === "linkedin" ? Styles.tagInputProfileRow : Styles.tagInputChipRow}
          >
            <div className={Styles.tagInputHeader}>
              <span className={Styles.tagInputCount}>
                {filteredTags.length} {filteredTags.length === 1 ? "item" : "items"}
              </span>
              <button
                type="button"
                className={Styles.tagInputClearAll}
                onClick={clearAllTags}
                aria-label="Clear all tags"
              >
                Clear All
              </button>
            </div>
            <div
              className={effectiveValidationMode === "linkedin" ? Styles.tagInputProfileList : Styles.tagInputChipList}
            >
              {visibleTags.map((tag) => {
                if (effectiveValidationMode === "linkedin") {
                  const { name, initials, displayUrl } = getLinkedInDisplayInfo(tag);
                  const displayName = name.split(/\s+/).slice(0, 2).join(" ");
                  return (
                    <div key={tag} className={Styles.tagInputProfileCard}>
                      <div className={Styles.tagInputProfileCardAvatar}>
                        <div className={Styles.tagInputProfileCardAvatarPlaceholder}>{initials}</div>
                      </div>
                      <div className={Styles.tagInputProfileCardContent}>
                        <div className={Styles.tagInputProfileCardName} title={name}>
                          {displayName}
                        </div>
                        <div className={Styles.tagInputProfileCardUrl} title={displayUrl}>
                          {formatLinkedInDisplayUrl(displayUrl)}
                        </div>
                      </div>
                      <button
                        className={Styles.tagInputProfileCardRemove}
                        onClick={() => removeTag(tag)}
                        type="button"
                        aria-label={`Remove ${name}`}
                      >
                        <X size={10} strokeWidth={3} />
                      </button>
                    </div>
                  );
                } else {
                  return (
                    <div key={tag} className={Styles.tagInputChip}>
                      <span className={Styles.tagInputChipLabel}>{tag}</span>
                      <button
                        className={Styles.tagInputChipRemove}
                        onClick={() => removeTag(tag)}
                        type="button"
                        aria-label={`Remove ${tag}`}
                      >
                        <X size={12} strokeWidth={3} />
                      </button>
                    </div>
                  );
                }
              })}
              {hasMoreTags && (
                <div
                  ref={tagsLoadMoreRef}
                  className={Styles.tagInputTagsLoadMore}
                  onClick={() => {
                    if (isLoadingMoreTags) return;
                    lastManualLoadRef.current = Date.now();
                    setIsLoadingMoreTags(true);
                    startTransition(() => {
                      setVisibleTagCount((prev) => Math.min(prev + tagBatchSize, filteredTags.length));
                      requestAnimationFrame(() => setIsLoadingMoreTags(false));
                    });
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !isLoadingMoreTags) {
                      e.preventDefault();
                      setVisibleTagCount((prev) => Math.min(prev + tagBatchSize, filteredTags.length));
                    }
                  }}
                >
                  {isLoadingMoreTags ? (
                    <Loader2 className={Styles.tagInputTagsLoadMoreSpinner} size={16} />
                  ) : (
                    `See ${remainingTagCount} more`
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TagInput;
