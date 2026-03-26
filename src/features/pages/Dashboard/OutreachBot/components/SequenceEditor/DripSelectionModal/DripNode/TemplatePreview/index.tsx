import React from "react";
import { ExternalLink } from "lucide-react";
import Styles from "./index.module.scss";
import { OutreachTemplate } from "@app/services/api/backend/outreach";

interface TemplatePreviewProps {
  template: OutreachTemplate | null;
  templateVariableId: string | null;
  templateId: string | null;
  position: { x: number; y: number };
}

const TemplatePreview: React.FC<TemplatePreviewProps> = ({ template, templateVariableId, position }) => {
  // Find the matching step from the template
  const matchingStep = React.useMemo(() => {
    if (!template || !templateVariableId) return null;
    return (
      template.steps?.find(
        (step) => step.template_name === templateVariableId || step.step_name === templateVariableId
      ) || null
    );
  }, [template, templateVariableId]);

  // Extract content sections from template_content
  // Try to parse structured content or use the full content
  const parseContent = (content: string) => {
    if (!content) return { opener: "", offering: "", callToAction: "" };

    // Try to split by double newlines or common paragraph separators
    const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0);

    // If we have multiple paragraphs, distribute them
    if (paragraphs.length >= 3) {
      return {
        opener: paragraphs[0].trim(),
        offering: paragraphs[1].trim(),
        callToAction: paragraphs[2].trim(),
      };
    } else if (paragraphs.length === 2) {
      return {
        opener: paragraphs[0].trim(),
        offering: paragraphs[1].trim(),
        callToAction: "",
      };
    } else if (paragraphs.length === 1) {
      // Single paragraph - use it as opener
      return {
        opener: paragraphs[0].trim(),
        offering: "",
        callToAction: "",
      };
    }

    // Fallback: use the full content as opener
    return {
      opener: content.trim(),
      offering: "",
      callToAction: "",
    };
  };

  const contentSections = matchingStep?.template_content
    ? parseContent(matchingStep.template_content)
    : { opener: "", offering: "", callToAction: "" };

  if (!template && !templateVariableId) {
    return null;
  }

  return (
    <div
      className={Styles.templatePreview}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      <div className={Styles.templatePreviewContent}>
        {/* Subject Section */}
        <div className={Styles.templatePreviewSection}>
          <div className={Styles.templatePreviewLabel}>SUBJECT</div>
          <button type="button" className={Styles.templatePreviewButton}>
            <span className={Styles.templatePreviewButtonText}>Intent Based Subject</span>
            <ExternalLink size={14} className={Styles.templatePreviewButtonIcon} />
          </button>
          <div className={Styles.templatePreviewContentLine}>{matchingStep?.subject || ""}</div>
        </div>

        {/* Greeting Section */}
        <div className={Styles.templatePreviewSection}>
          <div className={Styles.templatePreviewLabel}>Hey</div>
          <button type="button" className={Styles.templatePreviewButton}>
            <span className={Styles.templatePreviewButtonText}>Person Name</span>
            <ExternalLink size={14} className={Styles.templatePreviewButtonIcon} />
          </button>
        </div>

        {/* Opener Paragraph */}
        <div className={Styles.templatePreviewSection}>
          <div className={Styles.templatePreviewContentBlock}>
            <button type="button" className={Styles.templatePreviewButton}>
              <span className={Styles.templatePreviewButtonText}>Opener Paragraph</span>
              <ExternalLink size={14} className={Styles.templatePreviewButtonIcon} />
            </button>
            <div className={Styles.templatePreviewContentLine}>{contentSections.opener || ""}</div>
          </div>
        </div>

        {/* Intent Based Offering Connection */}
        <div className={Styles.templatePreviewSection}>
          <div className={Styles.templatePreviewContentBlock}>
            <button type="button" className={Styles.templatePreviewButton}>
              <span className={Styles.templatePreviewButtonText}>Intent Based Offering Connection</span>
              <ExternalLink size={14} className={Styles.templatePreviewButtonIcon} />
            </button>
            <div className={Styles.templatePreviewContentLine}>{contentSections.offering || ""}</div>
          </div>
        </div>

        {/* Call To Action */}
        <div className={Styles.templatePreviewSection}>
          <div className={Styles.templatePreviewContentBlock}>
            <button type="button" className={Styles.templatePreviewButton}>
              <span className={Styles.templatePreviewButtonText}>Call To Action</span>
              <ExternalLink size={14} className={Styles.templatePreviewButtonIcon} />
            </button>
            <div className={Styles.templatePreviewContentLine}>{contentSections.callToAction || ""}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplatePreview;
