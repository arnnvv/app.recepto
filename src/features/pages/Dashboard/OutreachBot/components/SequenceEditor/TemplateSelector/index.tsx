import React, { useState, useRef, useEffect, useMemo } from "react";
import Avatar from "@components/Avatar";
import { ChevronDown, Plus, Search, Check, Lock, X } from "lucide-react";
import Styles from "./index.module.scss";
import { TemplateDrip } from "@services/api/backend/outreach";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";
import { getTemplateCardBackground } from "@utils/template-card-backgrounds";
import { setSelectedDripTemplate, setTemplateMode } from "@store/slices/template-node";
import { useAppDispatch, useAppSelector } from "@store";
import { useFetchUserQuery } from "@services/api";
import { UserRole } from "@utils/constants/enums";
import { selectActiveCompany, setActiveCompany } from "@store/slices/superadmin";

interface TemplateSelectorProps {
  templates: TemplateDrip[];
  currentTemplateId: string | null;
  onSelectTemplate: (templateId: string | null) => void;
  onUnassignTemplate?: () => void;
  onCreateNew: () => void;
  isLoading?: boolean;
  readOnly?: boolean;
}

const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  templates,
  currentTemplateId,
  onSelectTemplate,
  onUnassignTemplate,
  onCreateNew,
  isLoading = false,
  readOnly = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dispatch = useAppDispatch();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const user = useFetchUserQuery();
  const isSuperAdmin = useAppSelector((state) => state.superadmin.is_superadmin);
  const activeCompany = useAppSelector(selectActiveCompany);
  const isSuperAdminUser = useMemo(() => {
    if (isSuperAdmin) {
      return true;
    }
    return user.data?.role === UserRole.SUPER_ADMIN;
  }, [isSuperAdmin, user.data?.role]);

  // Resolve company - use activeCompany or fallback to user's company (same logic as OrganizationBanner)
  const company = useMemo(() => {
    if (activeCompany) {
      return activeCompany;
    } else {
      if (user.data?.company) {
        return user.data.company;
      }
      return null;
    }
  }, [activeCompany, user.data?.company]);

  // Set active company in useEffect to avoid dispatching during render
  useEffect(() => {
    if (!activeCompany && user.data?.company) {
      dispatch(setActiveCompany({ companies: [user.data.company], index: 0 }));
    }
  }, [activeCompany, user.data?.company, dispatch]);

  // Check if a new template is selected but not yet assigned
  // A template is "new" only if it's different from the currently assigned template (currentTemplateId)
  // Note: selectedTemplateId prop is actually effectiveTemplateId from parent (selectedTemplateId || currentTemplateId)
  const isNewTemplate = useMemo(() => {
    return selectedDripTemplate && selectedDripTemplate.id !== currentTemplateId;
  }, [currentTemplateId, selectedDripTemplate]);

  // Filter templates by search query and sort to show currently assigned template at top
  const filteredTemplates = useMemo(() => {
    let filtered = templates;

    // Filter by search query if present
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = templates.filter(
        (t) => t?.name?.toLowerCase().includes(query) || t?.description?.toLowerCase().includes(query)
      );
    }

    // Sort to show currently assigned template at the top
    // Normalize IDs for comparison
    const normalizeId = (id: string | null | undefined): string | null => {
      if (!id) return null;
      return String(id).trim();
    };
    const currentIdNormalized = normalizeId(currentTemplateId);

    return [...filtered].sort((a, b) => {
      const aId = normalizeId(a.id);
      const bId = normalizeId(b.id);
      const aIsCurrent = currentIdNormalized !== null && aId === currentIdNormalized;
      const bIsCurrent = currentIdNormalized !== null && bId === currentIdNormalized;

      if (aIsCurrent && !bIsCurrent) return -1;
      if (!aIsCurrent && bIsCurrent) return 1;
      return 0; // Keep original order for others
    });
  }, [templates, searchQuery, currentTemplateId]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (templateId: string) => {
    onSelectTemplate(templateId);
    setIsOpen(false);
    setSearchQuery("");
  };

  const handleUnassign = async () => {
    setIsOpen(false);
    setSearchQuery("");
    if (onUnassignTemplate) {
      await onUnassignTemplate();
    }
  };

  const handleCreateNew = () => {
    dispatch(setTemplateMode("create"));
    dispatch(setSelectedDripTemplate(null));
    setIsOpen(false);
    setSearchQuery("");
    onCreateNew();
  };

  // Get channel icon
  const getChannelIcon = (channel: string) => {
    switch (channel.toLowerCase()) {
      case "linkedin":
        return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.channelIcon} />;
      case "email":
        return <img src={IconMail} alt="Email" className={Styles.channelIcon} />;
      case "call":
        return <img src={IconPhone} alt="Phone" className={Styles.channelIcon} />;
      case "whatsapp":
        return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.channelIcon} />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className={Styles.templateSelector}>
        <div className={Styles.loadingSkeletonTrigger}>
          <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonTriggerBar}`} />
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.templateSelector} ref={dropdownRef}>
      <div className={Styles.selectorContainer}>
        <button
          className={`${Styles.triggerButton} ${isOpen ? Styles.active : ""} ${selectedDripTemplate ? Styles.hasSelection : ""} ${isNewTemplate ? Styles.newTemplate : ""} ${readOnly ? Styles.readOnly : ""}`}
          onClick={() => {
            if (!readOnly) {
              setIsOpen(!isOpen);
            }
          }}
          type="button"
          disabled={readOnly}
          title={readOnly ? "Preview only — switch to Edit to change the sequence" : "Change sequence template"}
        >
          <span className={Styles.triggerName}>
            {selectedDripTemplate ? selectedDripTemplate.name : "Select template…"}
          </span>
          {selectedDripTemplate && selectedDripTemplate.id === currentTemplateId && (
            <span className={Styles.activeSequenceTag}>Active sequence</span>
          )}
          {readOnly ? (
            <Lock size={16} className={Styles.lockIcon} />
          ) : (
            <ChevronDown size={16} className={Styles.chevron} />
          )}
        </button>
      </div>

      {isOpen && !readOnly && (
        <div className={Styles.dropdown}>
          <div className={Styles.dropdownHeader}>
            <div className={Styles.headerTitle}>Change Sequence Template</div>
            <div className={Styles.searchContainer}>
              <Search size={14} className={Styles.searchIcon} />
              <input
                type="text"
                className={Styles.searchInput}
                placeholder="Search sequences…"
                aria-label="Search sequences"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          <div className={Styles.templateList}>
            {filteredTemplates.length === 0 ? (
              <div className={Styles.emptyState}>
                <p>No sequences match your search</p>
              </div>
            ) : (
              filteredTemplates.map((template) => {
                const isSelected = template.id === selectedDripTemplate?.id;
                const isCurrent = template.id === currentTemplateId;

                return (
                  <button
                    key={template.id}
                    className={`${Styles.templateOption} ${isSelected ? Styles.selected : ""}`}
                    onClick={() => handleSelect(template.id)}
                    type="button"
                    style={{
                      backgroundImage: `url(${getTemplateCardBackground(template.name)})`,
                    }}
                  >
                    <div className={Styles.optionHeader}>
                      <div className={Styles.templateNameRow}>
                        <span className={Styles.templateName}>{template.name}</span>
                        {template.tag === "custom" && (
                          <span className={Styles.customBadge}>
                            <span>Created by</span>
                            <Avatar
                              name={company?.name || "Company"}
                              src={company?.photo_url}
                              size="xs"
                              className={Styles.companyLogo}
                            />
                          </span>
                        )}
                      </div>
                      {isSelected && <Check size={16} className={Styles.checkIcon} />}
                    </div>
                    <div className={Styles.channelsRow}>
                      {(template.channels ?? []).map((channel) => (
                        <div key={channel} className={Styles.channelTag}>
                          {getChannelIcon(channel)}
                        </div>
                      ))}
                      {isCurrent && (
                        <span className={Styles.currentBadge}>
                          <Check size={10} />
                          Currently Active
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Action buttons row: No Template + Create New */}
          {(currentTemplateId || isSuperAdminUser) && (
            <div className={Styles.dropdownActions}>
              {currentTemplateId && (
                <button className={Styles.unassignButton} onClick={handleUnassign} type="button">
                  <X size={16} />
                  <span>Remove sequence</span>
                </button>
              )}
              {isSuperAdminUser && (
                <button className={Styles.createButton} onClick={handleCreateNew} type="button">
                  <Plus size={16} />
                  <span>Create new sequence</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;
