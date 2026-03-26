import React, { useState } from "react";
import { Search, X, Plus, Check } from "lucide-react";
import Styles from "./index.module.scss";
import { TemplateDrip } from "@services/api/backend/outreach";
import { getTemplateCardBackground } from "@utils/template-card-backgrounds";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";

interface TemplateListProps {
  templates: TemplateDrip[];
  selectedTemplateId: string | null;
  currentTemplateId: string | null;
  onSelectTemplate: (templateId: string) => void;
  onCreateNew: () => void;
  isLoading?: boolean;
}

const TemplateList: React.FC<TemplateListProps> = ({
  templates,
  selectedTemplateId,
  currentTemplateId,
  onSelectTemplate,
  onCreateNew,
  isLoading = false,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTemplates = !searchQuery.trim()
    ? templates
    : templates.filter(
        (t) =>
          t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.description.toLowerCase().includes(searchQuery.toLowerCase())
      );

  // Get channel icon
  const getChannelIcon = (channel: string) => {
    switch (channel.toLowerCase()) {
      case "linkedin":
        return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.channelIcon} />;
      case "email":
        return <img src={IconMail} alt="Email" className={Styles.channelIcon} />;
      case "phone":
        return <img src={IconPhone} alt="Phone" className={Styles.channelIcon} />;
      case "whatsapp":
        return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.channelIcon} />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className={Styles.templateList}>
        <div className={Styles.header}>
          <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonTitle}`} />
          <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonCount}`} />
        </div>
        <div className={Styles.searchContainer}>
          <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonSearch}`} />
        </div>
        <div className={Styles.cardList}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={Styles.loadingSkeletonCard}>
              <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonCardIcon}`} />
              <div className={Styles.loadingSkeletonCardContent}>
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonCardTitle}`} />
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonCardDesc}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.templateList}>
      {/* Header */}
      <div className={Styles.header}>
        <h3 className={Styles.title}>Templates</h3>
        <span className={Styles.count}>{templates.length}</span>
      </div>

      {/* Search */}
      <div className={Styles.searchContainer}>
        <Search size={16} className={Styles.searchIcon} />
        <input
          type="text"
          className={Styles.searchInput}
          placeholder="Search templates..."
          aria-label="Search templates"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button className={Styles.clearButton} onClick={() => setSearchQuery("")} type="button">
            <X size={14} />
          </button>
        )}
      </div>

      {/* Template Cards */}
      <div className={Styles.cardList}>
        {/* Create New Card */}
        <button className={Styles.createCard} onClick={onCreateNew} type="button">
          <Plus size={20} />
          <span>Create New Template</span>
        </button>

        {/* Template Cards */}
        {filteredTemplates.length === 0 ? (
          <div className={Styles.emptyState}>
            <p>No templates found</p>
          </div>
        ) : (
          filteredTemplates.map((template) => {
            const isSelected = template.id === selectedTemplateId;
            const isCurrent = template.id === currentTemplateId;

            return (
              <button
                key={template.id}
                className={`${Styles.templateCard} ${isSelected ? Styles.selected : ""} ${
                  isCurrent ? Styles.current : ""
                }`}
                onClick={() => onSelectTemplate(template.id)}
                style={{
                  backgroundImage: `url(${getTemplateCardBackground(template.name)})`,
                }}
                type="button"
              >
                {isCurrent && (
                  <div className={Styles.currentBadge}>
                    <Check size={10} />
                    <span>Current</span>
                  </div>
                )}
                <div className={Styles.cardContent}>
                  <div className={Styles.templateName}>{template.name}</div>
                  <div className={Styles.channelFlow}>
                    {template.channels.map((channel, idx) => (
                      <React.Fragment key={channel}>
                        {getChannelIcon(channel)}
                        {idx < template.channels.length - 1 && <span className={Styles.channelArrow}>→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
                {isSelected && (
                  <div className={Styles.selectedIndicator}>
                    <Check size={14} />
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default TemplateList;
