import React from "react";
import Styles from "./index.module.scss";

interface AvatarProps {
  name?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  primaryColor?: string;
  /** When provided, shows the image instead of initials. */
  src?: string | null;
}

const Avatar: React.FC<AvatarProps> = ({ name, size = "md", className = "", primaryColor, src }) => {
  const [imgError, setImgError] = React.useState(false);
  const hasValidImage = !!src && !imgError;

  const getInitials = (name: string): string => {
    if (!name || name.trim() === "") return "?";

    const words = name.trim().split(/\s+/);

    if (words.length === 1) {
      return words[0].charAt(0).toUpperCase();
    } else {
      return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
  };

  const getBackgroundColor = (name: string): string => {
    const colors = [
      "#E58EE5", // Light Purple (from screenshot)
      "#EF5F7C", // Pinkish Red (from screenshot)
      "#4299E1", // Lighter Blue (adjusted from Navy in screenshot)
      "#F99D85", // Coral/Light Orange (from screenshot)
      "#48BB78", // Soft Green
      "#F6AD55", // Amber
      "#9F7AEA", // Lavender
      "#A67C52", // Lighter Brown (adjusted from screenshot)
    ];

    // Simple hash function to ensure same name always gets same color
    let hash = 0;
    const safe = (name ?? "").toString();
    for (let i = 0; i < safe.length; i++) {
      hash = safe.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  const safeName = (name ?? "?").toString();
  const initials = getInitials(safeName);
  const backgroundColor = primaryColor || getBackgroundColor(safeName);

  const sizeClass =
    size === "xs"
      ? Styles.avatarXs
      : size === "sm"
        ? Styles.avatarSm
        : size === "lg"
          ? Styles.avatarLg
          : Styles.avatarMd;

  const rootClassName = [Styles.avatar, sizeClass, className].filter(Boolean).join(" ");

  if (hasValidImage) {
    return (
      <div className={rootClassName} title={safeName}>
        <img src={src ?? undefined} alt={name ?? ""} className={Styles.avatarImg} onError={() => setImgError(true)} />
      </div>
    );
  }

  return (
    <div className={rootClassName} style={{ backgroundColor }} title={safeName}>
      <span className={Styles.avatarInitials}>{initials}</span>
    </div>
  );
};

export default Avatar;
