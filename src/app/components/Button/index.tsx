import React, { forwardRef } from "react";
import clsx from "clsx";
import Styles from "./index.module.scss";
import { mergeModuleClasses, getVariantClass } from "@utils/classes/className";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "white"
  | "whiteOutline"
  | "primaryOutline"
  | "secondaryOutline"
  | "dangerOutline";

export type IconPosition = "left" | "right";

interface ButtonIconProps {
  src: string;
  alt?: string;
  position?: IconPosition;
  size?: number;
  className?: string;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
  size?: "small" | "medium" | "large";
  children?: React.ReactNode;
  className?: string;
  cssModuleClass?: string;
}
type ButtonComponent = React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>> & {
  Icon: React.FC<ButtonIconProps>;
};

const ButtonIcon: React.FC<ButtonIconProps> = ({ src, alt = "", size = 16, className }) => {
  return <img src={src} alt={alt} width={size} height={size} className={clsx(Styles.icon, className)} />;
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      fullWidth = false,
      loading = false,
      size = "medium",
      children,
      className,
      cssModuleClass,
      disabled,
      ...rest
    },
    ref
  ) => {
    const variantClass = getVariantClass(Styles, variant, "primary");
    const sizeClass = getVariantClass(Styles, size, "medium");

    const buttonClassName = mergeModuleClasses(
      clsx(Styles.default, variantClass, sizeClass, {
        [Styles.fullWidth]: fullWidth,
        [Styles.loading]: loading,
        [Styles.disabled]: disabled || loading,
      }),
      undefined,
      cssModuleClass,
      className
    );

    const childrenArray = React.Children.toArray(children);
    const iconElements: React.ReactElement[] = [];
    const textElements: React.ReactNode[] = [];

    childrenArray.forEach((child) => {
      if (React.isValidElement(child) && child.type === ButtonIcon) {
        iconElements.push(child);
      } else {
        textElements.push(child);
      }
    });

    const leftIcons = iconElements.filter((icon, index) => {
      const position = icon.props.position;
      return position === "left" || (position === undefined && index === 0);
    });

    const rightIcons = iconElements.filter((icon, index) => {
      const position = icon.props.position;
      return position === "right" || (position === undefined && index > 0 && iconElements.length > 1);
    });

    return (
      <button ref={ref} className={buttonClassName} disabled={disabled || loading} {...rest}>
        {leftIcons.length > 0 && <span className={Styles.iconContainer}>{leftIcons}</span>}

        {loading && (
          <span className={Styles.spinner}>
            <span className={Styles.spinnerDot}></span>
          </span>
        )}

        {textElements.length > 0 && !loading && <span className={Styles.content}>{textElements}</span>}

        {rightIcons.length > 0 && <span className={Styles.iconContainer}>{rightIcons}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";

const ButtonWithIcon: ButtonComponent = Button as ButtonComponent;
ButtonWithIcon.Icon = ButtonIcon;

export default ButtonWithIcon;
