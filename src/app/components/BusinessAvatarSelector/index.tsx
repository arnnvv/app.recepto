import React, { useState, useEffect } from "react";
import { createAvatarDataUrl } from "@utils/avatar/dicebear-avataaars";
import { generateAvatarFromSeed, avatarOptions } from "@utils/avatar/generateAvatarFromSeed";
import Styles from "./index.module.scss";

interface BusinessAvatarSelectorProps {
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
  onAvatarChange: (avatarProps: {
    avatarStyle?: string;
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
  }) => void;
  className?: string;
  showCustomize?: boolean;
  seed?: string;
}

const BusinessAvatarSelector: React.FC<BusinessAvatarSelectorProps> = ({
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
  onAvatarChange,
  className,
  showCustomize = true,
  seed,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (seed && seed.trim()) {
      const avatarConfig = generateAvatarFromSeed(seed);
      onAvatarChange(avatarConfig);
    }
  }, [seed, onAvatarChange]);

  const generateRandomAvatar = () => {
    const randomProps = {
      avatarStyle: avatarOptions.avatarStyles[Math.floor(Math.random() * avatarOptions.avatarStyles.length)],
      topType: avatarOptions.topTypes[Math.floor(Math.random() * avatarOptions.topTypes.length)],
      accessoriesType:
        avatarOptions.accessoriesTypes[Math.floor(Math.random() * avatarOptions.accessoriesTypes.length)],
      hairColor: avatarOptions.hairColors[Math.floor(Math.random() * avatarOptions.hairColors.length)],
      facialHairType: avatarOptions.facialHairTypes[Math.floor(Math.random() * avatarOptions.facialHairTypes.length)],
      clotheType: avatarOptions.clotheTypes[Math.floor(Math.random() * avatarOptions.clotheTypes.length)],
      clotheColor: avatarOptions.clotheColors[Math.floor(Math.random() * avatarOptions.clotheColors.length)],
      eyeType: avatarOptions.eyeTypes[Math.floor(Math.random() * avatarOptions.eyeTypes.length)],
      eyebrowType: avatarOptions.eyebrowTypes[Math.floor(Math.random() * avatarOptions.eyebrowTypes.length)],
      mouthType: avatarOptions.mouthTypes[Math.floor(Math.random() * avatarOptions.mouthTypes.length)],
      skinColor: avatarOptions.skinColors[Math.floor(Math.random() * avatarOptions.skinColors.length)],
    };
    onAvatarChange(randomProps);
  };

  const config = {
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
  };
  const previewSrc = createAvatarDataUrl(config, 120);

  return (
    <div className={`${Styles.businessAvatarSelector} ${className || ""}`}>
      <div className={Styles.businessAvatarSelectorPreview}>
        <img src={previewSrc} alt="Avatar preview" width={120} height={120} />
      </div>

      <div className={Styles.businessAvatarSelectorActions}>
        <button className={Styles.businessAvatarSelectorButton} onClick={generateRandomAvatar} type="button">
          Generate Random Avatar
        </button>
        {showCustomize && (
          <button className={Styles.businessAvatarSelectorButton} onClick={() => setIsOpen(!isOpen)} type="button">
            {isOpen ? "Hide" : "Customize"} Avatar
          </button>
        )}
      </div>

      {isOpen && (
        <div className={Styles.businessAvatarSelectorCustomize}>
          <div className={Styles.businessAvatarSelectorSection}>
            <label className={Styles.businessAvatarSelectorLabel}>Hair Style</label>
            <select
              value={topType}
              onChange={(e) => onAvatarChange({ topType: e.target.value })}
              className={Styles.businessAvatarSelectorSelect}
            >
              {avatarOptions.topTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replace(/([A-Z])/g, " $1").trim()}
                </option>
              ))}
            </select>
          </div>

          <div className={Styles.businessAvatarSelectorSection}>
            <label className={Styles.businessAvatarSelectorLabel}>Hair Color</label>
            <select
              value={hairColor}
              onChange={(e) => onAvatarChange({ hairColor: e.target.value })}
              className={Styles.businessAvatarSelectorSelect}
            >
              {avatarOptions.hairColors.map((color) => (
                <option key={color} value={color}>
                  {color.replace(/([A-Z])/g, " $1").trim()}
                </option>
              ))}
            </select>
          </div>

          <div className={Styles.businessAvatarSelectorSection}>
            <label className={Styles.businessAvatarSelectorLabel}>Clothing</label>
            <select
              value={clotheType}
              onChange={(e) => onAvatarChange({ clotheType: e.target.value })}
              className={Styles.businessAvatarSelectorSelect}
            >
              {avatarOptions.clotheTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replace(/([A-Z])/g, " $1").trim()}
                </option>
              ))}
            </select>
          </div>

          <div className={Styles.businessAvatarSelectorSection}>
            <label className={Styles.businessAvatarSelectorLabel}>Clothing Color</label>
            <select
              value={clotheColor}
              onChange={(e) => onAvatarChange({ clotheColor: e.target.value })}
              className={Styles.businessAvatarSelectorSelect}
            >
              {avatarOptions.clotheColors.map((color) => (
                <option key={color} value={color}>
                  {color.replace(/([A-Z])/g, " $1").trim()}
                </option>
              ))}
            </select>
          </div>

          <div className={Styles.businessAvatarSelectorSection}>
            <label className={Styles.businessAvatarSelectorLabel}>Skin Color</label>
            <select
              value={skinColor}
              onChange={(e) => onAvatarChange({ skinColor: e.target.value })}
              className={Styles.businessAvatarSelectorSelect}
            >
              {avatarOptions.skinColors.map((color) => (
                <option key={color} value={color}>
                  {color.replace(/([A-Z])/g, " $1").trim()}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
};

export default BusinessAvatarSelector;
