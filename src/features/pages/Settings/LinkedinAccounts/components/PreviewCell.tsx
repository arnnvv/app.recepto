import React, { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import Styles from "./PreviewCell.module.scss";

interface PreviewCellProps {
  profileUrl: string;
  vanity?: string | null;
}

const ensureLinkedinBadgeScriptLoaded = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof document === "undefined") {
      console.error("[LinkedIn Badge] document is undefined");
      reject(new Error("document is undefined"));
      return;
    }

    const existing = document.getElementById("linkedin-badge-script");
    if (existing) {
      console.log("[LinkedIn Badge] Script already loaded, calling LIRenderAll");
      if ((window as any).LIRenderAll) {
        (window as any).LIRenderAll();
        resolve();
      } else {
        console.warn("[LinkedIn Badge] Script exists but LIRenderAll not available yet");
        // Try again after a delay
        setTimeout(() => {
          if ((window as any).LIRenderAll) {
            (window as any).LIRenderAll();
            resolve();
          } else {
            reject(new Error("LIRenderAll not available"));
          }
        }, 1000);
      }
      return;
    }

    console.log("[LinkedIn Badge] Loading script from platform.linkedin.com");
    const script = document.createElement("script");
    script.id = "linkedin-badge-script";
    script.src = "https://platform.linkedin.com/badges/js/profile.js";
    script.async = true;
    script.defer = true;
    script.type = "text/javascript";

    script.onload = () => {
      console.log("[LinkedIn Badge] Script loaded successfully");
      if ((window as any).LIRenderAll) {
        console.log("[LinkedIn Badge] Calling LIRenderAll");
        (window as any).LIRenderAll();
        resolve();
      } else {
        console.warn("[LinkedIn Badge] Script loaded but LIRenderAll not found");
        // Wait a bit more for it to be available
        setTimeout(() => {
          if ((window as any).LIRenderAll) {
            (window as any).LIRenderAll();
            resolve();
          } else {
            reject(new Error("LIRenderAll not available after script load"));
          }
        }, 500);
      }
    };

    script.onerror = (error) => {
      console.error("[LinkedIn Badge] Failed to load script:", error);
      reject(new Error("Failed to load LinkedIn badge script"));
    };

    document.body.appendChild(script);
  });
};

const PreviewCell: React.FC<PreviewCellProps> = ({ profileUrl, vanity }) => {
  const badgeRef = useRef<HTMLDivElement>(null);
  const [showFallback, setShowFallback] = useState(false);
  const [badgeError, setBadgeError] = useState<string | null>(null);

  useEffect(() => {
    if (!vanity) {
      console.log("[LinkedIn Badge] No vanity URL extracted from:", profileUrl);
      setShowFallback(true);
      return;
    }

    console.log("[LinkedIn Badge] Attempting to render badge for vanity:", vanity);
    setShowFallback(false);
    setBadgeError(null);

    const loadBadge = async () => {
      try {
        await ensureLinkedinBadgeScriptLoaded();
        // Give it some time to render
        setTimeout(() => {
          const badgeElement = badgeRef.current?.querySelector(".LI-profile-badge");
          if (!badgeElement || badgeElement.children.length === 0) {
            console.warn("[LinkedIn Badge] Badge container found but no content rendered");
            setBadgeError("Badge failed to render");
            setShowFallback(true);
          } else {
            console.log("[LinkedIn Badge] Badge rendered successfully");
          }
        }, 2000);
      } catch (error) {
        console.error("[LinkedIn Badge] Error loading badge:", error);
        setBadgeError(error instanceof Error ? error.message : "Unknown error");
        setShowFallback(true);
      }
    };

    loadBadge();
  }, [vanity, profileUrl]);

  // Always show fallback if no vanity or if badge failed
  if (!vanity || showFallback) {
    return (
      <div className={Styles.previewCell}>
        <a href={profileUrl} target="_blank" rel="noopener noreferrer" className={Styles.link}>
          View profile <ExternalLink size={14} />
        </a>
        {badgeError && (
          <div className={Styles.errorHint} title={badgeError}>
            (Badge unavailable)
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={Styles.previewCell} ref={badgeRef}>
      <div
        key={vanity}
        className="badge-base LI-profile-badge"
        data-locale="en_US"
        data-type="HORIZONTAL"
        data-size="medium"
        data-theme="light"
        data-version="v1"
        data-vanity={vanity}
      >
        {/* Per LinkedIn docs, include an inner anchor element */}
        <a className="badge-base__link LI-simple-link" href={profileUrl} target="_blank" rel="noopener noreferrer">
          {profileUrl}
        </a>
      </div>
      {/* Fallback link as backup */}
      <a href={profileUrl} target="_blank" rel="noopener noreferrer" className={Styles.fallbackLink}>
        View profile <ExternalLink size={12} />
      </a>
    </div>
  );
};

export default PreviewCell;
