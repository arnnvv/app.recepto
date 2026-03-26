import React from "react";
import { createAvatarDataUrl } from "@utils/avatar/dicebear-avataaars";
import Styles from "./index.module.scss";

interface BusinessAvatarProps {
  personaName?: string;
  avatarStyle: string;
  topType: string;
  accessoriesType: string;
  hairColor: string;
  facialHairType: string;
  clotheType: string;
  clotheColor: string;
  eyeType: string;
  eyebrowType: string;
  mouthType: string;
  skinColor: string;
  size?: number;
  showName?: boolean;
  className?: string;
}

const BusinessAvatar: React.FC<BusinessAvatarProps> = ({
  personaName,
  topType,
  accessoriesType,
  hairColor,
  facialHairType,
  clotheType,
  clotheColor,
  eyeType,
  eyebrowType,
  mouthType,
  skinColor,
  size = 80,
  showName = true,
  className,
}) => {
  const src = createAvatarDataUrl(
    {
      topType,
      accessoriesType,
      hairColor,
      facialHairType,
      clotheType,
      clotheColor,
      eyeType,
      eyebrowType,
      mouthType,
      skinColor,
    },
    size
  );

  return (
    <div className={`${Styles.businessAvatar} ${className || ""}`}>
      <div className={Styles.businessAvatarImage}>
        <img src={src} alt="" width={size} height={size} />
      </div>
      {showName && personaName && (
        <div className={Styles.businessAvatarName}>
          <span className={Styles.businessAvatarLabel}>Profile:</span>
          <span className={Styles.businessAvatarValue}>{personaName}</span>
        </div>
      )}
    </div>
  );
};

export default BusinessAvatar;
