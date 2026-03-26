import styles from "./index.module.scss";

export interface TabOption<T = string | number> {
  value: T;
  label: string;
  icon?: string;
  activeIcon?: string;
  disabled?: boolean;
  className?: string;
}

export interface TabToggleProps<T = string | number> {
  options: TabOption<T>[];
  activeValue: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "small" | "medium" | "large";
  variant?: "bordered" | "underlined" | "filled";
  iconPosition?: "left" | "right";
  showIcons?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

export const TabToggle = <T extends string | number = string>({
  options,
  activeValue,
  onChange,
  className,
  size = "medium",
  variant = "underlined",
  iconPosition = "left",
  showIcons = true,
  disabled = false,
  fullWidth = false,
}: TabToggleProps<T>) => {
  const handleOptionClick = (value: T, optionDisabled?: boolean) => {
    if (disabled || optionDisabled) return;
    onChange(value);
  };

  const getOptionIcon = (option: TabOption<T>, isActive: boolean) => {
    if (!showIcons) return null;

    const iconSrc = isActive && option.activeIcon ? option.activeIcon : option.icon;
    if (!iconSrc) return null;

    return <img src={iconSrc} alt="" className={styles.tabToggleOptionIcon} />;
  };

  const containerClasses = [
    styles.tabToggle,
    styles[`tabToggle${size.charAt(0).toUpperCase() + size.slice(1)}`],
    styles[`tabToggle${variant.charAt(0).toUpperCase() + variant.slice(1)}`],
    fullWidth && styles.tabToggleFullWidth,
    disabled && styles.tabToggleDisabled,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={containerClasses}>
      {options.map((option) => {
        const isActive = option.value === activeValue;
        const isOptionDisabled = disabled || option.disabled;

        const optionClasses = [
          styles.tabToggleOption,
          isActive && styles.tabToggleOptionActive,
          isOptionDisabled && styles.tabToggleOptionDisabled,
          iconPosition === "right" && styles.tabToggleOptionIconRight,
          option.className,
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div
            key={String(option.value)}
            className={optionClasses}
            onClick={() => handleOptionClick(option.value, option.disabled)}
            role="tab"
            tabIndex={isOptionDisabled ? -1 : 0}
            aria-selected={isActive}
            aria-disabled={isOptionDisabled}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleOptionClick(option.value, option.disabled);
              }
            }}
          >
            {iconPosition === "left" && getOptionIcon(option, isActive)}
            <span className={styles.tabToggleOptionLabel}>{option.label}</span>
            {iconPosition === "right" && getOptionIcon(option, isActive)}
          </div>
        );
      })}
    </div>
  );
};

export default TabToggle;
