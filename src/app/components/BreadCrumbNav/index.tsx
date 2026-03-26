import React from "react";
import Styles from "./index.module.scss";
import { getPlayColorScheme } from "@utils/color-scheme";

interface BreadcrumbItem {
  icon?: React.ReactNode | string;
  name: string;
  id?: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: string;
  className?: string;
}

const BreadCrumb: React.FC<BreadcrumbProps> = ({ items, separator = "/", className = "" }) => {
  const colorItem = items[1];
  const colorScheme = getPlayColorScheme(colorItem?.id ?? colorItem?.name ?? "");
  return (
    <div className={`${Styles.breadcrumbContainer} ${className}`}>
      {items.map((item, index) => (
        <React.Fragment key={index}>
          <div className={`${Styles.breadcrumbItem} ${item.onClick ? Styles.clickable : ""}`} onClick={item.onClick}>
            {item.icon && typeof item.icon === "string" ? (
              <img className={Styles.breadcrumbIcon} src={item.icon} alt={item.name} />
            ) : (
              <div className={Styles.breadcrumbIconContainer} style={{ backgroundColor: colorScheme.primary }}>
                {item.icon}
              </div>
            )}
            <span className={Styles.breadcrumbName}>{item.name}</span>
          </div>
          {index < items.length - 1 && <span className={Styles.breadcrumbSeparator}>{separator}</span>}
        </React.Fragment>
      ))}
    </div>
  );
};

export default BreadCrumb;
