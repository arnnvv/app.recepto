import Styles from "./index.module.scss";

export interface ElegantTabOption<T = string> {
  value: T;
  label: string;
  icon?: string;
  badge?: string | number;
  disabled?: boolean;
}

export interface ElegantTabToggleProps<T = string> {
  options: ElegantTabOption<T>[];
  activeValue: T;
  onChange: (value: T) => void;
  className?: string;
}

const ElegantTabToggle = <T extends string = string>({
  options,
  activeValue,
  onChange,
  className,
}: ElegantTabToggleProps<T>) => {
  const handleTabClick = (value: T, disabled?: boolean) => {
    if (disabled) return;
    onChange(value);
  };

  const containerClasses = [Styles.elegantTabToggle, className].filter(Boolean).join(" ");

  return (
    <div className={containerClasses}>
      {options.map((option) => {
        const isActive = option.value === activeValue;
        const isDisabled = option.disabled;

        const tabClasses = [
          Styles.elegantTabToggleTab,
          isActive && Styles.elegantTabToggleTabActive,
          isDisabled && Styles.elegantTabToggleTabDisabled,
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <button
            key={String(option.value)}
            className={tabClasses}
            onClick={() => handleTabClick(option.value, option.disabled)}
            disabled={isDisabled}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-disabled={isDisabled}
          >
            {option.icon && <img src={option.icon} alt="" className={Styles.elegantTabToggleTabIcon} />}

            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ElegantTabToggle;
