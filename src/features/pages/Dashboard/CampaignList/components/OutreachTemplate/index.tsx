import { memo } from "react";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";

interface OutreachTemplateProps {
  template: {
    id: string;
    name: string;
    description: string;
    category: string;
    outreach_type?: "fully_automated" | "semi_automated" | "manual";
  } | null;
}

const OutreachTemplate = memo(({ template }: OutreachTemplateProps) => {
  if (!template) {
    return (
      <div className={Styles.outreachTemplate}>
        <div className={Styles.noTemplate}>
          <span className={Styles.noTemplateText}>No template</span>
        </div>
      </div>
    );
  }

  const getOutreachIcons = () => {
    if (!template.outreach_type) return null;

    switch (template.outreach_type) {
      case "fully_automated":
        return (
          <span title="Fully Automated">
            <Icon
              icon="ri:message-ai-3-fill"
              width={20}
              height={20}
              style={{ color: "#b793ea" }}
              className={Styles.outreachTypeIcon}
            />
          </span>
        );
      case "manual":
        return (
          <span title="Manual">
            <Icon icon="twemoji:man-tipping-hand" width={20} height={20} className={Styles.outreachTypeIcon} />
          </span>
        );
      case "semi_automated":
        return (
          <span title="Semi-Automated">
            <Icon icon="twemoji:man-tipping-hand" width={16} height={16} className={Styles.outreachTypeIcon} />
            <Icon
              icon="ri:message-ai-3-fill"
              width={16}
              height={16}
              style={{ color: "#b793ea" }}
              className={Styles.outreachTypeIcon}
            />
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className={Styles.outreachTemplate}>
      <div className={Styles.templateInfo}>
        <div className={Styles.templateName}>
          {template.outreach_type && <div className={Styles.outreachTypeIcons}>{getOutreachIcons()}</div>}
          {template.name}
        </div>
        {/* <div className={Styles.templateCategory}>{template.category}</div> */}
      </div>
    </div>
  );
});

export default OutreachTemplate;
