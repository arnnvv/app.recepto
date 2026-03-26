/**
 * Maps our avataaars-style config to DiceBear API options and builds avatar data URL.
 * Uses DiceBear HTTP API to avoid React compatibility issues with @gschoppe/avataaars.
 */

import { createAvatar } from "@dicebear/core";
import { avataaars } from "@dicebear/collection";

/** Our avatar config shape (matches BusinessAvatar props) */
export interface AvatarConfig {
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
}

/** Map our PascalCase topType to DiceBear top values */
const TOP_MAP: Record<string, string> = {
  NoHair: "shortCurly",
  Eyepatch: "shortCurly",
  Hat: "hat",
  Hijab: "hijab",
  Turban: "turban",
  WinterHat1: "winterHat1",
  WinterHat2: "winterHat02",
  WinterHat3: "winterHat03",
  WinterHat4: "winterHat04",
  LongHairBigHair: "bigHair",
  LongHairBob: "bob",
  LongHairBun: "bun",
  LongHairCurly: "curly",
  LongHairCurvy: "curvy",
  LongHairDreads: "dreads",
  LongHairFrida: "frida",
  LongHairFro: "fro",
  LongHairFroBand: "froBand",
  LongHairNotTooLong: "longButNotTooLong",
  LongHairShavedSides: "shavedSides",
  LongHairMiaWallace: "miaWallace",
  LongHairStraight: "straight01",
  LongHairStraight2: "straight02",
  LongHairStraightStrand: "straightAndStrand",
  ShortHairDreads01: "dreads01",
  ShortHairDreads02: "dreads02",
  ShortHairFrizzle: "frizzle",
  ShortHairShaggyMullet: "shaggyMullet",
  ShortHairShortCurly: "shortCurly",
  ShortHairShortFlat: "shortFlat",
  ShortHairShortRound: "shortRound",
  ShortHairShortWaved: "shortWaved",
  ShortHairSides: "sides",
  ShortHairTheCaesar: "theCaesar",
  ShortHairTheCaesarSidePart: "theCaesarAndSidePart",
};

const ACCESSORIES_MAP: Record<string, string | null> = {
  Blank: "round", // DiceBear needs at least one; we'll use accessoriesProbability 0
  Kurt: "kurt",
  Prescription01: "prescription01",
  Prescription02: "prescription02",
  Round: "round",
  Sunglasses: "sunglasses",
  Wayfarers: "wayfarers",
};

const CLOTHING_MAP: Record<string, string> = {
  BlazerShirt: "blazerAndShirt",
  BlazerSweater: "blazerAndSweater",
  CollarSweater: "collarAndSweater",
  GraphicShirt: "graphicShirt",
  Hoodie: "hoodie",
  Overall: "overall",
  ShirtCrewNeck: "shirtCrewNeck",
  ShirtScoopNeck: "shirtScoopNeck",
  ShirtVNeck: "shirtVNeck",
};

const EYES_MAP: Record<string, string> = {
  Close: "closed",
  Cry: "cry",
  Default: "default",
  Dizzy: "xDizzy",
  EyeRoll: "eyeRoll",
  Happy: "happy",
  Hearts: "hearts",
  Side: "side",
  Squint: "squint",
  Surprised: "surprised",
  Wink: "wink",
  WinkWacky: "winkWacky",
};

const EYEBROW_MAP: Record<string, string> = {
  Angry: "angry",
  AngryNatural: "angryNatural",
  Default: "default",
  DefaultNatural: "defaultNatural",
  FlatNatural: "flatNatural",
  RaisedExcited: "raisedExcited",
  RaisedExcitedNatural: "raisedExcitedNatural",
  SadConcerned: "sadConcerned",
  SadConcernedNatural: "sadConcernedNatural",
  UnibrowNatural: "unibrowNatural",
  UpDown: "upDown",
  UpDownNatural: "upDownNatural",
  FrownNatural: "frownNatural",
};

const MOUTH_MAP: Record<string, string> = {
  Concerned: "concerned",
  Default: "default",
  Disbelief: "disbelief",
  Eating: "eating",
  Grimace: "grimace",
  Sad: "sad",
  ScreamOpen: "screamOpen",
  Serious: "serious",
  Smile: "smile",
  Tongue: "tongue",
  Twinkle: "twinkle",
  Vomit: "vomit",
};

const FACIAL_HAIR_MAP: Record<string, string | null> = {
  Blank: "beardLight", // will use facialHairProbability 0
  BeardMedium: "beardMedium",
  BeardLight: "beardLight",
  BeardMagestic: "beardMajestic",
  MoustacheFancy: "moustacheFancy",
  MoustacheMagnum: "moustacheMagnum",
};

/** Hair/skin/cloth colors: our names -> DiceBear hex (no #) */
const HAIR_COLOR_MAP: Record<string, string> = {
  Auburn: "a55728",
  Black: "2c1b18",
  Blonde: "d6b370",
  BlondeGolden: "b58143",
  Brown: "724133",
  BrownDark: "4a312c",
  PastelPink: "f59797",
  Platinum: "e8e1e1",
  Red: "c93305",
  SilverGray: "ecdcbf",
};

const SKIN_COLOR_MAP: Record<string, string> = {
  Tanned: "fd9841",
  Yellow: "f8d25c",
  Pale: "ffdbb4",
  Light: "edb98a",
  Brown: "d08b5b",
  DarkBrown: "ae5d29",
  Black: "614335",
};

const CLOTHE_COLOR_MAP: Record<string, string> = {
  Black: "262e33",
  Blue01: "65c9ff",
  Blue02: "5199e4",
  Blue03: "25557c",
  Gray01: "929598",
  Gray02: "3c4f5c",
  Heather: "e6e6e6",
  PastelBlue: "b1e2ff",
  PastelGreen: "a7ffc4",
  PastelOrange: "ffdeb5",
  PastelRed: "ffafb9",
  PastelYellow: "ffffb1",
  Pink: "ff488e",
  Red: "ff5c5c",
  White: "ffffff",
};

/**
 * Generate avatar SVG data URL from our config.
 * Uses DiceBear avataaars style - same design as Pablo Stanley's Avataaars.
 */
export function createAvatarDataUrl(config: AvatarConfig, size = 80): string {
  const seed = [
    config.topType,
    config.accessoriesType,
    config.hairColor,
    config.facialHairType,
    config.clotheType,
    config.clotheColor,
    config.eyeType,
    config.eyebrowType,
    config.mouthType,
    config.skinColor,
  ].join("-");

  const top = TOP_MAP[config.topType] ?? "shortCurly";
  const clothing = CLOTHING_MAP[config.clotheType] ?? "hoodie";
  const eyes = EYES_MAP[config.eyeType] ?? "happy";
  const eyebrows = EYEBROW_MAP[config.eyebrowType] ?? "default";
  const mouth = MOUTH_MAP[config.mouthType] ?? "smile";
  const hairColor = HAIR_COLOR_MAP[config.hairColor] ?? "724133";
  const skinColor = SKIN_COLOR_MAP[config.skinColor] ?? "edb98a";
  const clothesColor = CLOTHE_COLOR_MAP[config.clotheColor] ?? "65c9ff";

  const opts: Record<string, unknown> = {
    seed,
    size,
    top: [top],
    clothing: [clothing],
    eyes: [eyes],
    eyebrows: [eyebrows],
    mouth: [mouth],
    hairColor: [hairColor],
    skinColor: [skinColor],
    clothesColor: [clothesColor],
    style: ["circle"],
    backgroundColor: ["transparent"],
  };

  const useEyepatch = config.topType === "Eyepatch";
  const accessories = ACCESSORIES_MAP[config.accessoriesType];
  if (useEyepatch || (accessories && config.accessoriesType !== "Blank")) {
    opts.accessories = [useEyepatch ? "eyepatch" : (accessories ?? "round")];
    opts.accessoriesProbability = 100;
  } else {
    opts.accessoriesProbability = 0;
  }

  const facialHair = FACIAL_HAIR_MAP[config.facialHairType];
  if (facialHair && config.facialHairType !== "Blank") {
    opts.facialHair = [facialHair];
    opts.facialHairProbability = 100;
  } else {
    opts.facialHairProbability = 0;
  }

  const avatar = createAvatar(avataaars, opts);
  const svg = avatar.toString();
  const base64 = btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${base64}`;
}
