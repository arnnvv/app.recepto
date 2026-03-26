import React from "react";
import { ArrowLeft } from "lucide-react";
import Button from "@components/Button";
import { ButtonVariant } from "@components/Button";
import "./index.scss";

interface BreadcrumbItem {
  label: string;
  icon?: React.ReactNode;
  href?: string;
  onClick?: () => void;
}

interface NavigationBreadcrumbProps {
  items: BreadcrumbItem[];
  backButtonProps?: {
    variant?: ButtonVariant;
    title?: string;
    style?: React.CSSProperties;
  };
  className?: string;
  onBack?: () => void;
}

const NavigationBreadcrumb: React.FC<NavigationBreadcrumbProps> = ({
  items,
  onBack,
  backButtonProps = {},
  className = "",
}) => {
  const {
    variant = "whiteOutline",
    title = "Go Back",
    style = { borderRadius: "12px" },
    ...otherBackButtonProps
  } = backButtonProps;

  return (
    <div className={`navigation-breadcrumb ${className}`}>
      {onBack && (
        <Button variant={variant} onClick={onBack} style={style} title={title} {...otherBackButtonProps}>
          <ArrowLeft />
        </Button>
      )}

      <div className="navigation-breadcrumb-path">
        {items.map((item, index) => (
          <React.Fragment key={index}>
            <div className="navigation-breadcrumb-item">
              {item.icon && <span className="navigation-breadcrumb-icon">{item.icon}</span>}
              {item.href ? (
                <a href={item.href} className="navigation-breadcrumb-link">
                  {item.label}
                </a>
              ) : item.onClick ? (
                <button onClick={item.onClick} className="navigation-breadcrumb-button">
                  {item.label}
                </button>
              ) : (
                <span className="navigation-breadcrumb-text">{item.label}</span>
              )}
            </div>
            {index < items.length - 1 && <span className="navigation-breadcrumb-separator">/</span>}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default NavigationBreadcrumb;
