export type LanguageGroup = "pinoy" | "english";

export type GenreId =
  | "pinoy-drama"
  | "horror"
  | "explainer"
  | "comedy"
  | "mystery-maps"
  | "zack-explainers"
  | "life-stories";

export type BackgroundId =
  | "rice-field"
  | "rice-field-harvest"
  | "sari-sari-store"
  | "bahay-kubo"
  | "vintage-hall"
  | "clock-3am"
  | "bedroom-candle"
  | "night-street"
  | "bedroom-night"
  | "kitchen-warm"
  | "church-plaza"
  | "studio-cream"
  | "dark-forest"
  | "ocean-map"
  | "black-title";

export type WeatherEffect = "none" | "rain" | "sunset" | "night-tint";

export type CameraMotion =
  | "static"
  | "zoom-in"
  | "zoom-out"
  | "pan-left"
  | "pan-right"
  | "shake";

export type ShotType =
  | "wide"
  | "medium"
  | "closeup"
  | "extreme-closeup"
  | "low-angle"
  | "over-shoulder"
  | "insert";

export type ShotTarget = "far-left" | "left" | "center" | "right" | "far-right";

export interface ShotCut {
  /** Start time within the scene as fraction (0..1), e.g., 0, 0.45, 0.78 */
  startRatio: number;
  shot: ShotType;
  /** Target position OR characterId to focus the camera on */
  target?: ShotTarget;
  focusActor?: string;
  /** Optional smooth camera drift during this cut */
  drift?: "push-in" | "pull-out" | "static";
  /** Transition style from previous cut (default: "smooth") */
  transition?: "smooth" | "cut";
  /** Smooth transition duration in frames (default: 10) */
  transitionFrames?: number;
}

export interface SfxCue {
  /** Path inside public/ (e.g. "audio/sfx/thunder-boom.mp3") or short pack name (e.g. "thunder-boom") */
  file: string;
  /** Delay in seconds from the start of the scene (default 0) */
  delaySec?: number;
  /** Playback volume 0..1 (default 0.45) */
  volume?: number;
  /** Loop throughout the scene (useful for rain-loop, clock-tick, heartbeat) */
  loop?: boolean;
}

export type Expression =
  | "neutral"
  | "happy"
  | "laugh"
  | "sad"
  | "scared"
  | "shocked"
  | "angry"
  | "crying"
  | "smug"
  | "grit"
  | "nervous"
  | "wink"
  | "ghost";

export type CharacterPose =
  | "idle"
  | "walk"
  | "wave"
  | "hold-phone"
  | "hold-candle"
  | "hold-suitcase"
  | "hold-sprayer"
  | "point"
  | "think"
  | "arms-crossed";

export type HairStyle =
  | "tuft"
  | "bun"
  | "bun-hairpin"
  | "curly"
  | "neat"
  | "bald-beard"
  | "side-hair"
  | "long"
  | "elder";

export type HatStyle =
  | "none"
  | "straw-hat"
  | "salakot"
  | "cap"
  | "top-hat"
  | "nurse-cap";

export type OutfitStyle =
  | "hoodie"
  | "farmer-vest"
  | "polo"
  | "floral"
  | "jersey"
  | "suit"
  | "apron"
  | "plain";

export interface CharacterProfile {
  name: string;
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  shirtColor: string;
  accentColor?: string;
  outfit?: OutfitStyle;
  hat?: HatStyle;
  hatColor?: string;
  hasGlasses?: boolean;
  hasMustache?: boolean;
  hasWrinkles?: boolean;
  jerseyNumber?: string;
  apronText?: string;
}

export interface SceneActor {
  characterId: string;
  position: "left" | "center" | "right" | "far-left" | "far-right";
  expression?: Expression;
  pose?: CharacterPose;
  /**
   * IMPORTANT ACTING RULE:
   * - Set `speaking: false` (default) when NARRATOR is speaking (character acts silently!).
   * - Set `speaking: true` ONLY when THIS character is speaking direct dialogue!
   */
  speaking?: boolean;
  /**
   * Optional exact dialogue spoken by this character in this scene.
   * Drives accurate vowel/syllable viseme lip-sync (A, E, I, O, U, M/B/P, closed)!
   */
  dialogueText?: string;
  /** Optional start/end fraction (0..1) inside the scene when dialogue mouth moves */
  dialogueStartRatio?: number;
  dialogueEndRatio?: number;
  /** Comic reaction fx */
  sweat?: boolean;
  reactionMark?: "none" | "!" | "?" | "anger";
  scale?: number;
  flipX?: boolean;
}

export interface PhoneComment {
  author: string;
  text: string;
  likes?: string;
}

export interface PhoneMessage {
  sender: "them" | "me";
  text: string;
}

export interface PhoneOverlay {
  type: "fb-post" | "messenger" | "incoming-call" | "list-scroll";
  author?: string;
  timeAgo?: string;
  postText?: string;
  cardHeadline?: string;
  cardSubtext?: string;
  likesStart?: number;
  likesEnd?: number;
  sharesText?: string;
  comments?: PhoneComment[];
  contactName?: string;
  messages?: PhoneMessage[];
  showTyping?: boolean;
  showSeen?: boolean;
  listTitle?: string;
  listItems?: string[];
  highlightIndex?: number;
}

export interface FbLiveOverlay {
  viewersStart: number;
  viewersEnd: number;
  viewerLabel?: string;
  comments: string[];
}

export interface SignboardOverlay {
  title: string;
  subtitle?: string;
  accentColor?: string;
}

export interface LineGraphOverlay {
  title?: string;
  startLabel: string;
  endLabel: string;
  points: number[];
}

export interface KineticOverlay {
  popText?: string;
  popColor?: string;
  stampText?: string;
  lowerThirdName?: string;
  lowerThirdRole?: string;
  thoughtText?: string;
  chapterTitle?: string;
  chapterSub?: string;
  badgeNumber?: string;
  badgeLabel?: string;
  vsLeft?: string;
  vsRight?: string;
}

export interface MapOverlay {
  locationName: string;
  distanceLabel?: string;
  counterStart?: number;
  counterEnd?: number;
  counterSuffix?: string;
  iconType?: "boat" | "iss" | "helicopter" | "pin";
  dangerZone?: boolean;
  impacts?: boolean;
  subtitleTag?: string;
}

export interface CctvOverlay {
  cameraLabel?: string;
  startHour?: number;
  startMin?: number;
  startSec?: number;
}

export interface EpisodeScene {
  id: string;
  durationSec: number;
  narration: string;
  background: BackgroundId;
  /** Optional 3D-rendered / illustrated image path inside public/ (e.g. "scenes/palayan-3d.png") for photoreal 2.5D depth! */
  backgroundImage?: string;
  weather?: WeatherEffect;
  lightning?: boolean;
  storeName?: string;
  foregroundGrass?: boolean;
  ducksCount?: number;
  camera?: CameraMotion;
  /** Film cinematography framing (Mang Ussop / Aling Nena style): wide, medium, closeup, extreme-closeup, low-angle, over-shoulder, insert */
  shot?: ShotType;
  /** Focus target position for closeups / over-shoulder shots */
  shotTarget?: ShotTarget;
  /** Focus by characterId (automatically resolves that actor's position in this scene) */
  focusActor?: string;
  /** Optional 2-4s intra-scene film shot cuts (e.g. closeup on speaker -> reaction shot -> wide) */
  shotCuts?: ShotCut[];
  blurBg?: boolean;
  actors?: SceneActor[];
  phoneOverlay?: PhoneOverlay;
  fbLiveOverlay?: FbLiveOverlay;
  signboardOverlay?: SignboardOverlay;
  lineGraphOverlay?: LineGraphOverlay;
  cctvOverlay?: CctvOverlay;
  kineticOverlay?: KineticOverlay;
  mapOverlay?: MapOverlay;
  /** Single SFX file/alias or array of timed SFX cues */
  sfx?: string | SfxCue | SfxCue[];
  /** Optional looping ambient SFX (e.g. "rain-loop", "clock-tick", or "none" to disable auto rain SFX) */
  ambientSfx?: string;
  ambientVolume?: number;
}

export interface CaptionWord {
  text: string;
  startSec: number;
  endSec: number;
}

export interface EpisodeData {
  id: string;
  title: string;
  language: LanguageGroup;
  genre: GenreId;
  fps?: number;
  voice?: string;
  voiceRate?: string;
  audioFile?: string;
  bgmFile?: string;
  bgmVolume?: number;
  characters: Record<string, CharacterProfile>;
  scenes: EpisodeScene[];
  captions?: CaptionWord[];
}
