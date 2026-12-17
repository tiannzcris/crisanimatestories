import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  CharacterPose,
  CharacterProfile,
  Expression,
} from "../../types/episode";

export type Viseme = "closed" | "A" | "E" | "O" | "M" | "wide";

interface OvalCharacterProps {
  profile: CharacterProfile;
  expression?: Expression;
  pose?: CharacterPose;
  speaking?: boolean;
  dialogueText?: string;
  dialogueStartRatio?: number;
  dialogueEndRatio?: number;
  sceneDurationFrames?: number;
  sweat?: boolean;
  reactionMark?: "none" | "!" | "?" | "anger";
  scale?: number;
  flipX?: boolean;
}

/**
 * Converts spoken Tagalog / English dialogue text into a frame-accurate sequence of visemes.
 * Characters only animate their mouths when `speaking === true` (direct character dialogue).
 * During narration (`speaking === false`), the character performs silent acting & reactions!
 */
const textToVisemes = (text: string): Viseme[] => {
  const clean = text.toLowerCase().replace(/[^a-z0-9\s.,!?'-]/g, "");
  const seq: Viseme[] = [];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === " ") {
      seq.push("closed");
    } else if (ch === "." || ch === "," || ch === "!" || ch === "?") {
      seq.push("closed", "closed");
    } else if ("mbp".includes(ch)) {
      seq.push("M");
    } else if ("ou".includes(ch)) {
      seq.push("O");
    } else if ("ei".includes(ch)) {
      seq.push("E");
    } else if (ch === "a") {
      seq.push("A");
    } else if ("fvszth".includes(ch)) {
      seq.push("wide");
    }
  }
  return seq.length > 0 ? seq : ["A", "O", "M", "E", "closed"];
};

export const OvalCharacter: React.FC<OvalCharacterProps> = ({
  profile,
  expression = "neutral",
  pose = "idle",
  speaking = false,
  dialogueText = "",
  dialogueStartRatio = 0.05,
  dialogueEndRatio = 0.92,
  sceneDurationFrames = 120,
  sweat = false,
  reactionMark = "none",
  scale = 1,
  flipX = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Smooth spring entry + lively acting motion
  const enter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 115, mass: 0.8 },
  });

  const isWalking = pose === "walk";
  const walkCycle = isWalking ? Math.sin(frame * 0.28) : 0;
  const walkBob = isWalking ? Math.abs(Math.sin(frame * 0.28)) * 3.5 : 0;
  // Subtle calm upper-body breathing only (feet stay 100% planted on the ground!)
  const breath = Math.sin(frame / 22) * 0.9;

  // Calm, deliberate head tilt (no frantic jitter!)
  const headTilt = speaking
    ? Math.sin(frame * 0.14) * 1.8
    : expression === "wink" || expression === "smug"
    ? -3 + Math.sin(frame * 0.06) * 0.8
    : Math.sin(frame * 0.05) * 0.9;

  // Auto-blink every ~3.4 seconds (unless happy/laughing eyes are already arched)
  const blinkCycle = frame % Math.round(fps * 3.4);
  const isBlinking =
    blinkCycle >= Math.round(fps * 3.4) - 4 &&
    expression !== "happy" &&
    expression !== "laugh" &&
    expression !== "shocked";

  // Smooth syllable-paced Viseme Lip-Sync (held ~5 frames per mouth shape so it never jitters!)
  let activeViseme: Viseme = "closed";
  let isMouthActiveNow = false;

  if (speaking) {
    const startF = Math.floor(sceneDurationFrames * dialogueStartRatio);
    const endF = Math.floor(sceneDurationFrames * dialogueEndRatio);
    if (frame >= startF && frame <= endF) {
      const visemes = textToVisemes(dialogueText);
      const framesPerShape = 5;
      const stepIdx = Math.floor((frame - startF) / framesPerShape);
      const totalSteps = Math.max(1, Math.floor((endF - startF) / framesPerShape));
      const idx = Math.min(
        visemes.length - 1,
        Math.floor((stepIdx / totalSteps) * visemes.length)
      );
      activeViseme = visemes[idx];
      isMouthActiveNow = activeViseme !== "closed";
    }
  }

  const waveAngle = Math.sin(frame * 0.22) * 12;
  const tearY = interpolate(frame % 36, [0, 35], [0, 26]);
  const tearOpacity = interpolate(frame % 36, [0, 8, 28, 35], [0, 1, 1, 0]);
  const sweatY = interpolate(frame % 42, [0, 41], [0, 14]);

  const outline = "#111111";
  const outfit = profile.outfit ?? (profile.apronText ? "apron" : "hoodie");
  const hat = profile.hat ?? "none";

  const renderHair = () => {
    switch (profile.hairStyle) {
      case "bun":
      case "bun-hairpin":
        return (
          <g>
            <circle cx="110" cy="40" r="24" fill={profile.hairColor} stroke={outline} strokeWidth="5" />
            {profile.hairStyle === "bun-hairpin" && (
              <g>
                <line x1="114" y1="42" x2="150" y2="24" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" />
                <circle cx="152" cy="23" r="6" fill="#FACC15" stroke={outline} strokeWidth="2" />
              </g>
            )}
            <path
              d="M52 98 C54 46, 166 46, 168 98 C144 76, 76 76, 52 98 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="5"
            />
          </g>
        );
      case "elder":
        return (
          <g>
            <path
              d="M52 104 C50 68, 72 54, 88 54 L82 96 C70 98, 58 102, 52 104 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="4"
            />
            <path
              d="M168 104 C170 68, 148 54, 132 54 L138 96 C150 98, 162 102, 168 104 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="4"
            />
          </g>
        );
      case "side-hair":
        return (
          <g>
            <path
              d="M46 112 C44 68, 62 56, 76 62 L68 118 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="4.5"
            />
            <path
              d="M174 112 C176 68, 158 56, 144 62 L152 118 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="4.5"
            />
          </g>
        );
      case "curly":
        return (
          <g fill={profile.hairColor} stroke={outline} strokeWidth="5">
            <circle cx="58" cy="84" r="22" />
            <circle cx="68" cy="58" r="22" />
            <circle cx="96" cy="46" r="24" />
            <circle cx="126" cy="48" r="24" />
            <circle cx="152" cy="62" r="22" />
            <circle cx="162" cy="86" r="22" />
          </g>
        );
      case "bald-beard":
        return (
          <g>
            <path
              d="M56 112 C56 160, 164 160, 164 112 C152 132, 68 132, 56 112 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="4.5"
            />
            <path
              d="M60 76 C75 56, 145 56, 160 76"
              fill="none"
              stroke={profile.hairColor}
              strokeWidth="12"
              strokeLinecap="round"
            />
          </g>
        );
      case "long":
        return (
          <path
            d="M46 100 C42 150, 48 188, 62 204 L158 204 C172 188, 178 150, 174 100 C172 44, 48 44, 46 100 Z"
            fill={profile.hairColor}
            stroke={outline}
            strokeWidth="5"
          />
        );
      case "neat":
        return (
          <path
            d="M52 98 C54 46, 166 46, 168 98 C138 72, 82 72, 52 98 Z"
            fill={profile.hairColor}
            stroke={outline}
            strokeWidth="5"
          />
        );
      case "tuft":
      default:
        return (
          <g>
            <path
              d="M54 98 C54 48, 166 48, 166 98 C142 78, 78 78, 54 98 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="5"
            />
            <path
              d="M108 55 Q118 28, 134 40 Q120 45, 118 58 Z"
              fill={profile.hairColor}
              stroke={outline}
              strokeWidth="4"
            />
          </g>
        );
    }
  };

  const renderHat = () => {
    switch (hat) {
      case "straw-hat":
        // Mang Ussop iconic wide woven farmer straw hat!
        return (
          <g>
            <path
              d="M14 78 L78 46 L142 46 L206 78 Q110 92, 14 78 Z"
              fill={profile.hatColor || "#EAB308"}
              stroke={outline}
              strokeWidth="4.5"
            />
            <path
              d="M72 48 L82 28 L138 28 L148 48 Z"
              fill={profile.hatColor || "#CA8A04"}
              stroke={outline}
              strokeWidth="4.5"
            />
            {/* Woven straw ribs */}
            {[46, 74, 110, 146, 174].map((x) => (
              <line key={x} x1={x} y1="79" x2={110 + (x - 110) * 0.45} y2="47" stroke="#92400E" strokeWidth="2.2" />
            ))}
            {/* Dark hat ribbon + tie */}
            <rect x="73" y="42" width="74" height="9" rx="3" fill="#78350F" stroke={outline} strokeWidth="2.5" />
            <circle cx="136" cy="46" r="6" fill="#78350F" stroke={outline} strokeWidth="2.5" />
            <path d="M138 50 L158 64 M136 52 L148 70" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case "salakot":
        // Mang Berto classic Filipino domed salakot with gold finial!
        return (
          <g>
            <path
              d="M28 76 Q110 14, 192 76 Q110 92, 28 76 Z"
              fill={profile.hatColor || "#92400E"}
              stroke={outline}
              strokeWidth="5"
            />
            {/* Woven rattan lines */}
            <path d="M55 76 Q110 26, 165 76" fill="none" stroke="#451A03" strokeWidth="2.5" />
            <line x1="110" y1="30" x2="110" y2="82" stroke="#451A03" strokeWidth="2.5" />
            <line x1="78" y1="45" x2="64" y2="79" stroke="#451A03" strokeWidth="2.5" />
            <line x1="142" y1="45" x2="156" y2="79" stroke="#451A03" strokeWidth="2.5" />
            {/* Gold top finial */}
            <polygon points="110,14 103,32 117,32" fill="#FACC15" stroke={outline} strokeWidth="3" />
            {/* Chin strap */}
            <path d="M54 84 Q56 146, 110 162 Q164 146, 166 84" fill="none" stroke={outline} strokeWidth="2.5" />
          </g>
        );
      case "cap":
        return (
          <g>
            <path
              d="M52 76 C56 38, 164 38, 168 76 Z"
              fill={profile.hatColor || "#DC2626"}
              stroke={outline}
              strokeWidth="4.5"
            />
            <path
              d="M44 74 Q110 66, 194 74 Q170 86, 128 80 L44 74 Z"
              fill={profile.hatColor || "#B91C1C"}
              stroke={outline}
              strokeWidth="4.5"
            />
          </g>
        );
      case "top-hat":
        return (
          <g>
            <rect x="64" y="10" width="92" height="58" rx="6" fill="#451A03" stroke={outline} strokeWidth="4.5" />
            <rect x="64" y="54" width="92" height="10" fill="#92400E" />
            <rect x="40" y="64" width="140" height="12" rx="6" fill="#451A03" stroke={outline} strokeWidth="4.5" />
          </g>
        );
      case "nurse-cap":
        return (
          <g>
            <polygon points="62,64 78,28 142,28 158,64" fill="#FFFFFF" stroke={outline} strokeWidth="4" />
            <rect x="105" y="36" width="10" height="22" fill="#DC2626" />
            <rect x="99" y="42" width="22" height="10" fill="#DC2626" />
          </g>
        );
      default:
        return null;
    }
  };

  const renderEyes = () => {
    if (isBlinking) {
      return (
        <g stroke={outline} strokeWidth="4.5" strokeLinecap="round" fill="none">
          <line x1="80" y1="106" x2="96" y2="106" />
          <line x1="124" y1="106" x2="140" y2="106" />
        </g>
      );
    }

    if (expression === "happy" || expression === "laugh") {
      return (
        <g stroke={outline} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M78 109 Q88 94, 98 109" />
          <path d="M122 109 Q132 94, 142 109" />
        </g>
      );
    }

    if (expression === "wink") {
      return (
        <g>
          <ellipse cx="88" cy="105" rx="6.5" ry="8" fill={outline} />
          <circle cx="86" cy="102" r="2" fill="#FFFFFF" />
          <path d="M122 105 Q132 99, 142 105" fill="none" stroke={outline} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );
    }

    if (expression === "ghost") {
      // Hollow eerie dark eyes + heavy eyebags (Aling Nena horror reference!)
      return (
        <g>
          <ellipse cx="86" cy="105" rx="14" ry="16" fill="#0F172A" stroke={outline} strokeWidth="3.5" />
          <ellipse cx="134" cy="105" rx="14" ry="16" fill="#0F172A" stroke={outline} strokeWidth="3.5" />
          <circle cx="86" cy="104" r="3" fill="#CBD5E1" opacity="0.65" />
          <circle cx="134" cy="104" r="3" fill="#CBD5E1" opacity="0.65" />
          <path d="M72 124 Q86 131, 100 124" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <path d="M120 124 Q134 131, 148 124" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    }

    if (expression === "scared" || expression === "shocked") {
      return (
        <g>
          <circle cx="88" cy="105" r="12" fill="#FFFFFF" stroke={outline} strokeWidth="3.5" />
          <circle cx="132" cy="105" r="12" fill="#FFFFFF" stroke={outline} strokeWidth="3.5" />
          <circle cx="88" cy="105" r="4" fill={outline} />
          <circle cx="132" cy="105" r="4" fill={outline} />
        </g>
      );
    }

    if (expression === "grit" || expression === "smug") {
      return (
        <g>
          <ellipse cx="88" cy="106" rx="7" ry="6" fill={outline} />
          <ellipse cx="132" cy="106" rx="7" ry="6" fill={outline} />
          <line x1="76" y1="99" x2="100" y2="102" stroke={profile.skinColor} strokeWidth="5" />
          <line x1="144" y1="99" x2="120" y2="102" stroke={profile.skinColor} strokeWidth="5" />
          <line x1="77" y1="98" x2="99" y2="101" stroke={outline} strokeWidth="4" strokeLinecap="round" />
          <line x1="143" y1="98" x2="121" y2="101" stroke={outline} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    }

    return (
      <g>
        <ellipse cx="88" cy="105" rx="6.5" ry="8.5" fill={outline} />
        <ellipse cx="132" cy="105" rx="6.5" ry="8.5" fill={outline} />
        <circle cx="86" cy="102" r="2.2" fill="#FFFFFF" />
        <circle cx="130" cy="102" r="2.2" fill="#FFFFFF" />
      </g>
    );
  };

  const renderBrows = () => {
    switch (expression) {
      case "angry":
      case "grit":
        return (
          <g stroke={outline} strokeWidth="5" strokeLinecap="round">
            <line x1="74" y1="86" x2="99" y2="94" />
            <line x1="146" y1="86" x2="121" y2="94" />
          </g>
        );
      case "sad":
      case "crying":
      case "scared":
      case "nervous":
        return (
          <g stroke={outline} strokeWidth="4.2" strokeLinecap="round">
            <line x1="76" y1="94" x2="96" y2="86" />
            <line x1="144" y1="94" x2="124" y2="86" />
          </g>
        );
      case "smug":
      case "wink":
        return (
          <g stroke={outline} strokeWidth="4.5" strokeLinecap="round">
            <line x1="77" y1="88" x2="97" y2="86" />
            <line x1="122" y1="92" x2="144" y2="86" />
          </g>
        );
      default:
        return (
          <g stroke={outline} strokeWidth="4" strokeLinecap="round">
            <line x1="78" y1="89" x2="96" y2="89" />
            <line x1="124" y1="89" x2="142" y2="89" />
          </g>
        );
    }
  };

  const renderMouth = () => {
    // 1. DIRECT CHARACTER DIALOGUE -> Accurate Viseme Mouth Shapes!
    if (speaking && isMouthActiveNow) {
      switch (activeViseme) {
        case "A":
          // Open rounded mouth with visible pink tongue (exact Mang Ussop / Berto dialogue style!)
          return (
            <g>
              <path
                d="M92 126 Q110 123, 128 126 Q128 148, 110 148 Q92 148, 92 126 Z"
                fill="#4A1216"
                stroke={outline}
                strokeWidth="3.8"
              />
              <path d="M98 143 Q110 135, 122 143 Q110 149, 98 143 Z" fill="#F87171" />
            </g>
          );
        case "O":
          // Rounded O vowel shape ("Ussop!", "Po!")
          return (
            <ellipse
              cx="110"
              cy="134"
              rx="10.5"
              ry="13"
              fill="#4A1216"
              stroke={outline}
              strokeWidth="3.8"
            />
          );
        case "E":
          // Wide E/I mouth with clean upper teeth
          return (
            <g>
              <path
                d="M90 128 Q110 126, 130 128 Q126 143, 110 143 Q94 143, 90 128 Z"
                fill="#4A1216"
                stroke={outline}
                strokeWidth="3.8"
              />
              <path d="M94 129 L126 129 L124 134 L96 134 Z" fill="#FFFFFF" />
            </g>
          );
        case "wide":
          return (
            <rect
              x="94"
              y="128"
              width="32"
              height="10"
              rx="5"
              fill="#FFFFFF"
              stroke={outline}
              strokeWidth="3.5"
            />
          );
        case "M":
        default:
          return (
            <line
              x1="96"
              y1="133"
              x2="124"
              y2="133"
              stroke={outline}
              strokeWidth="4.8"
              strokeLinecap="round"
            />
          );
      }
    }

    // 2. SILENT ACTING EXPRESSIONS (when Narrator is talking!)
    switch (expression) {
      case "laugh":
        return (
          <g>
            <path
              d="M88 124 L132 124 Q130 149, 110 149 Q90 149, 88 124 Z"
              fill="#4A1216"
              stroke={outline}
              strokeWidth="4"
            />
            <path d="M96 142 Q110 133, 124 142 Q110 149, 96 142 Z" fill="#FB7185" />
          </g>
        );
      case "happy":
      case "smug":
        return (
          <path
            d="M93 128 Q110 145, 127 128"
            fill="none"
            stroke={outline}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        );
      case "grit":
        // Iconic marites / kontrabida gritted-teeth grin from Mang Ussop reference!
        return (
          <g>
            <rect
              x="91"
              y="125"
              width="38"
              height="16"
              rx="7"
              fill="#FFFFFF"
              stroke={outline}
              strokeWidth="3.5"
            />
            <line x1="92" y1="133" x2="128" y2="133" stroke={outline} strokeWidth="2.5" />
            <line x1="101" y1="126" x2="101" y2="140" stroke={outline} strokeWidth="2.2" />
            <line x1="110" y1="126" x2="110" y2="140" stroke={outline} strokeWidth="2.2" />
            <line x1="119" y1="126" x2="119" y2="140" stroke={outline} strokeWidth="2.2" />
          </g>
        );
      case "nervous":
        // Wavy squiggly stressed mouth from Mang Berto & Semmelweis reference!
        return (
          <path
            d="M92 134 Q98 128, 104 134 T116 134 T128 134"
            fill="none"
            stroke={outline}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        );
      case "sad":
      case "crying":
      case "angry":
        return (
          <path
            d="M96 139 Q110 127, 124 139"
            fill="none"
            stroke={outline}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        );
      case "shocked":
      case "scared":
        return (
          <g>
            <ellipse
              cx="110"
              cy="135"
              rx="13"
              ry="15"
              fill="#4A1216"
              stroke={outline}
              strokeWidth="4"
            />
            <path d="M101 144 Q110 137, 119 144 Q110 150, 101 144 Z" fill="#F87171" />
          </g>
        );
      default:
        return (
          <line
            x1="98"
            y1="133"
            x2="122"
            y2="133"
            stroke={outline}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        );
    }
  };

  const renderOutfitDetails = () => {
    switch (outfit) {
      case "farmer-vest":
        return (
          <g>
            {/* Suspenders / farmer vest */}
            <rect x="82" y="180" width="56" height="72" rx="8" fill="#78350F" stroke={outline} strokeWidth="3.5" />
            <rect x="94" y="198" width="32" height="24" rx="4" fill="#92400E" stroke={outline} strokeWidth="2.8" />
            {/* Cross sling strap */}
            <line x1="78" y1="176" x2="144" y2="256" stroke="#FEF3C7" strokeWidth="5" />
            {/* Waist cloth sash */}
            <rect x="70" y="246" width="80" height="14" rx="5" fill="#F8FAFC" stroke={outline} strokeWidth="3" />
          </g>
        );
      case "polo":
        return (
          <g>
            {/* Button-up polo + pocket + belt (Mang Berto style) */}
            <line x1="110" y1="168" x2="110" y2="262" stroke={outline} strokeWidth="2.5" />
            {[188, 208, 228].map((y) => (
              <circle key={y} cx="110" cy={y} r="3" fill="#FFFFFF" stroke={outline} strokeWidth="1.5" />
            ))}
            <rect x="122" y="196" width="20" height="20" rx="3" fill={profile.accentColor || "#1D4ED8"} stroke={outline} strokeWidth="2.5" />
            <rect x="70" y="250" width="80" height="11" fill="#451A03" stroke={outline} strokeWidth="2.5" />
            <rect x="103" y="249" width="14" height="13" rx="2" fill="#FACC15" stroke={outline} strokeWidth="2" />
          </g>
        );
      case "floral":
        return (
          <g>
            {/* Pinoy daster floral pattern (Aling Precy style) */}
            {[
              [88, 194],
              [126, 192],
              [106, 218],
              [84, 240],
              [132, 238],
              [110, 254],
            ].map(([fx, fy], idx) => (
              <g key={idx}>
                <circle cx={fx} cy={fy} r="5.5" fill="#FFFFFF" opacity="0.92" />
                <circle cx={fx} cy={fy} r="2.2" fill="#FACC15" />
              </g>
            ))}
          </g>
        );
      case "jersey":
        return (
          <g>
            <path d="M90 168 Q110 184, 130 168" fill="none" stroke="#FFFFFF" strokeWidth="4" />
            <text
              x="110"
              y="234"
              textAnchor="middle"
              fontSize="44"
              fontWeight="900"
              fill={profile.accentColor || "#FACC15"}
              stroke={outline}
              strokeWidth="2"
              fontFamily="sans-serif"
            >
              {profile.jerseyNumber || "7"}
            </text>
          </g>
        );
      case "suit":
        return (
          <g>
            <polygon points="94,168 126,168 110,220" fill="#F8FAFC" stroke={outline} strokeWidth="3" />
            <polygon points="106,178 114,178 116,216 110,226 104,216" fill={profile.accentColor || "#DC2626"} />
          </g>
        );
      case "apron":
        return (
          <g>
            <rect x="79" y="182" width="62" height="82" rx="10" fill="#F8FAFC" stroke={outline} strokeWidth="3.5" />
            {profile.apronText && (
              <text
                x="110"
                y="206"
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="#1E293B"
                fontFamily="sans-serif"
              >
                {profile.apronText}
              </text>
            )}
          </g>
        );
      case "hoodie":
        return (
          <g>
            <line x1="98" y1="175" x2="98" y2="202" stroke={profile.accentColor || "#E2E8F0"} strokeWidth="3" strokeLinecap="round" />
            <line x1="122" y1="175" x2="122" y2="202" stroke={profile.accentColor || "#E2E8F0"} strokeWidth="3" strokeLinecap="round" />
            <path
              d="M84 226 L136 226 L142 260 L78 260 Z"
              fill={profile.accentColor || "#94A3B8"}
              opacity={0.35}
              stroke={outline}
              strokeWidth="3"
            />
          </g>
        );
      default:
        return null;
    }
  };

  const renderArms = () => {
    if (pose === "wave") {
      return (
        <g stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none">
          <path d="M72 195 Q55 225, 58 250" />
          <g transform={`translate(148, 195) rotate(${waveAngle - 35})`}>
            <path d="M0 0 Q28 -25, 36 -56" />
            <circle cx="36" cy="-58" r="8" fill={profile.skinColor} stroke={outline} strokeWidth="4" />
          </g>
        </g>
      );
    }
    if (pose === "hold-phone") {
      return (
        <g>
          <path d="M72 195 Q55 225, 62 248" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <path d="M148 195 Q176 196, 178 164" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <rect x="166" y="138" width="24" height="38" rx="5" fill="#1E293B" stroke={outline} strokeWidth="3.5" />
          <rect x="170" y="143" width="16" height="26" rx="2" fill="#93C5FD" />
          <circle cx="178" cy="166" r="7" fill={profile.skinColor} stroke={outline} strokeWidth="3.5" />
        </g>
      );
    }
    if (pose === "hold-candle") {
      const flicker = Math.sin(frame * 0.7) * 2.5;
      return (
        <g>
          <path d="M72 195 Q55 225, 62 248" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <path d="M148 195 Q176 202, 182 176" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          {/* Warm candle glow */}
          <circle cx="182" cy="134" r={34 + flicker * 2} fill="#FDE047" opacity="0.28" />
          {/* White candle stick */}
          <rect x="174" y="146" width="16" height="42" rx="3" fill="#F8FAFC" stroke={outline} strokeWidth="3" />
          {/* Flickering flame */}
          <path
            d={`M182 ${120 + flicker} Q192 134, 182 145 Q172 134, 182 ${120 + flicker}`}
            fill="#F59E0B"
            stroke="#FEF08A"
            strokeWidth="2"
          />
          <circle cx="182" cy="176" r="7" fill={profile.skinColor} stroke={outline} strokeWidth="3.5" />
        </g>
      );
    }
    if (pose === "hold-suitcase") {
      return (
        <g>
          <path d="M72 195 Q55 225, 62 248" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <path d="M148 195 Q168 226, 166 254" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <rect x="144" y="256" width="52" height="36" rx="6" fill="#92400E" stroke={outline} strokeWidth="3.5" />
          <line x1="158" y1="256" x2="158" y2="292" stroke="#FBBF24" strokeWidth="4" />
          <line x1="182" y1="256" x2="182" y2="292" stroke="#FBBF24" strokeWidth="4" />
          <path d="M161 256 L161 248 L179 248 L179 256" fill="none" stroke={outline} strokeWidth="3.5" />
        </g>
      );
    }
    if (pose === "hold-sprayer") {
      return (
        <g>
          <path d="M72 195 Q55 225, 62 248" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <path d="M148 195 Q176 206, 188 202" stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <line x1="186" y1="202" x2="216" y2="190" stroke="#334155" strokeWidth="4" />
          <circle cx="218" cy="189" r="3" fill="#E0F2FE" opacity={0.8} />
          <circle cx="225" cy="184" r="2.5" fill="#E0F2FE" opacity={0.6} />
          <circle cx="225" cy="194" r="2.5" fill="#E0F2FE" opacity={0.6} />
        </g>
      );
    }
    if (pose === "point") {
      return (
        <g stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none">
          <path d="M72 195 Q56 226, 62 252" />
          <path d="M148 195 Q176 196, 196 184" />
          <circle cx="198" cy="183" r="7.5" fill={profile.skinColor} stroke={outline} strokeWidth="4" />
        </g>
      );
    }
    if (pose === "think") {
      return (
        <g stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none">
          <path d="M72 195 Q56 226, 64 252" />
          <path d="M148 195 Q172 182, 140 150" />
          <circle cx="138" cy="148" r="7.5" fill={profile.skinColor} stroke={outline} strokeWidth="4" />
        </g>
      );
    }
    if (pose === "arms-crossed") {
      return (
        <g stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none">
          <path d="M72 196 Q90 222, 132 214" />
          <path d="M148 196 Q130 222, 88 214" />
        </g>
      );
    }
    return (
      <g stroke={outline} strokeWidth="6.5" strokeLinecap="round" fill="none">
        <path d={`M72 195 Q54 226, ${62 + walkCycle * 10} 254`} />
        <path d={`M148 195 Q166 226, ${158 - walkCycle * 10} 254`} />
        <circle cx={62 + walkCycle * 10} cy="256" r="7" fill={profile.skinColor} stroke={outline} strokeWidth="3.5" />
        <circle cx={158 - walkCycle * 10} cy="256" r="7" fill={profile.skinColor} stroke={outline} strokeWidth="3.5" />
      </g>
    );
  };

  return (
    <div
      style={{
        transform: `scale(${enter * scale}) scaleX(${flipX ? -1 : 1})`,
        transformOrigin: "bottom center",
        filter: "drop-shadow(0px 10px 14px rgba(0,0,0,0.45))",
      }}
    >
      <svg width="240" height="350" viewBox="-10 0 240 350">
        {/* Planted Ground Shadow — NEVER floats! */}
        <ellipse cx="110" cy="330" rx="56" ry="11" fill="rgba(0,0,0,0.42)" />

        {/* Stick Legs — Planted solidly on the ground unless walking */}
        <line
          x1="92"
          y1={264 + breath - walkBob}
          x2={90 + walkCycle * 10}
          y2="324"
          stroke={outline}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <line
          x1="128"
          y1={264 + breath - walkBob}
          x2={130 - walkCycle * 10}
          y2="324"
          stroke={outline}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <ellipse cx={84 + walkCycle * 10} cy="326" rx="11" ry="5" fill={outline} />
        <ellipse cx={136 - walkCycle * 10} cy="326" rx="11" ry="5" fill={outline} />

        {/* Upper Body + Head Group (only this subtly breathes; feet stay 100% planted!) */}
        <g transform={`translate(0, ${breath - walkBob})`}>
          {/* Long Hair Back Layer */}
          {profile.hairStyle === "long" && renderHair()}

          {/* Rounded Oval Torso */}
          <path
            d="M70 184 C66 238, 72 272, 110 272 C148 272, 154 238, 150 184 C146 162, 74 162, 70 184 Z"
            fill={profile.shirtColor}
            stroke={outline}
            strokeWidth="5.5"
          />

          {/* Story-Matched Outfit Details */}
          {renderOutfitDetails()}

          {/* Arms & Props */}
          {renderArms()}

          {/* Animated Head Group (slight calm tilt during acting & dialogue!) */}
          <g transform={`rotate(${headTilt}, 110, 158)`}>
            <ellipse
              cx="110"
              cy="108"
              rx="58"
              ry="54"
              fill={profile.skinColor}
              stroke={outline}
              strokeWidth="5.5"
            />

            {/* Optional Elder Wrinkles (Mang Ussop detail!) */}
            {profile.hasWrinkles && (
              <g stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.8">
                <path d="M62 104 Q66 108, 62 112" />
                <path d="M158 104 Q154 108, 158 112" />
                <path d="M74 126 Q70 138, 78 144" />
                <path d="M146 126 Q150 138, 142 144" />
              </g>
            )}

            {/* Hair Front */}
            {profile.hairStyle !== "long" && renderHair()}

            {/* Hat (Salakot / Straw Hat / Cap / Top Hat) */}
            {renderHat()}

            {/* Face */}
            {renderBrows()}
            {renderEyes()}

            {/* Optional Mustache (Mang Berto / Kapitan / Semmelweis!) */}
            {profile.hasMustache && (
              <path
                d="M92 123 Q101 115, 110 120 Q119 115, 128 123 Q119 126, 110 123 Q101 126, 92 123 Z"
                fill={profile.hairColor}
                stroke={outline}
                strokeWidth="2.5"
              />
            )}

            {renderMouth()}

            {/* Optional Glasses */}
            {profile.hasGlasses && (
              <g stroke="#1E293B" strokeWidth="3.8" fill="rgba(255,255,255,0.22)">
                <circle cx="88" cy="105" r="15" />
                <circle cx="132" cy="105" r="15" />
                <line x1="103" y1="105" x2="117" y2="105" />
              </g>
            )}

            {/* Animated Tears */}
            {expression === "crying" && (
              <g opacity={tearOpacity}>
                <path
                  d={`M82 ${116 + tearY} Q86 ${128 + tearY}, 82 ${131 + tearY} Q78 ${128 + tearY}, 82 ${116 + tearY}`}
                  fill="#7DD3FC"
                />
                <path
                  d={`M138 ${116 + tearY} Q142 ${128 + tearY}, 138 ${131 + tearY} Q134 ${128 + tearY}, 138 ${116 + tearY}`}
                  fill="#7DD3FC"
                />
              </g>
            )}

            {/* Cartoon Sweat Drop (Mang Berto / nervous acting!) */}
            {sweat && (
              <path
                d={`M166 ${74 + sweatY} Q175 ${90 + sweatY}, 166 ${95 + sweatY} Q157 ${90 + sweatY}, 166 ${74 + sweatY}`}
                fill="#7DD3FC"
                stroke={outline}
                strokeWidth="2.5"
              />
            )}

            {/* Comic Reaction Marks (! / ? / anger lines) */}
            {reactionMark === "!" && (
              <text x="174" y="64" fontSize="48" fontWeight="900" fill="#EF4444" stroke={outline} strokeWidth="2">
                !
              </text>
            )}
            {reactionMark === "?" && (
              <text x="170" y="64" fontSize="48" fontWeight="900" fill="#FACC15" stroke={outline} strokeWidth="2">
                ?
              </text>
            )}
            {reactionMark === "anger" && (
              <g stroke="#EF4444" strokeWidth="5" strokeLinecap="round">
                <line x1="50" y1="42" x2="36" y2="26" />
                <line x1="110" y1="30" x2="110" y2="10" />
                <line x1="170" y1="42" x2="184" y2="26" />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
