import { useEffect, useMemo, useState } from "react";
import { X, Save, HelpCircle } from "lucide-react";
import { Icon } from "@iconify/react";
import { Persona, useCreatePersonaMutation, useUpdatePersonaMutation, useGetCompanyPlaysQuery } from "@services/api";
import { useFetchPersonaFiltersQuery } from "@services/api/backend/persona-filters";
import { FilterField } from "@/types/persona-filters";
import Styles from "./index.module.scss";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { generateAvatarConfig } from "@utils/avatar/generateAvatarFromSeed";
import DynamicWidget from "@components/DynamicWidget";
import PersonaBasicInfo from "../PersonaEditModal/components/PersonaBasicInfo";
import ActivePlaysBanner from "../PersonaEditModal/components/ActivePlaysBanner";

type TrackListPersonaModalProps = {
  isOpen: boolean;
  onClose: () => void;
  persona?: Persona | null; // Optional persona for edit mode
  onSuccess?: (persona: Persona) => void;
};

// Org watchlist (`organization.contacts.url`): the API stores a single `tags` string[] — LinkedIn company URLs and
// company websites live in that same array. There is no separate backend field for websites; we split/merge in this
// modal only (helpers below) so the UI can show two inputs without changing create/update persona payloads.
const normalizeWatchlistValue = (value: unknown): string | null => {
  const normalizedValue = String(value ?? "").trim();
  return normalizedValue.length > 0 ? normalizedValue : null;
};

// Matches `/company/...` LinkedIn URLs saved in the org watchlist `tags` array.
const isLinkedInCompanyUrl = (value: string): boolean => {
  const normalizedValue = value.trim().toLowerCase();
  return /^https?:\/\/(www\.)?linkedin\.com\/company\/[^/?#]+/.test(normalizedValue);
};

// Domains or http(s) URLs (non-LinkedIn) stored in the same org watchlist `tags` array as company LinkedIn URLs.
// We normalize websites down to hostnames only, so `recepto.ai/path?q=1` is persisted as `recepto.ai`.
const normalizeCompanyWebsiteValue = (value: string): string | null => {
  const normalizedValue = value.trim();
  if (!normalizedValue || normalizedValue.toLowerCase().includes("linkedin.com")) {
    return null;
  }

  try {
    const websiteUrl = new URL(normalizedValue.startsWith("http") ? normalizedValue : `https://${normalizedValue}`);
    const hostname = websiteUrl.hostname.toLowerCase().replace(/^www\./, "");
    return hostname.includes(".") ? hostname : null;
  } catch {
    return null;
  }
};

const dedupeWatchlistValues = (values: string[]): string[] => {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
};

const TrackListPersonaModal = ({ isOpen, onClose, persona, onSuccess }: TrackListPersonaModalProps) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const [name, setName] = useState("");
  const [avatarConfig, setAvatarConfig] = useState(generateAvatarConfig());
  const [watchlistValues, setWatchlistValues] = useState<Record<string, any>>({});
  // Second half of org watchlist data (see merge on save); not a separate API field.
  const [companyWebsiteValues, setCompanyWebsiteValues] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data: filters } = useFetchPersonaFiltersQuery();
  const [createPersona, { isLoading: isCreating }] = useCreatePersonaMutation();
  const [updatePersona, { isLoading: isUpdating }] = useUpdatePersonaMutation();
  const { data: plays } = useGetCompanyPlaysQuery({ companyId: activeCompany?.id || "" }, { skip: !activeCompany?.id });

  const isEditMode = !!persona;
  const isSaving = isCreating || isUpdating;

  // NOTE: For now we are relying on the filter `key` to differentiate watchlist-style profiles.
  // TODO: Once backend exposes a `mode` field for personas (e.g. `mode === "watchlist_person" | "watchlist_org"`),
  //       replace these hard-coded key checks with mode-based logic.
  const { personWatchlistFilter, orgWatchlistFilter } = useMemo(() => {
    if (!filters) {
      return { personWatchlistFilter: undefined, orgWatchlistFilter: undefined };
    }

    const person = filters.find((f) => f.key === "person.contacts.url");
    const org = filters.find((f) => f.key === "organization.contacts.url");

    return {
      personWatchlistFilter: person,
      orgWatchlistFilter: org,
    };
  }, [filters]);

  const companyWebsiteWidgetField = useMemo(() => {
    if (!orgWatchlistFilter) {
      return undefined;
    }

    return {
      ...orgWatchlistFilter,
      id: `${orgWatchlistFilter.id}-website`,
      key: "organization.contacts.website",
      title: "Company websites",
    };
  }, [orgWatchlistFilter]);

  // Initialize form with persona data (edit mode)
  useEffect(() => {
    if (persona && isOpen) {
      setName(persona.name || "");

      // Parse avatar config from seed
      try {
        const config = JSON.parse(persona.avatar_seed || "{}");
        setAvatarConfig(config);
      } catch {
        // Use default config if parsing fails
      }

      // Initialize watchlist values from persona filters. For `organization.contacts.url`, split stored `tags` into
      // LinkedIn-only vs website-only widget state using the helpers above.
      if (filters) {
        const values: Record<string, any> = {};
        const nextCompanyWebsiteValues: string[] = [];

        persona.filters.forEach((filter) => {
          const filterDef = filters.find((f) => f.id === filter.id);
          if (filterDef && (filterDef.key === "person.contacts.url" || filterDef.key === "organization.contacts.url")) {
            const tagsParam = filter.parameters.find((p) => p.key === "tags");
            if (tagsParam && Array.isArray(tagsParam.value)) {
              const normalizedTags = tagsParam.value
                .map((tag) => normalizeWatchlistValue(tag))
                .filter((tag): tag is string => tag !== null);

              if (filterDef.key === "organization.contacts.url") {
                // Persisted list is heterogeneous; UI needs two controls, so we partition by URL shape.
                values[filterDef.id] = normalizedTags.filter(isLinkedInCompanyUrl);
                nextCompanyWebsiteValues.push(
                  ...normalizedTags
                    .map((tag) => normalizeCompanyWebsiteValue(tag))
                    .filter((tag): tag is string => tag !== null)
                );
              } else {
                values[filterDef.id] = normalizedTags;
              }
            }
          }
        });

        setWatchlistValues(values);
        setCompanyWebsiteValues(dedupeWatchlistValues(nextCompanyWebsiteValues));
      }
    } else if (!isOpen) {
      // Reset form when closing
      setName("");
      setWatchlistValues({});
      setCompanyWebsiteValues([]);
      setValidationError(null);
      setAvatarConfig(generateAvatarConfig());
    }
  }, [isOpen, persona, filters]);

  // Get attached play instances for this persona (edit mode only)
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

  if (!isOpen) return null;

  const handleWidgetChange = (key: string, value: any) => {
    setWatchlistValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const hasAnyWatchlistTags = () => {
    const personValues = personWatchlistFilter ? watchlistValues[personWatchlistFilter.id] || [] : [];
    const orgValues = orgWatchlistFilter ? watchlistValues[orgWatchlistFilter.id] || [] : [];
    const websiteValues = companyWebsiteValues;
    return (
      (Array.isArray(personValues) && personValues.length > 0) ||
      (Array.isArray(orgValues) && orgValues.length > 0) ||
      websiteValues.length > 0
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setValidationError("Please enter a Customer Profile name.");
      return;
    }

    if (!hasAnyWatchlistTags()) {
      setValidationError("Add at least one LinkedIn URL or company website in the watchlist.");
      return;
    }

    const invalidCompanyWebsiteValues = companyWebsiteValues.filter(
      (website) => normalizeCompanyWebsiteValue(website) === null
    );
    if (invalidCompanyWebsiteValues.length > 0) {
      setValidationError("Company websites must be valid domains or URLs like acme.com or https://acme.com.");
      return;
    }

    setValidationError(null);

    const filtersPayload: Array<{ id: string; parameters: Array<{ key: string; value: any }> }> = [];

    const buildTagsParameters = (filterField: FilterField | undefined, values: any) => {
      if (!filterField) return;
      const tagsArray = Array.isArray(values) ? values : [];
      if (tagsArray.length === 0) return;

      const tagsParamDef = filterField.parameters_type.find((p) => p.key === "tags") || filterField.parameters_type[0];
      const key = tagsParamDef?.key || "tags";

      filtersPayload.push({
        id: filterField.id,
        parameters: [
          {
            key,
            value: Array.from(
              new Set(
                tagsArray
                  .map((tag: any) => (typeof tag === "string" ? tag : (tag?.toString?.() ?? String(tag))))
                  .filter(Boolean)
              )
            ),
          },
        ],
      });
    };

    buildTagsParameters(
      personWatchlistFilter,
      personWatchlistFilter ? watchlistValues[personWatchlistFilter.id] || [] : []
    );
    // Single `tags` payload for org watchlist: LinkedIn company URLs + websites, deduped (same storage as before websites existed).
    const normalizedCompanyWebsiteValues = companyWebsiteValues
      .map((website) => normalizeCompanyWebsiteValue(website))
      .filter((website): website is string => website !== null);

    const companyProfileUrls = orgWatchlistFilter
      ? dedupeWatchlistValues([...(watchlistValues[orgWatchlistFilter.id] || []), ...normalizedCompanyWebsiteValues])
      : [];

    buildTagsParameters(orgWatchlistFilter, companyProfileUrls);

    const payload = {
      name: name.trim(),
      description: "", // Empty description for watchlist personas
      avatar_seed: JSON.stringify(avatarConfig),
      filters: filtersPayload,
    };

    try {
      let result;
      if (isEditMode && persona?.id) {
        result = await updatePersona({ id: persona.id, payload, companyId: activeCompany?.id || "" }).unwrap();
      } else {
        result = await createPersona({
          companyId: activeCompany?.id || "",
          payload,
        }).unwrap();
      }

      if (onSuccess) {
        onSuccess(result);
      }

      onClose();
    } catch (error) {
      console.error(`Failed to ${isEditMode ? "update" : "create"} watchlist persona:`, error);
      setValidationError(`Failed to ${isEditMode ? "update" : "create"} profile. Please try again.`);
    }
  };

  return (
    <div className={Styles.trackListPersonaModalOverlay} onClick={onClose}>
      <div className={Styles.trackListPersonaModalContainer} onClick={(e) => e.stopPropagation()}>
        <div className={Styles.trackListPersonaModalHeader}>
          <div className={Styles.trackListPersonaModalHeaderLeft}>
            <div className={Styles.trackListPersonaModalHeaderTitleRow}>
              <h2 className={Styles.trackListPersonaModalHeaderTitle}>
                {isEditMode ? "Edit Watchlist Profile" : "Track an existing list"}
              </h2>
              <div className={Styles.trackListPersonaModalHeaderHelpIcon}>
                <HelpCircle size={16} />
              </div>
            </div>
            {/* <p className={Styles.trackListPersonaModalHeaderSubtitle}>
              Upload or paste LinkedIn URLs to track people and companies as a Customer Profile.
            </p> */}
          </div>
          <div className={Styles.trackListPersonaModalHeaderRight}>
            <button className={Styles.trackListPersonaModalCloseButton} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className={Styles.trackListPersonaModalBody}>
          <div className={Styles.trackListPersonaModalBodyContent}>
            {/* Left Column: Basic Info */}
            <div className={Styles.trackListPersonaModalLeftColumn}>
              <PersonaBasicInfo
                avatarConfig={avatarConfig}
                onAvatarChange={() => setAvatarConfig(generateAvatarConfig())}
                name={name}
                onNameChange={setName}
                placeholder="e.g., Accounts on Q4 2024 watchlist"
                avatarSize={80}
                useTextarea={false}
              />

              {/* Active on Plays Banner - Edit Mode Only */}
              {isEditMode && attachedPlayInstances.length > 0 && (
                <ActivePlaysBanner playInstances={attachedPlayInstances} />
              )}
            </div>

            {/* Right Column: Filters */}
            <div className={Styles.trackListPersonaModalRightColumn}>
              <div className={Styles.trackListPersonaModalFiltersGrid}>
                {orgWatchlistFilter && (
                  <div className={Styles.trackListPersonaModalFilterCard}>
                    <div className={Styles.trackListPersonaModalFilterCardTitleRow}>
                      <div className={Styles.trackListPersonaModalFilterCardTitle}>
                        <div
                          className={[
                            Styles.trackListPersonaModalIconBox,
                            Styles.trackListPersonaModalIconBoxGreen,
                          ].join(" ")}
                        >
                          <Icon icon="lsicon:building-filled" width="16" height="16" />
                        </div>
                        Company Profile URLs
                      </div>
                      <span className={Styles.trackListPersonaModalFilterCardBadge}>100% hit-rate</span>
                    </div>
                    <p className={Styles.trackListPersonaModalFilterCardSubtitle}>
                      Add LinkedIn company pages below first. Company websites are a fallback with a slightly lower
                      tracking hit-rate.
                    </p>

                    {/* LinkedIn company URLs only; merged with normalized website domains on save into one `tags` list. */}
                    <div className={Styles.trackListPersonaModalFilterCardWidget}>
                      <DynamicWidget
                        field={orgWatchlistFilter}
                        value={{ [orgWatchlistFilter.id]: watchlistValues[orgWatchlistFilter.id] || [] }}
                        onChange={handleWidgetChange}
                        showLabel={false}
                        tagsFileHint=""
                      />
                    </div>

                    {/* Same org filter `tags` array as above — websites use a dedicated widget mode but are not persisted separately. */}
                    <div className={Styles.trackListPersonaModalCompanionInput}>
                      <div className={Styles.trackListPersonaModalCompanionHeader}>
                        <div className={Styles.trackListPersonaModalCompanionTitleRow}>
                          <span className={Styles.trackListPersonaModalCompanionTitle}>Company websites</span>
                          <span
                            className={[
                              Styles.trackListPersonaModalCompanionBadge,
                              Styles.trackListPersonaModalCompanionBadgeFallback,
                            ].join(" ")}
                          >
                            95% hit-rate fallback
                          </span>
                        </div>
                        <p className={Styles.trackListPersonaModalCompanionDescription}>
                          Use websites when a LinkedIn company page is not handy. LinkedIn company URLs track best.
                        </p>
                      </div>

                      {companyWebsiteWidgetField && (
                        <DynamicWidget
                          field={companyWebsiteWidgetField}
                          value={{ [companyWebsiteWidgetField.id]: companyWebsiteValues }}
                          onChange={(_, value) =>
                            setCompanyWebsiteValues(
                              Array.isArray(value)
                                ? value.filter((item): item is string => typeof item === "string")
                                : []
                            )
                          }
                          showLabel={false}
                          tagInputMode="website"
                          tagInputPlaceholder="Add domains or URLs like acme.com or https://acme.com"
                          tagsFileHint=""
                        />
                      )}
                    </div>
                  </div>
                )}
                {personWatchlistFilter && (
                  <div className={Styles.trackListPersonaModalFilterCard}>
                    <div className={Styles.trackListPersonaModalFilterCardTitleRow}>
                      <div className={Styles.trackListPersonaModalFilterCardTitle}>
                        <div
                          className={[
                            Styles.trackListPersonaModalIconBox,
                            Styles.trackListPersonaModalIconBoxBlue,
                          ].join(" ")}
                        >
                          <Icon icon="ic:round-person-pin" width="16" height="16" />
                        </div>
                        People Profile URLs
                      </div>
                      <span className={Styles.trackListPersonaModalFilterCardBadge}>100% hit-rate</span>
                    </div>

                    <div className={Styles.trackListPersonaModalFilterCardWidget}>
                      <DynamicWidget
                        field={personWatchlistFilter}
                        value={{ [personWatchlistFilter.id]: watchlistValues[personWatchlistFilter.id] || [] }}
                        onChange={handleWidgetChange}
                        showLabel={false}
                        tagsFileHint=""
                      />
                    </div>
                  </div>
                )}
              </div>

              {!personWatchlistFilter && !orgWatchlistFilter && (
                <p className={Styles.trackListPersonaModalHelperText}>
                  Watchlist filters are not available yet. Please contact support or try again later.
                </p>
              )}

              {validationError && <div className={Styles.trackListPersonaModalErrorText}>{validationError}</div>}
            </div>
          </div>
        </div>

        <div className={Styles.trackListPersonaModalFooter}>
          <button
            type="button"
            className={Styles.trackListPersonaModalSecondaryButton}
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            type="button"
            className={Styles.trackListPersonaModalPrimaryButton}
            onClick={handleSave}
            disabled={isSaving || !name.trim()}
          >
            <Save size={16} />
            {isEditMode ? "Update Profile" : "Create Profile"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrackListPersonaModal;
