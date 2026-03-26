import clsx from "clsx";

/**
 * Enhanced className merger for CSS modules with variant support
 *
 * @param defaultClass - Default CSS module class
 * @param variantClass - Variant CSS module class
 * @param customModuleClass - Custom CSS module class
 * @param userClassName - User-provided className (highest priority)
 * @returns Merged className string
 */
export const mergeModuleClasses = (
  defaultClass: string,
  variantClass?: string,
  customModuleClass?: string,
  userClassName?: string
): string => {
  return clsx(defaultClass, variantClass, customModuleClass, userClassName);
};

/**
 * CSS Module variant selector utility
 *
 * @param styles - CSS module styles object
 * @param variant - Variant name
 * @param defaultVariant - Default variant to fall back to
 * @returns CSS module class string
 */
export const getVariantClass = (
  styles: Record<string, string>,
  variant?: string,
  defaultVariant: string = "default"
): string => {
  return styles[variant || defaultVariant] || styles[defaultVariant] || "";
};
