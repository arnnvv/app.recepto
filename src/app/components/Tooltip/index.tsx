import { PropsWithChildren, useState, useEffect, useId } from "react";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { ExternalLink } from "lucide-react";
import styles from "./index.module.scss";

type TooltipProps = {
  content?: React.ReactNode;
  // Enhanced tooltip props
  header?: string;
  description?: string;
  image?: {
    src: string;
    alt: string;
    blogLink?: string;
  };
  learnMore?: {
    text?: string;
    link?: string;
    external?: boolean;
  };
  placement?:
    | "top"
    | "bottom"
    | "left"
    | "right"
    | "top-start"
    | "top-end"
    | "bottom-start"
    | "bottom-end"
    | "left-start"
    | "left-end"
    | "right-start"
    | "right-end";
  disabled?: boolean;
  activated?: boolean;
  delayShow?: number;
  delayHide?: number;
  customStyles?: React.CSSProperties;
  noBorder?: boolean;
  noArrow?: boolean;
};

const Tooltip: React.FC<PropsWithChildren<TooltipProps>> = ({
  children,
  content,
  header,
  description,
  image,
  learnMore,
  placement = "top",
  disabled = false,
  activated = false,
  delayShow = 200,
  delayHide = 0,
  customStyles,
  noBorder = false,
  noArrow = false,
}) => {
  const [active, setActive] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const tooltipId = useId();

  useEffect(() => {
    const handleScroll = () => {
      if (active) {
        setActive(false);
      }
    };

    if (active) {
      window.addEventListener("scroll", handleScroll, true);
    }

    return () => {
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [active]);

  // Load image dimensions when image is provided
  useEffect(() => {
    if (!image?.src) {
      setImageDimensions(null);
      return;
    }

    const img = new Image();
    img.onload = () => {
      setImageDimensions({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      setImageDimensions(null);
    };
    img.src = image.src;
  }, [image?.src]);

  // If disabled, just return children without tooltip
  if (disabled) {
    return <>{children}</>;
  }

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const fallbackUrl = "https://recepto.ai/blogs";
    const targetUrl = image?.blogLink || fallbackUrl;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const handleLearnMoreClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const fallbackUrl = "https://recepto.ai/blogs";
    const targetUrl = learnMore?.link || fallbackUrl;
    if (learnMore?.external) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = targetUrl;
    }
  };

  // Calculate tooltip dimensions based on image aspect ratio
  const calculateTooltipDimensions = () => {
    const hasEnhancedContent = header || description || image || learnMore;

    if (!imageDimensions || !image) {
      return {
        maxWidth: hasEnhancedContent ? "280px" : "260px",
        imageHeight: "auto",
      };
    }

    const aspectRatio = imageDimensions.width / imageDimensions.height;
    const baseWidth = 280; // Base tooltip width
    const minImageHeight = 90; // Minimum image height
    const maxImageHeight = 180; // Maximum image height to prevent tooltip from being too tall
    const maxTooltipWidth = 350; // Maximum tooltip width for very wide images

    // Calculate dimensions based on aspect ratio to properly fit the image
    let tooltipWidth: number;
    let imageHeight: number;

    // Start with base width and calculate what height would be needed
    const calculatedHeight = baseWidth / aspectRatio;

    if (calculatedHeight > maxImageHeight) {
      // Image is too tall for base width - need to adjust
      // Calculate width based on max height
      imageHeight = maxImageHeight;
      tooltipWidth = imageHeight * aspectRatio;
      // But cap the width for very tall images
      if (tooltipWidth < baseWidth * 0.8) {
        tooltipWidth = baseWidth * 0.8;
        imageHeight = tooltipWidth / aspectRatio;
      }
    } else if (calculatedHeight < minImageHeight) {
      // Image is too short for base width - use min height
      imageHeight = minImageHeight;
      tooltipWidth = imageHeight * aspectRatio;
      // But ensure width doesn't exceed max for very wide images
      if (tooltipWidth > maxTooltipWidth) {
        tooltipWidth = maxTooltipWidth;
        imageHeight = tooltipWidth / aspectRatio;
      }
    } else {
      // Image fits well with base width
      tooltipWidth = baseWidth;
      imageHeight = calculatedHeight;
    }

    return {
      maxWidth: `${Math.round(tooltipWidth)}px`,
      imageHeight: `${Math.round(imageHeight)}px`,
    };
  };

  const tooltipDimensions = calculateTooltipDimensions();
  const isEnhanced = Boolean(header || description || image || learnMore);
  const tooltipWrapperClassName = noBorder
    ? [styles.tooltipWrapper, styles.tooltipWrapperNoBorder].join(" ")
    : styles.tooltipWrapper;
  const enhancedContent = isEnhanced ? (
    <div className={styles.enhancedTooltip}>
      {image && (
        <div
          className={`${styles.tooltipImage} ${image.blogLink ? styles.clickable : ""}`}
          onClick={image.blogLink ? handleImageClick : undefined}
          style={{
            height: tooltipDimensions.imageHeight,
          }}
        >
          <img src={image.src} alt={image.alt} />
          {image.blogLink && (
            <div className={styles.imageOverlay}>
              <ExternalLink size={16} />
            </div>
          )}
        </div>
      )}

      <div className={styles.tooltipBody}>
        {header && <h4 className={styles.tooltipHeader}>{header}</h4>}
        {description && <p className={styles.tooltipDescription}>{description}</p>}

        {learnMore && (
          <div className={styles.tooltipFooter}>
            <button className={styles.learnMoreButton} onClick={handleLearnMoreClick}>
              {learnMore.text || "Learn More"}
              {learnMore.external && <ExternalLink size={14} />}
            </button>
          </div>
        )}
      </div>
    </div>
  ) : (
    <div className={styles.tooltipSimpleContent}>{content}</div>
  );

  return (
    <>
      <div
        data-tooltip-id={tooltipId}
        data-tooltip-content=""
        className={styles.tooltip}
        onMouseEnter={() => setActive(true)}
        onMouseLeave={() => setActive(false)}
      >
        {children}
      </div>
      <ReactTooltip
        id={tooltipId}
        place={placement}
        render={() => (active ? enhancedContent : null)}
        isOpen={activated ? true : active ? true : undefined}
        delayShow={delayShow}
        delayHide={delayHide}
        className={tooltipWrapperClassName}
        style={{
          maxWidth: tooltipDimensions.maxWidth,
          width: image ? tooltipDimensions.maxWidth : "auto",
          ...customStyles,
        }}
        opacity={1}
        offset={12}
        noArrow={noArrow}
        border={noBorder ? undefined : "1px solid #E5E7EB"}
        clickable={false}
        float={false}
      />
    </>
  );
};

export default Tooltip;
