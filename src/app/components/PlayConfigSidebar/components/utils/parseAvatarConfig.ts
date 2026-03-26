export const parseAvatarConfig = (avatarSeed: string) => {
  try {
    return JSON.parse(avatarSeed || "{}");
  } catch {
    return {
      avatarStyle: "Transparent",
      topType: "ShortHairShortFlat",
      accessoriesType: "Blank",
      hairColor: "BrownDark",
      facialHairType: "Blank",
      clotheType: "Hoodie",
      clotheColor: "Blue01",
      eyeType: "Happy",
      eyebrowType: "Default",
      mouthType: "Smile",
      skinColor: "Light",
    };
  }
};
