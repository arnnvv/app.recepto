import React, { useState, useMemo } from "react";
import { Icon } from "@iconify/react";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import { useFetchUserQuery } from "@services/api/backend/auth";
import { useGetPlayTemplateMappingsQuery, useGetOutreachTemplatesQuery } from "@services/api/backend/outreach";
import { getPlayColorScheme } from "@utils/color-scheme";
import { Search, X } from "lucide-react";
import ContentShimmer from "@app/components/ContentShimmer";
import Styles from "./index.module.scss";

interface CompactPlayFilterProps {
  selectedPlays: string[]; // Actually instance IDs
  onPlaysChange: (instanceIds: string[]) => void;
  activeCompany?: { id?: string };
}

const CompactPlayFilter: React.FC<CompactPlayFilterProps> = ({ selectedPlays, onPlaysChange, activeCompany }) => {
  const [searchTerm, setSearchTerm] = useState("");

  // Get user and company information
  const { data: user } = useFetchUserQuery();
  const companyId = activeCompany?.id || user?.company?.id;

  // Fetch plays data
  const { data: plays, isLoading } = useGetCompanyPlaysQuery({ companyId: companyId }, { skip: !companyId });

  // Fetch template mappings and templates
  const { data: playTemplateMappings } = useGetPlayTemplateMappingsQuery(
    { companyId: companyId || "" },
    { skip: !companyId }
  );
  const { data: templates } = useGetOutreachTemplatesQuery({ companyId: companyId ?? undefined }, { skip: !companyId });

  // Filter plays based on search only, only including active instances
  const filteredPlays = useMemo(() => {
    if (!plays) return [];
    return plays
      .map((play) => ({
        ...play,
        instances: play.instances?.filter((instance) => instance?.is_active) ?? [],
      }))
      .filter((play) =>
        play.instances?.some((instance) =>
          instance?.title?.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase())
        )
      )
      .sort((a, b) => {
        // Get matching active instances for each play
        const aMatchingInstances =
          a.instances?.filter((instance) =>
            instance?.title?.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase())
          ) ?? [];
        const bMatchingInstances =
          b.instances?.filter((instance) =>
            instance?.title?.toLocaleLowerCase().includes(searchTerm.toLocaleLowerCase())
          ) ?? [];

        // Get minimum order from matching instances (or 0 if none)
        const aMinOrder =
          aMatchingInstances.length > 0 ? Math.min(...aMatchingInstances.map((instance) => instance.order ?? 0)) : 0;
        const bMinOrder =
          bMatchingInstances.length > 0 ? Math.min(...bMatchingInstances.map((instance) => instance.order ?? 0)) : 0;

        return aMinOrder - bMinOrder;
      });
  }, [plays, searchTerm]);

  // Create instance to template mapping
  const instanceTemplateMap = useMemo(() => {
    if (!playTemplateMappings) return {};
    const map: Record<string, string> = {};
    playTemplateMappings.forEach((mapping) => {
      if (mapping.play?.play_id && mapping.template?.template_id) {
        map[mapping.play.play_id] = mapping.template.template_id;
      }
    });
    return map;
  }, [playTemplateMappings]);

  // Create template type map - determine if template is auto/manual/semi based on template steps
  const templateTypeMap = useMemo(() => {
    if (!templates || !playTemplateMappings) return {};
    const typeMap: Record<string, "fully_automated" | "semi_automated" | "manual" | null> = {};

    playTemplateMappings.forEach((mapping) => {
      if (mapping.play?.play_id && mapping.template?.template_id) {
        const templateId = mapping.template.template_id;
        const template = templates.find((t) => t.template_id === templateId);

        if (template && template.steps && template.steps.length > 0) {
          const allAutomated = template.steps.every((step) => step.is_automated);
          const allManual = template.steps.every((step) => !step.is_automated);

          if (allAutomated) {
            typeMap[mapping.play.play_id] = "fully_automated";
          } else if (allManual) {
            typeMap[mapping.play.play_id] = "manual";
          } else {
            typeMap[mapping.play.play_id] = "semi_automated";
          }
        }
      }
    });

    return typeMap;
  }, [templates, playTemplateMappings]);

  // Helper function to get outreach icons
  const getOutreachIcons = (outreachType: "fully_automated" | "semi_automated" | "manual" | null) => {
    if (!outreachType) return null;

    switch (outreachType) {
      case "fully_automated":
        return (
          <span title="Fully Automated">
            <Icon
              icon="ri:message-ai-3-fill"
              width={16}
              height={16}
              style={{ color: "#b793ea" }}
              className={Styles.outreachTypeIcon}
            />
          </span>
        );
      case "manual":
        return (
          <span title="Manual">
            <Icon icon="twemoji:man-tipping-hand" width={16} height={16} className={Styles.outreachTypeIcon} />
          </span>
        );
      case "semi_automated":
        return (
          <span title="Semi-Automated">
            <Icon icon="twemoji:man-tipping-hand" width={14} height={14} className={Styles.outreachTypeIcon} />
            <Icon
              icon="ri:message-ai-3-fill"
              width={14}
              height={14}
              style={{ color: "#b793ea" }}
              className={Styles.outreachTypeIcon}
            />
          </span>
        );
      default:
        return null;
    }
  };

  const handleInstanceToggle = (instanceId: string) => {
    const newSelectedInstances = selectedPlays.includes(instanceId)
      ? selectedPlays.filter((id) => id !== instanceId)
      : [...selectedPlays, instanceId];

    onPlaysChange(newSelectedInstances);
  };

  const handleSelectAll = () => {
    // Get all instance IDs from filtered plays
    const allInstanceIds = filteredPlays.flatMap((play) =>
      play.instances ? play.instances.filter((instance) => instance.is_active).map((instance) => instance.id) : []
    );

    if (selectedPlays.length === allInstanceIds.length && allInstanceIds.every((id) => selectedPlays.includes(id))) {
      // Deselect all
      onPlaysChange([]);
    } else {
      // Select all filtered instances
      onPlaysChange(allInstanceIds);
    }
  };

  const handleClearAll = () => {
    onPlaysChange([]);
  };

  if (isLoading) {
    return (
      <div className={Styles.compactPlayFilter}>
        <div className={Styles.compactPlayFilterLoading}>
          <ContentShimmer variant="filter" ariaLabel="Loading plays" />
        </div>
      </div>
    );
  }

  // Show empty state if no plays available
  if (!plays || plays?.length === 0) {
    return (
      <div className={Styles.compactPlayFilter}>
        <div className={Styles.compactFilterHeader}>
          <div className={Styles.compactFilterHeaderTitle}>
            <span>Play Filters</span>
          </div>
        </div>
        <div className={Styles.compactPlayFilterEmpty}>
          <p>No plays available</p>
          <span>Create plays to start filtering your analytics</span>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.compactPlayFilter}>
      {/* Header */}
      <div className={Styles.compactFilterHeader}>
        <div className={Styles.compactFilterHeaderTitle}>
          <span>Play Filters</span>
          {selectedPlays.length > 0 && (
            <span className={Styles.compactFilterHeaderTitleCount}>{selectedPlays.length}</span>
          )}
        </div>
      </div>

      {/* Content - always visible */}
      <div className={Styles.compactFilterContent}>
        {selectedPlays.length > 0 && (
          <div className={Styles.selectedFilters}>
            <div className={Styles.selectedFiltersHeader}>
              <span className={Styles.selectedFiltersHeaderTitle}>Selected ({selectedPlays.length})</span>
              <button className={Styles.selectedFiltersHeaderClearAllButton} onClick={handleClearAll}>
                Clear All
              </button>
            </div>
            <div className={Styles.selectedFiltersTags}>
              {selectedPlays.map((instanceId) => {
                const instance = plays
                  ?.flatMap((play) => play.instances?.filter((inst) => inst?.is_active) ?? [])
                  .find((inst) => inst?.id === instanceId);
                if (!instance) return null;
                const play = plays?.find((play) =>
                  play.instances?.some((instance) => instance.id === instanceId && instance.is_active)
                );
                const colorScheme = getPlayColorScheme(instance?.id || play?.id || "");
                return (
                  <div
                    key={instanceId}
                    className={Styles.filterTag}
                    style={{
                      backgroundColor: colorScheme.background,
                      color: colorScheme.text,
                      borderColor: colorScheme.primary,
                    }}
                  >
                    <span className={Styles.filterTagColorDot} style={{ backgroundColor: colorScheme.primary }} />
                    <span className={Styles.filterTagText} title={instance.title}>
                      {instance.title || play?.title}
                    </span>
                    <button
                      className={Styles.filterTagRemove}
                      onClick={() => handleInstanceToggle(instanceId)}
                      aria-label={`Remove ${instance.title} instance filter`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* Search Bar */}
        <div className={Styles.searchContainer}>
          <Search size={16} className={Styles.searchContainerIcon} />
          <input
            type="text"
            placeholder="Search plays..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={Styles.searchContainerInput}
          />
        </div>

        {/* Select All Toggle */}
        {filteredPlays.length > 0 && (
          <div className={Styles.selectAllContainer}>
            <button className={Styles.selectAllContainerBtn} onClick={handleSelectAll}>
              Select All Plays
            </button>
          </div>
        )}

        {/* Play List */}
        <div className={Styles.playList}>
          {filteredPlays.length === 0 ? (
            <div className={Styles.playListNoPlays}>No plays found matching your criteria</div>
          ) : (
            filteredPlays.map((play) =>
              play.instances?.map((instance) => {
                if (!instance) return null;
                const colorScheme = getPlayColorScheme(instance.id);
                const isSelected = selectedPlays.includes(instance.id);
                const templateId = instanceTemplateMap[instance.id];
                const outreachType = templateId ? templateTypeMap[instance.id] || null : null;
                const hasTemplate = !!templateId;

                return (
                  <div
                    key={instance.id}
                    className={Styles.instanceItem}
                    style={{
                      backgroundColor: isSelected ? colorScheme.background : "#ffffff",
                      color: isSelected ? colorScheme.text : "#333333",
                      borderColor: isSelected ? colorScheme.primary : "#e5e7eb",
                    }}
                    onClick={() => handleInstanceToggle(instance.id)}
                  >
                    <span className={Styles.playColorDot} style={{ backgroundColor: colorScheme.primary }} />
                    <span className={Styles.instanceItemText}>{instance.title}</span>
                    {hasTemplate && outreachType && (
                      <div className={Styles.instanceItemOutreachIcons}>{getOutreachIcons(outreachType)}</div>
                    )}
                    {isSelected && <span className={Styles.instanceItemCheck}>✓</span>}
                  </div>
                );
              })
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default CompactPlayFilter;
