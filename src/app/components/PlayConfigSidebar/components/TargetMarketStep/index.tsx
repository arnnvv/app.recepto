import { ChevronDown, ChevronRight, Plus, Edit2, Settings } from "lucide-react";
import BusinessAvatar from "@app/components/BusinessAvatar";
import ContentShimmer from "@app/components/ContentShimmer";
import { getFilterIcon } from "@features/pages/Dashboard/Configuration/components/PersonaEditModal/components/getFilterIcon";
import { Persona } from "@services/api";
import { parseAvatarConfig } from "../utils/parseAvatarConfig";
import Styles from "./index.module.scss";

type FilterDefinition = { id: string; key?: string };

export type TargetMarketStepProps = {
  personas: Persona[] | undefined;
  personasError: unknown;
  isLoadingPersonas: boolean;
  selectedPersonaIds: string[];
  expandedPersonaIds: string[];
  filterLookup: Record<string, FilterDefinition>;
  onSelectedPersonaIdsChange: (ids: string[]) => void;
  onTogglePersonaExpansion: (personaId: string) => void;
  onEditPersona: (persona: Persona) => void;
  onCreateProfile: () => void;
  onManageProfiles: () => void;
};

const isWatchlistPersona = (persona: Persona, filterLookup: Record<string, FilterDefinition>): boolean => {
  if (!persona.filters || !filterLookup) return false;
  return persona.filters.some((filter) => {
    const filterDef = filterLookup[filter.id];
    return filterDef?.key === "person.contacts.url" || filterDef?.key === "organization.contacts.url";
  });
};

const TargetMarketStep: React.FC<TargetMarketStepProps> = ({
  personas,
  personasError,
  isLoadingPersonas,
  selectedPersonaIds,
  expandedPersonaIds,
  filterLookup,
  onSelectedPersonaIdsChange,
  onTogglePersonaExpansion,
  onEditPersona,
  onCreateProfile,
  onManageProfiles,
}) => {
  const sectionClassName = Styles.targetMarketStep;
  const blockClassName = Styles.targetMarketStepBlock;
  const blockTitleClassName = Styles.targetMarketStepBlockTitle;
  const blockDescriptionClassName = Styles.targetMarketStepBlockDescription;

  if (isLoadingPersonas) {
    return (
      <div className={sectionClassName}>
        <div className={blockClassName}>
          <div className={Styles.targetMarketStepBlockTitle}>Target Profiles / Segments</div>
          <p className={blockDescriptionClassName}>
            Select which personas this play should target. Leads matching these personas will be generated.
          </p>
          <div className={Styles.targetMarketStepLoading}>
            <ContentShimmer variant="list" rows={4} ariaLabel="Loading personas" />
          </div>
        </div>
      </div>
    );
  }

  if (personasError) {
    return (
      <div className={sectionClassName}>
        <div className={blockClassName}>
          <div className={blockTitleClassName}>Target Profiles / Segments</div>
          <p className={blockDescriptionClassName}>
            Select which personas this play should target. Leads matching these personas will be generated.
          </p>
          <div className={Styles.targetMarketStepError}>
            <p>Failed to load personas. Please try again.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!personas || personas.length === 0) {
    return (
      <div className={sectionClassName}>
        <div className={blockClassName}>
          <div className={blockTitleClassName}>Target Profiles / Segments</div>
          <p className={blockDescriptionClassName}>
            Select which personas this play should target. Leads matching these personas will be generated.
          </p>
          <div className={Styles.targetMarketStepEmpty}>
            <p>No personas found. Create a persona first to target leads.</p>
            <div className={Styles.targetMarketStepEmptyButtons}>
              <button type="button" className={Styles.targetMarketStepCreatePrimary} onClick={onCreateProfile}>
                <Plus size={18} />
                Create Your First Profile
              </button>
              <button type="button" className={Styles.targetMarketStepManage} onClick={onManageProfiles}>
                <Settings size={18} />
                Manage Customer Profiles
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={sectionClassName}>
      <div className={blockClassName}>
        <div className={blockTitleClassName}>Target Profiles / Segments</div>
        <p className={blockDescriptionClassName}>
          Select which personas this play should target. Leads matching these personas will be generated.
        </p>

        <div className={Styles.targetMarketStepList}>
          {personas.map((persona) => {
            if (!persona.id) return null;

            const isSelected = selectedPersonaIds.includes(persona.id);
            const isExpanded = expandedPersonaIds.includes(persona.id);
            const avatarConfig = parseAvatarConfig(persona.avatar_seed ?? "");
            const filterCount = persona.filters?.length || 0;
            const isWatchlist = isWatchlistPersona(persona, filterLookup);

            const itemClassName = [Styles.targetMarketStepItem, isSelected ? Styles.targetMarketStepItemSelected : ""]
              .filter(Boolean)
              .join(" ");
            const checkboxId = `target-market-persona-${persona.id}`;

            const handleCheckboxChange = () => {
              if (isSelected) {
                onSelectedPersonaIdsChange(selectedPersonaIds.filter((id) => id !== persona.id));
              } else {
                onSelectedPersonaIdsChange([...selectedPersonaIds, persona.id!]);
              }
            };

            return (
              <div key={persona.id} className={Styles.targetMarketStepItemContainer}>
                <label htmlFor={checkboxId} className={itemClassName}>
                  <input
                    type="checkbox"
                    id={checkboxId}
                    checked={isSelected}
                    onChange={handleCheckboxChange}
                    onClick={(e) => e.stopPropagation()}
                    className={Styles.targetMarketStepCheckbox}
                    aria-label={`${persona.name}, ${filterCount} filters. ${isSelected ? "Selected" : "Not selected"}. Click to ${isSelected ? "deselect" : "select"}`}
                  />

                  <div className={Styles.targetMarketStepAvatar}>
                    <BusinessAvatar {...avatarConfig} size={40} showName={false} />
                  </div>

                  <div className={Styles.targetMarketStepDetails}>
                    <div className={Styles.targetMarketStepHeader}>
                      <div className={Styles.targetMarketStepNameRow}>
                        <div className={Styles.targetMarketStepName}>{persona.name}</div>
                        {isWatchlist && <span className={Styles.targetMarketStepWatchlistTag}>Watchlist</span>}
                      </div>
                      <div className={Styles.targetMarketStepMeta}>
                        <span>{filterCount} filters</span>
                      </div>
                    </div>
                    {persona.description && (
                      <div className={Styles.targetMarketStepDescription}>{persona.description}</div>
                    )}
                  </div>

                  <div className={Styles.targetMarketStepActions} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title="Edit Persona"
                      className={Styles.targetMarketStepEditButton}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onEditPersona(persona);
                      }}
                    >
                      <Edit2 size={14} />
                    </button>
                    {filterCount > 0 && (
                      <button
                        type="button"
                        title={`${isExpanded ? "Hide" : "View"} ${filterCount} filter${filterCount !== 1 ? "s" : ""}`}
                        className={Styles.targetMarketStepExpandButton}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onTogglePersonaExpansion(persona.id!);
                        }}
                      >
                        <span className={Styles.targetMarketStepExpandButtonText}>
                          {isExpanded ? "Hide" : "View"} Details
                        </span>
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    )}
                  </div>
                </label>

                {isExpanded && filterCount > 0 && (
                  <div className={Styles.targetMarketStepFilters}>
                    <div className={Styles.targetMarketStepFiltersList}>
                      {persona.filters?.map((filter, index) => {
                        const FilterIcon = getFilterIcon(filter);
                        return (
                          <div key={index} className={Styles.targetMarketStepFilterItem}>
                            <div className={Styles.targetMarketStepFilterLabelGroup}>
                              <FilterIcon size={14} className={Styles.targetMarketStepFilterIcon} />
                              <span className={Styles.targetMarketStepFilterField}>{filter.title}</span>
                            </div>
                            <span className={Styles.targetMarketStepFilterValue}>
                              {filter.parameters?.map((param) => param.value).join(", ") || "Any"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className={Styles.targetMarketStepActionsRow}>
          <button type="button" className={Styles.targetMarketStepCreateButton} onClick={onCreateProfile}>
            <Plus size={18} />
            Create New Profile
          </button>
          <button type="button" className={Styles.targetMarketStepManage} onClick={onManageProfiles}>
            <Settings size={18} />
            Manage Customer Profiles
          </button>
        </div>

        {selectedPersonaIds.length > 0 && (
          <div className={Styles.targetMarketStepSelectionSummary}>
            Selected: <strong>{selectedPersonaIds.length}</strong> Profile
            {selectedPersonaIds.length !== 1 ? "s" : ""}
          </div>
        )}
      </div>
    </div>
  );
};

export default TargetMarketStep;
