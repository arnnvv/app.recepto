/**
 * Generates consistent avatar configuration for avataaars library based on a seed string
 * This ensures the same seed always produces the same avatar appearance
 * @param seed - String used as seed for consistency (e.g., Customer Profile name)
 * @returns Avatar configuration object for avataaars library
 */

// Define arrays of options for each avatar feature (matching BusinessAvatarSelector options)
export const avatarOptions = {
  topTypes: [
    "NoHair",
    "Eyepatch",
    "Hat",
    "Hijab",
    "Turban",
    "WinterHat1",
    "WinterHat2",
    "WinterHat3",
    "WinterHat4",
    "LongHairBigHair",
    "LongHairBob",
    "LongHairBun",
    "LongHairCurly",
    "LongHairCurvy",
    "LongHairDreads",
    "LongHairFrida",
    "LongHairFro",
    "LongHairFroBand",
    "LongHairNotTooLong",
    "LongHairShavedSides",
    "LongHairMiaWallace",
    "LongHairStraight",
    "LongHairStraight2",
    "LongHairStraightStrand",
    "ShortHairDreads01",
    "ShortHairDreads02",
    "ShortHairFrizzle",
    "ShortHairShaggyMullet",
    "ShortHairShortCurly",
    "ShortHairShortFlat",
    "ShortHairShortRound",
    "ShortHairShortWaved",
    "ShortHairSides",
    "ShortHairTheCaesar",
    "ShortHairTheCaesarSidePart",
  ],
  hairColors: [
    "Auburn",
    "Black",
    "Blonde",
    "BlondeGolden",
    "Brown",
    "BrownDark",
    "PastelPink",
    "Platinum",
    "Red",
    "SilverGray",
  ],
  clotheTypes: [
    "BlazerShirt",
    "BlazerSweater",
    "CollarSweater",
    "GraphicShirt",
    "Hoodie",
    "Overall",
    "ShirtCrewNeck",
    "ShirtScoopNeck",
    "ShirtVNeck",
  ],
  clotheColors: [
    "Black",
    "Blue01",
    "Blue02",
    "Blue03",
    "Gray01",
    "Gray02",
    "Heather",
    "PastelBlue",
    "PastelGreen",
    "PastelOrange",
    "PastelRed",
    "PastelYellow",
    "Pink",
    "Red",
    "White",
  ],
  skinColors: ["Tanned", "Yellow", "Pale", "Light", "Brown", "DarkBrown", "Black"],
  eyeTypes: [
    "Close",
    "Cry",
    "Default",
    "Dizzy",
    "EyeRoll",
    "Happy",
    "Hearts",
    "Side",
    "Squint",
    "Surprised",
    "Wink",
    "WinkWacky",
  ],
  eyebrowTypes: [
    "Angry",
    "AngryNatural",
    "Default",
    "DefaultNatural",
    "FlatNatural",
    "RaisedExcited",
    "RaisedExcitedNatural",
    "SadConcerned",
    "SadConcernedNatural",
    "UnibrowNatural",
    "UpDown",
    "UpDownNatural",
  ],
  mouthTypes: [
    "Concerned",
    "Default",
    "Disbelief",
    "Eating",
    "Grimace",
    "Sad",
    "ScreamOpen",
    "Serious",
    "Smile",
    "Tongue",
    "Twinkle",
    "Vomit",
  ],
  facialHairTypes: ["Blank", "BeardMedium", "BeardLight", "BeardMagestic", "MoustacheFancy", "MoustacheMagnum"],
  accessoriesTypes: ["Blank", "Kurt", "Prescription01", "Prescription02", "Round", "Sunglasses", "Wayfarers"],
  avatarStyles: ["Transparent"],
};

export const generateAvatarFromSeed = (seed: string) => {
  // Simple hash function to generate consistent values
  const hashCode = (str: string): number => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  };

  const hash = hashCode(seed);

  // Generate consistent selections based on hash using bit shifting for different features
  const config = {
    avatarStyle: avatarOptions.avatarStyles[hash % avatarOptions.avatarStyles.length],
    topType: avatarOptions.topTypes[hash % avatarOptions.topTypes.length],
    accessoriesType: avatarOptions.accessoriesTypes[(hash >> 2) % avatarOptions.accessoriesTypes.length],
    hairColor: avatarOptions.hairColors[(hash >> 4) % avatarOptions.hairColors.length],
    facialHairType: avatarOptions.facialHairTypes[(hash >> 6) % avatarOptions.facialHairTypes.length],
    clotheType: avatarOptions.clotheTypes[(hash >> 8) % avatarOptions.clotheTypes.length],
    clotheColor: avatarOptions.clotheColors[(hash >> 10) % avatarOptions.clotheColors.length],
    eyeType: avatarOptions.eyeTypes[(hash >> 12) % avatarOptions.eyeTypes.length],
    eyebrowType: avatarOptions.eyebrowTypes[(hash >> 14) % avatarOptions.eyebrowTypes.length],
    mouthType: avatarOptions.mouthTypes[(hash >> 16) % avatarOptions.mouthTypes.length],
    skinColor: avatarOptions.skinColors[(hash >> 18) % avatarOptions.skinColors.length],
  };

  return config;
};

export const generateAvatarConfig = () => {
  return {
    avatarStyle: avatarOptions.avatarStyles[Math.floor(Math.random() * avatarOptions.avatarStyles.length)],
    topType: avatarOptions.topTypes[Math.floor(Math.random() * avatarOptions.topTypes.length)],
    accessoriesType: avatarOptions.accessoriesTypes[Math.floor(Math.random() * avatarOptions.accessoriesTypes.length)],
    hairColor: avatarOptions.hairColors[Math.floor(Math.random() * avatarOptions.hairColors.length)],
    facialHairType: avatarOptions.facialHairTypes[Math.floor(Math.random() * avatarOptions.facialHairTypes.length)],
    clotheType: avatarOptions.clotheTypes[Math.floor(Math.random() * avatarOptions.clotheTypes.length)],
    clotheColor: avatarOptions.clotheColors[Math.floor(Math.random() * avatarOptions.clotheColors.length)],
    eyeType: avatarOptions.eyeTypes[Math.floor(Math.random() * avatarOptions.eyeTypes.length)],
    eyebrowType: avatarOptions.eyebrowTypes[Math.floor(Math.random() * avatarOptions.eyebrowTypes.length)],
    mouthType: avatarOptions.mouthTypes[Math.floor(Math.random() * avatarOptions.mouthTypes.length)],
    skinColor: avatarOptions.skinColors[Math.floor(Math.random() * avatarOptions.skinColors.length)],
  };
};
