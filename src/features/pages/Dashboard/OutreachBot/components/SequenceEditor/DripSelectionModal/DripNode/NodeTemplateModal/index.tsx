import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { X, ChevronRight, ChevronDown, Type, Link, Image, ArrowLeft, Trash2, Eye } from "lucide-react";
import { createPortal } from "react-dom";
import Styles from "./index.module.scss";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchDripTemplateQuery, DripTemplate } from "@app/services/api/backend/outreach";
import { capitalizeFirstLetter } from "@utils/pretty-functions";

interface NodeTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateVariableId: string | null;
  templateId?: string | null;
  nodeLabel: string;
  nodeChannel: string;
  onTemplateChange?: (templateId: string, templateVariableId: string) => void;
}

const NodeTemplateModal: React.FC<NodeTemplateModalProps> = ({
  isOpen,
  onClose,
  templateVariableId,
  templateId,
  nodeLabel: _nodeLabel,
  nodeChannel,
  onTemplateChange,
}) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id ?? "";
  const { data: templates, isLoading: isTemplatesLoading } = useFetchDripTemplateQuery(
    { companyId: companyId || undefined },
    { skip: !companyId }
  );
  const [selectedTemplate, setSelectedTemplate] = useState<DripTemplate | null>(null);
  const [subject, setSubject] = useState<string>("");
  const [emailBody, setEmailBody] = useState<string>("");
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState<boolean>(false);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [isMergeTagDropdownOpen, setIsMergeTagDropdownOpen] = useState<boolean>(false);
  const templateDropdownRef = useRef<HTMLDivElement>(null);
  const mergeTagDropdownRef = useRef<HTMLDivElement>(null);

  // Find current template based on template_id or template_variable_id
  const currentTemplate = useMemo(() => {
    if (!templates) return null;

    // First, try to find by template_id if provided
    if (templateId) {
      const templateById = templates.find((t) => t.id === templateId);
      if (templateById) return templateById;
    }

    // Then, try to find by matching template_variable_id with template id
    if (templateVariableId) {
      const templateById = templates.find((t) => t.id === templateVariableId);
      if (templateById) return templateById;
    }

    return null;
  }, [templateId, templateVariableId, templates]);

  // Initialize selected template when modal opens
  useEffect(() => {
    if (isOpen && templates && templates.length > 0) {
      if (currentTemplate) {
        setSelectedTemplate(currentTemplate);
        // Initialize subject and body from current template output_format
        const subjectFormat = currentTemplate.output_format.find((format) => format.key === "subject");
        const bodyFormat = currentTemplate.output_format.find(
          (format) => format.key === "full_email" || format.key === "message" || format.key === "body"
        );
        setSubject(subjectFormat?.template || "");
        setEmailBody(bodyFormat?.template || "");
      } else if (!selectedTemplate) {
        setSelectedTemplate(templates[0]);
        // Initialize subject and body from first template
        const subjectFormat = templates[0].output_format.find((format) => format.key === "subject");
        const bodyFormat = templates[0].output_format.find(
          (format) => format.key === "full_email" || format.key === "message" || format.key === "body"
        );
        setSubject(subjectFormat?.template || "");
        setEmailBody(bodyFormat?.template || "");
      }
    }
  }, [isOpen, templates, currentTemplate, templateVariableId]);

  // Group templates by category
  const templatesByCategory = useMemo(() => {
    if (!templates) return {};
    const grouped: Record<string, DripTemplate[]> = {};
    templates.forEach((template) => {
      const category = template.category || "General";
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(template);
    });
    return grouped;
  }, [templates]);

  const categories = useMemo(() => Object.keys(templatesByCategory), [templatesByCategory]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (templateDropdownRef.current && !templateDropdownRef.current.contains(event.target as Node)) {
        setIsTemplateDropdownOpen(false);
        setHoveredCategory(null);
      }
      if (mergeTagDropdownRef.current && !mergeTagDropdownRef.current.contains(event.target as Node)) {
        setIsMergeTagDropdownOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isOpen]);

  const handleSave = () => {
    if (selectedTemplate && onTemplateChange) {
      // Pass the template ID and keep the original template_variable_id for reference
      onTemplateChange(selectedTemplate.id, templateVariableId || "");
    }
    onClose();
  };

  const handleTemplateSelect = useCallback((template: DripTemplate) => {
    setSelectedTemplate(template);
    setIsTemplateDropdownOpen(false);
    setHoveredCategory(null);
    // Initialize subject and body from template output_format
    const subjectFormat = template.output_format.find((format) => format.key === "subject");
    const bodyFormat = template.output_format.find(
      (format) => format.key === "full_email" || format.key === "message" || format.key === "body"
    );
    setSubject(subjectFormat?.template || "");
    setEmailBody(bodyFormat?.template || "");
  }, []);

  const handleUnlinkTemplate = () => {
    setSelectedTemplate(null);
    setSubject("");
    setEmailBody("");
  };

  const handleWriteWithAI = () => {
    // TODO: Implement AI content generation
    console.log("Write with AI clicked");
  };

  const handleGenerateSubjectWithAI = () => {
    // TODO: Implement AI subject generation
    console.log("Generate subject with AI clicked");
  };

  const handleInsertMergeTag = (tag: string) => {
    setEmailBody((prev) => prev + ` {{${tag}}}`);
    setIsMergeTagDropdownOpen(false);
  };

  const mergeTags = [
    "first_name",
    "last_name",
    "company_name",
    "job_title",
    "job_skill",
    "my_company_name",
    "sender_first_name",
  ];

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className={Styles.nodeTemplateModalOverlay} onClick={handleOverlayClick}>
      <div className={Styles.nodeTemplateModalContent}>
        <div className={Styles.nodeTemplateModalHeader}>
          <div className={Styles.nodeTemplateModalHeaderTitle}>
            <h3 className={Styles.nodeTemplateModalTitle}>
              Add Step 1: {capitalizeFirstLetter(nodeChannel)} Step - Auto
            </h3>
          </div>
          <button
            type="button"
            className={Styles.nodeTemplateModalCloseButton}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={24} />
          </button>
        </div>

        <div className={Styles.nodeTemplateModalBody}>
          {isTemplatesLoading ? (
            <div className={Styles.nodeTemplateModalLoadingSkeleton} aria-label="Loading templates">
              <div className={Styles.nodeTemplateModalSkeletonBar} />
              <div className={Styles.nodeTemplateModalSkeletonBar} />
              <div className={Styles.nodeTemplateModalSkeletonBar} style={{ width: "70%" }} />
            </div>
          ) : (
            <>
              {/* AI Help Section */}
              <div className={Styles.nodeTemplateModalAISection}>
                <p className={Styles.nodeTemplateModalAIText}>Let AI help you create your content</p>
                <button type="button" className={Styles.nodeTemplateModalAIButton} onClick={handleWriteWithAI}>
                  Write with AI
                </button>
              </div>

              {/* Selected Template Section */}
              <div className={Styles.nodeTemplateModalSelectedTemplate}>
                <span className={Styles.nodeTemplateModalSelectedTemplateLabel}>
                  Selected template: {selectedTemplate?.title || "None"}
                </span>
                {selectedTemplate && (
                  <button type="button" className={Styles.nodeTemplateModalUnlinkButton} onClick={handleUnlinkTemplate}>
                    Un-Link Template
                  </button>
                )}
              </div>

              {/* Subject Field */}
              <div className={Styles.nodeTemplateModalSubject}>
                <label className={Styles.nodeTemplateModalSubjectLabel}>Subject:</label>
                <div className={Styles.nodeTemplateModalSubjectInputWrapper}>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className={Styles.nodeTemplateModalSubjectInput}
                    placeholder="Enter email subject..."
                  />
                  <button
                    type="button"
                    className={Styles.nodeTemplateModalAIGenerateButton}
                    onClick={handleGenerateSubjectWithAI}
                  >
                    Generate with AI
                  </button>
                </div>
              </div>

              {/* Email Body Editor */}
              <div className={Styles.nodeTemplateModalEmailBody}>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className={Styles.nodeTemplateModalEmailBodyTextarea}
                  placeholder="Enter email body..."
                  rows={10}
                />
              </div>
            </>
          )}
        </div>

        {/* Bottom Toolbar */}
        <div className={Styles.nodeTemplateModalToolbar}>
          <div className={Styles.nodeTemplateModalToolbarLeft}>
            {/* Insert Merge Tag Dropdown */}
            <div className={Styles.nodeTemplateModalToolbarDropdown} ref={mergeTagDropdownRef}>
              <button
                type="button"
                className={Styles.nodeTemplateModalToolbarButton}
                onClick={() => setIsMergeTagDropdownOpen(!isMergeTagDropdownOpen)}
              >
                Insert merge-tag
                <ChevronDown size={16} />
              </button>
              {isMergeTagDropdownOpen && (
                <div className={Styles.nodeTemplateModalToolbarDropdownMenu}>
                  {mergeTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={Styles.nodeTemplateModalToolbarDropdownItem}
                      onClick={() => handleInsertMergeTag(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Select Template Dropdown */}
            <div className={Styles.nodeTemplateModalToolbarDropdown} ref={templateDropdownRef}>
              <button
                type="button"
                className={Styles.nodeTemplateModalToolbarButton}
                onClick={() => setIsTemplateDropdownOpen(!isTemplateDropdownOpen)}
              >
                Select template
                <ChevronDown size={16} />
              </button>
              {isTemplateDropdownOpen && (
                <div className={Styles.nodeTemplateModalToolbarDropdownMenu}>
                  {categories.map((category) => (
                    <div
                      key={category}
                      className={Styles.nodeTemplateModalToolbarDropdownCategory}
                      onMouseEnter={() => setHoveredCategory(category)}
                    >
                      <span>{category}</span>
                      <ChevronRight size={16} />
                      {hoveredCategory === category && (
                        <div className={Styles.nodeTemplateModalToolbarDropdownSubmenu}>
                          {templatesByCategory[category].map((template) => (
                            <button
                              key={template.id}
                              type="button"
                              className={Styles.nodeTemplateModalToolbarDropdownItem}
                              onClick={() => handleTemplateSelect(template)}
                            >
                              {template.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Formatting Icons */}
            <div className={Styles.nodeTemplateModalToolbarIcons}>
              <button type="button" className={Styles.nodeTemplateModalToolbarIconButton} title="Format text">
                <Type size={18} />
              </button>
              <button type="button" className={Styles.nodeTemplateModalToolbarIconButton} title="Insert link">
                <Link size={18} />
              </button>
              <button type="button" className={Styles.nodeTemplateModalToolbarIconButton} title="Insert image">
                <Image size={18} />
              </button>
            </div>
          </div>

          <div className={Styles.nodeTemplateModalToolbarRight}>
            <button type="button" className={Styles.nodeTemplateModalToolbarActionButton} onClick={onClose}>
              <ArrowLeft size={16} />
              Back
            </button>
            <button
              type="button"
              className={`${Styles.nodeTemplateModalToolbarActionButton} ${Styles.nodeTemplateModalToolbarActionButtonDanger}`}
            >
              <Trash2 size={16} />
              Delete Email
            </button>
            <button type="button" className={Styles.nodeTemplateModalToolbarActionButton}>
              <Eye size={16} />
              Preview Step
            </button>
            <button
              type="button"
              className={`${Styles.nodeTemplateModalToolbarActionButton} ${Styles.nodeTemplateModalToolbarActionButtonPrimary}`}
              onClick={handleSave}
            >
              Save Step
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default NodeTemplateModal;
