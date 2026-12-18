import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BackgroundId,
  CameraMotion,
  GenreId,
  WeatherEffect,
} from "../../types/episode";
import { GENRE_THEMES } from "../../themes/genreThemes";

interface SceneBackgroundProps {
  background: BackgroundId;
  backgroundImage?: string;
  genre: GenreId;
  weather?: WeatherEffect;
  storeName?: string;
  ducksCount?: number;
  camera?: CameraMotion;
  blur?: boolean;
  durationInFrames: number;
}

export const ForegroundDepthLayer: React.FC<{
  enabled?: boolean;
  weather?: WeatherEffect;
  lightning?: boolean;
  camera?: CameraMotion;
  durationInFrames: number;
}> = ({ enabled = false, weather = "none", lightning = false }) => {
  const frame = useCurrentFrame();
  // Brief crisp lightning flash (Aling Nena horror reference!)
  const lightningFlash =
    lightning && ((frame >= 14 && frame <= 17) || (frame >= 82 && frame <= 84))
      ? 0.65
      : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 25, overflow: "hidden" }}>
      {/* Subtle Atmospheric Depth Blur at Very Bottom Edge (replaces chunky cartoon grass strokes) */}
      {enabled && (
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0) 84%, rgba(12, 24, 14, 0.35) 100%)",
          }}
        />
      )}

      {/* Animated Rain Weather Layer + Puddle Ripples */}
      {weather === "rain" && (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="none">
          {Array.from({ length: 58 }).map((_, i) => {
            const rx = ((i * 97) % 1120) - 20;
            const ry = ((frame * 52 + i * 173) % 2100) - 100;
            return (
              <line
                key={i}
                x1={rx}
                y1={ry}
                x2={rx - 14}
                y2={ry + 82}
                stroke="rgba(203, 213, 225, 0.48)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            );
          })}
          {/* Ground puddle ripples */}
          {[220, 560, 860].map((px, idx) => {
            const p = ((frame + idx * 14) % 36) / 36;
            return (
              <ellipse
                key={px}
                cx={px}
                cy={1760 + (idx % 2) * 55}
                rx={18 + p * 68}
                ry={5 + p * 18}
                fill="none"
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth="3"
                opacity={1 - p}
              />
            );
          })}
        </svg>
      )}

      {/* Lightning Flash */}
      {lightningFlash > 0 && (
        <AbsoluteFill style={{ backgroundColor: "#F8FAFC", opacity: lightningFlash }} />
      )}

      {/* Golden Sunset Warm Atmospheric Tint */}
      {weather === "sunset" && (
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(251, 146, 60, 0.24) 0%, rgba(234, 88, 12, 0.14) 55%, rgba(15, 23, 42, 0.22) 100%)",
            mixBlendMode: "screen",
          }}
        />
      )}

      {weather === "night-tint" && (
        <AbsoluteFill
          style={{
            background: "rgba(15, 23, 42, 0.42)",
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export const SceneBackground: React.FC<SceneBackgroundProps> = ({
  background,
  backgroundImage,
  genre,
  weather = "none",
  storeName = "PRECY STORE",
  ducksCount = 0,
  camera = "zoom-in",
  blur = false,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const theme = GENRE_THEMES[genre];
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  let scale = 1.05;
  let tx = 0;
  let ty = 0;
  let rotateY = 0;

  if (camera === "zoom-in") {
    scale = interpolate(progress, [0, 1], [1.02, theme.defaultCameraZoom + 0.08]);
  } else if (camera === "zoom-out") {
    scale = interpolate(progress, [0, 1], [1.16, 1.03]);
  } else if (camera === "pan-left") {
    scale = 1.12;
    tx = interpolate(progress, [0, 1], [34, -34]);
    rotateY = interpolate(progress, [0, 1], [1.8, -1.8]);
  } else if (camera === "pan-right") {
    scale = 1.12;
    tx = interpolate(progress, [0, 1], [-34, 34]);
    rotateY = interpolate(progress, [0, 1], [-1.8, 1.8]);
  } else if (camera === "shake") {
    // Brief 12-frame impact punch only (decays smoothly to 0 — never an endless earthquake!)
    const decay = Math.max(0, 1 - frame / 12);
    scale = interpolate(progress, [0, 1], [1.06, 1.09]);
    tx = Math.sin(frame * 1.7) * 5 * decay;
    ty = Math.cos(frame * 2.1) * 3 * decay;
  }

  const flickerOpacity =
    theme.flicker && (frame % 47 === 0 || frame % 89 === 1) ? 0.16 : 0;

  const renderPalmTree = (x: number, y: number, h: number, flip = 1) => {
    const sway = Math.sin(frame * 0.05 + x) * 5;
    return (
      <g key={`palm-${x}-${y}`} transform={`translate(${x}, ${y})`}>
        <path
          d={`M0 0 Q${18 * flip} ${-h * 0.55}, ${10 * flip + sway} ${-h}`}
          fill="none"
          stroke="#5C4033"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <g transform={`translate(${10 * flip + sway}, ${-h})`}>
          {[-145, -100, -45, 10, 55, 110].map((ang) => (
            <path
              key={ang}
              d="M0 0 Q60 -32, 118 14 Q65 4, 0 0 Z"
              fill="#1E4D2B"
              stroke="#0F2D18"
              strokeWidth="2"
              transform={`rotate(${ang})`}
            />
          ))}
        </g>
      </g>
    );
  };

  const renderArt = () => {
    // 1. Optional Photorealistic / 3D-Rendered Background Image (2.5D Hybrid!)
    if (backgroundImage) {
      return (
        <Img
          src={staticFile(backgroundImage)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      );
    }

    // 2. Stylized 2.5D Procedural Vector Environments
    switch (background) {
      case "rice-field":
      case "rice-field-harvest": {
        const isGolden = background === "rice-field-harvest";
        const isSunset = weather === "sunset" || isGolden;
        const skyGrad = isSunset
          ? "linear-gradient(180deg, #93C5FD 0%, #FDBA74 52%, #FEF3C7 100%)"
          : weather === "rain"
          ? "linear-gradient(180deg, #475569 0%, #64748B 55%, #94A3B8 100%)"
          : "linear-gradient(180deg, #38BDF8 0%, #93C5FD 48%, #E0F2FE 100%)";

        return (
          <AbsoluteFill style={{ background: skyGrad }}>
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              {/* Atmospheric Sun Glow */}
              {weather !== "rain" && (
                <circle
                  cx={isSunset ? 1360 : 480}
                  cy={isSunset ? 340 : 210}
                  r="190"
                  fill={isSunset ? "#FDE047" : "#FFFFFF"}
                  opacity={isSunset ? 0.32 : 0.25}
                />
              )}

              {/* Soft Cartoon Clouds */}
              {weather !== "rain" && (
                <g fill="#FFFFFF" opacity={isSunset ? 0.55 : 0.78}>
                  <g transform={`translate(${260 + frame * 0.18}, 160)`}>
                    <ellipse cx="0" cy="0" rx="85" ry="26" />
                    <ellipse cx="-45" cy="-12" rx="45" ry="22" />
                    <ellipse cx="38" cy="-10" rx="50" ry="24" />
                  </g>
                  <g transform={`translate(${1460 - frame * 0.14}, 210)`}>
                    <ellipse cx="0" cy="0" rx="95" ry="28" />
                    <ellipse cx="-40" cy="-14" rx="50" ry="22" />
                    <ellipse cx="45" cy="-10" rx="46" ry="20" />
                  </g>
                </g>
              )}

              {/* Distant Misty Mountains (Layer 1) */}
              <path
                d="M-50 560 Q280 320, 620 490 T1320 410 T1980 510 L1980 680 L-50 680 Z"
                fill={isSunset ? "#8B7D6B" : "#6B8E7B"}
                opacity="0.58"
              />
              <path
                d="M-50 610 Q420 420, 860 540 T1640 460 T1980 560 L1980 710 L-50 710 Z"
                fill={isSunset ? "#7A6A4F" : "#4E7A5B"}
                opacity="0.72"
              />

              {/* Background Bahay Kubo Silhouette */}
              <g transform="translate(1220, 445) scale(0.85)">
                <polygon points="10,120 140,25 270,120" fill="#B4833E" stroke="#451A03" strokeWidth="5" />
                <rect x="42" y="120" width="196" height="120" fill="#9A6F38" stroke="#451A03" strokeWidth="5" />
                <rect x="75" y="148" width="54" height="52" fill="#291A0E" stroke="#451A03" strokeWidth="4" />
                <rect x="155" y="148" width="54" height="52" fill="#291A0E" stroke="#451A03" strokeWidth="4" />
                {/* Bamboo stilts */}
                <line x1="60" y1="240" x2="60" y2="295" stroke="#451A03" strokeWidth="10" />
                <line x1="220" y1="240" x2="220" y2="295" stroke="#451A03" strokeWidth="10" />
              </g>

              {/* Palm Trees */}
              {renderPalmTree(340, 660, 390, -1)}
              {renderPalmTree(1560, 665, 420, 1)}
              {renderPalmTree(920, 610, 220, 1)}

              {/* Perspective Rice Paddy Field with Sun Water Reflection */}
              <rect
                x="0"
                y="625"
                width="1920"
                height="245"
                fill={isGolden ? "#CA8A04" : "#3F6212"}
              />
              {/* Water shimmer bands */}
              <ellipse cx="960" cy="740" rx="760" ry="48" fill="#BAE6FD" opacity={isGolden ? 0.14 : 0.25} />
              {/* Paddy dike perspective grid lines */}
              {[320, 640, 960, 1280, 1600].map((x) => (
                <line
                  key={x}
                  x1={960 + (x - 960) * 0.45}
                  y1={625}
                  x2={x}
                  y2={865}
                  stroke="#365314"
                  strokeWidth="6"
                  opacity="0.55"
                />
              ))}

              {/* Swimming Ducks in the Rice Field (Mang Ussop detail!) */}
              {ducksCount > 0 &&
                Array.from({ length: Math.min(ducksCount, 12) }).map((_, i) => {
                  const dx = ((i * 155 + frame * (1.2 + (i % 3) * 0.5)) % 1720) + 100;
                  const dy = 680 + (i % 4) * 34;
                  const bob = Math.sin(frame * 0.2 + i) * 3;
                  const isWhite = i % 3 === 0;
                  return (
                    <g key={`duck-${i}`} transform={`translate(${dx}, ${dy + bob})`}>
                      <ellipse cx="0" cy="14" rx="22" ry="6" fill="rgba(186,230,253,0.4)" />
                      <ellipse cx="0" cy="6" rx="18" ry="11" fill={isWhite ? "#F8FAFC" : "#78350F"} stroke="#1C1917" strokeWidth="2.5" />
                      <circle cx="15" cy="-4" r="8" fill={isWhite ? "#F8FAFC" : "#5C2D0C"} stroke="#1C1917" strokeWidth="2.5" />
                      <polygon points="22,-5 32,-2 22,2" fill="#F59E0B" />
                    </g>
                  );
                })}

              {/* Barrio Dirt / Concrete Road + Cast Sunlight Shadow */}
              <rect x="0" y="845" width="1920" height="235" fill="#786A54" />
              <rect x="0" y="845" width="1920" height="16" fill="#4D5D32" />
              {/* Dramatic diagonal sunlight shadow lines across road */}
              <polygon points="140,860 440,860 180,1080 -120,1080" fill="rgba(15, 23, 42, 0.24)" />
              <polygon points="1220,860 1560,860 1320,1080 980,1080" fill="rgba(15, 23, 42, 0.24)" />
            </svg>
          </AbsoluteFill>
        );
      }

      case "sari-sari-store":
        return (
          <AbsoluteFill
            style={{
              background:
                weather === "night-tint"
                  ? "linear-gradient(180deg, #0F172A 0%, #1E293B 60%, #14532D 100%)"
                  : "linear-gradient(180deg, #7DD3FC 0%, #E0F2FE 55%, #4D7C0F 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              {/* Distant mountain & greenery */}
              <path d="M0 640 Q420 430, 920 580 T1920 530 L1920 820 L0 820 Z" fill="#3F6212" opacity="0.55" />
              {/* Sari-Sari Store Building (Precy Store style!) */}
              <g transform="translate(520, 260)">
                {/* Corrugated roof */}
                <polygon points="-40,95 440,15 920,95" fill="#166534" stroke="#052E16" strokeWidth="8" />
                {/* Main green wall */}
                <rect x="20" y="95" width="840" height="465" fill="#2F6F4E" stroke="#052E16" strokeWidth="8" />
                {/* Store Header Sign */}
                <rect x="110" y="112" width="660" height="68" rx="8" fill="#F8FAFC" stroke="#14532D" strokeWidth="5" />
                <text
                  x="440"
                  y="160"
                  textAnchor="middle"
                  fontSize="42"
                  fontWeight="900"
                  fill="#065F46"
                  fontFamily="sans-serif"
                  letterSpacing="2"
                >
                  {storeName}
                </text>
                {/* Window opening + colorful snacks inside */}
                <rect x="90" y="210" width="700" height="220" fill="#1E293B" stroke="#0F172A" strokeWidth="8" />
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
                  <rect
                    key={i}
                    x={115 + i * 54}
                    y={235 + (i % 2) * 72}
                    width="36"
                    height="52"
                    rx="5"
                    fill={["#EF4444", "#FACC15", "#3B82F6", "#EC4899", "#22C55E"][i % 5]}
                  />
                ))}
                {/* Window iron grills */}
                {[190, 290, 390, 490, 590, 690].map((gx) => (
                  <line key={gx} x1={gx} y1="210" x2={gx} y2="430" stroke="#0F172A" strokeWidth="5" />
                ))}
                <line x1="90" y1="320" x2="790" y2="320" stroke="#0F172A" strokeWidth="5" />
                {/* Wooden bench outside */}
                <rect x="120" y="495" width="640" height="26" rx="5" fill="#78350F" stroke="#451A03" strokeWidth="4" />
              </g>
              {/* Barrio Road */}
              <rect x="0" y="820" width="1920" height="260" fill="#6B5E4A" />
            </svg>
          </AbsoluteFill>
        );

      case "bahay-kubo":
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #1E3A5F 0%, #475569 55%, #1E293B 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              {renderPalmTree(260, 820, 520, -1)}
              {renderPalmTree(1640, 820, 540, 1)}
              {/* Large Detailed Nipa Hut */}
              <g transform="translate(460, 190)">
                <polygon points="0,240 500,20 1000,240" fill="#A16207" stroke="#451A03" strokeWidth="10" />
                <rect x="110" y="240" width="780" height="400" fill="#B4833E" stroke="#451A03" strokeWidth="10" />
                {/* Sawali diamond weave texture */}
                {Array.from({ length: 14 }).map((_, i) => (
                  <line
                    key={i}
                    x1={110 + i * 56}
                    y1={240}
                    x2={110 + i * 56}
                    y2={640}
                    stroke="#78350F"
                    strokeWidth="3"
                    opacity="0.45"
                  />
                ))}
                {/* Warm glowing windows */}
                <rect x="180" y="310" width="190" height="150" fill="#FDE047" opacity="0.72" stroke="#451A03" strokeWidth="8" />
                <rect x="630" y="310" width="190" height="150" fill="#FDE047" opacity="0.72" stroke="#451A03" strokeWidth="8" />
                {/* Bamboo doorway */}
                <rect x="435" y="320" width="130" height="320" fill="#5C3A21" stroke="#451A03" strokeWidth="8" />
              </g>
              <rect x="0" y="830" width="1920" height="250" fill="#2E3B23" />
            </svg>
          </AbsoluteFill>
        );

      case "vintage-hall":
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #422006 0%, #713F12 52%, #451A03 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              {/* Vintage Plaster Wall & Wood Ceiling Beams (1847 Vienna Semmelweis style) */}
              <rect x="0" y="0" width="1920" height="760" fill="#A89068" />
              {[220, 620, 1020, 1420].map((bx) => (
                <rect key={bx} x={bx} y="0" width="80" height="130" fill="#451A03" />
              ))}
              {/* Warm wall lanterns */}
              {[420, 1480].map((lx) => (
                <g key={lx}>
                  <circle cx={lx} cy="320" r="145" fill="#FDE047" opacity="0.22" />
                  <circle cx={lx} cy="320" r="24" fill="#FEF08A" />
                </g>
              ))}
              {/* Wooden Floor */}
              <rect x="0" y="760" width="1920" height="320" fill="#5C3A21" />
            </svg>
          </AbsoluteFill>
        );

      case "clock-3am": {
        const swing = Math.sin(frame * 0.14) * 18;
        const secAngle = frame * 6;
        if (!isVertical) {
          return (
            <AbsoluteFill style={{ backgroundColor: "#1E162B" }}>
              <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
                {/* Subtle vertical striped horror wallpaper */}
                {Array.from({ length: 28 }).map((_, i) => (
                  <rect key={i} x={i * 72} y="0" width="34" height="1080" fill="#271D38" opacity="0.65" />
                ))}
                {/* Subtle wall wainscoting */}
                <rect x="0" y="920" width="1920" height="160" fill="#171024" />
                <line x1="0" y1="920" x2="1920" y2="920" stroke="#312447" strokeWidth="6" />
                {/* Pendulum */}
                <g transform={`translate(960, 500) rotate(${swing})`}>
                  <line x1="0" y1="0" x2="0" y2="285" stroke="#4C1D95" strokeWidth="10" />
                  <circle cx="0" cy="295" r="38" fill="#D97706" stroke="#1E1B2E" strokeWidth="6" />
                </g>
                {/* 3:00 AM Wall Clock */}
                <circle cx="960" cy="390" r="210" fill="#78350F" stroke="#1E1B2E" strokeWidth="12" />
                <circle cx="960" cy="390" r="186" fill="#FEFCE8" stroke="#1E1B2E" strokeWidth="8" />
                {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, i) => {
                  const ang = ((i * 30 - 90) * Math.PI) / 180;
                  const nx = 960 + Math.cos(ang) * 146;
                  const ny = 390 + Math.sin(ang) * 146 + 13;
                  return (
                    <text key={n} x={nx} y={ny} textAnchor="middle" fontSize="36" fontWeight="900" fill="#1E1B2E" fontFamily="sans-serif">
                      {n}
                    </text>
                  );
                })}
                {/* Hour hand pointing at 3, Minute hand at 12 */}
                <line x1="960" y1="390" x2="1058" y2="390" stroke="#1E1B2E" strokeWidth="15" strokeLinecap="round" />
                <line x1="960" y1="390" x2="960" y2="256" stroke="#1E1B2E" strokeWidth="11" strokeLinecap="round" />
                {/* Sweeping Red Second Hand */}
                <g transform={`translate(960, 390) rotate(${secAngle})`}>
                  <line x1="0" y1="26" x2="0" y2="-158" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
                </g>
                <circle cx="960" cy="390" r="16" fill="#DC2626" stroke="#1E1B2E" strokeWidth="5" />
              </svg>
            </AbsoluteFill>
          );
        }
        return (
          <AbsoluteFill style={{ backgroundColor: "#1E162B" }}>
            <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
              {/* Subtle vertical striped horror wallpaper */}
              {Array.from({ length: 16 }).map((_, i) => (
                <rect key={i} x={i * 72} y="0" width="34" height="1920" fill="#271D38" opacity="0.65" />
              ))}
              {/* Pendulum */}
              <g transform={`translate(540, 960) rotate(${swing})`}>
                <line x1="0" y1="0" x2="0" y2="390" stroke="#4C1D95" strokeWidth="10" />
                <circle cx="0" cy="400" r="44" fill="#D97706" stroke="#1E1B2E" strokeWidth="6" />
              </g>
              {/* 3:00 AM Wall Clock */}
              <circle cx="540" cy="830" r="245" fill="#78350F" stroke="#1E1B2E" strokeWidth="12" />
              <circle cx="540" cy="830" r="218" fill="#FEFCE8" stroke="#1E1B2E" strokeWidth="8" />
              {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, i) => {
                const ang = ((i * 30 - 90) * Math.PI) / 180;
                const nx = 540 + Math.cos(ang) * 172;
                const ny = 830 + Math.sin(ang) * 172 + 14;
                return (
                  <text key={n} x={nx} y={ny} textAnchor="middle" fontSize="42" fontWeight="900" fill="#1E1B2E" fontFamily="sans-serif">
                    {n}
                  </text>
                );
              })}
              {/* Hour hand pointing at 3, Minute hand at 12 */}
              <line x1="540" y1="830" x2="655" y2="830" stroke="#1E1B2E" strokeWidth="16" strokeLinecap="round" />
              <line x1="540" y1="830" x2="540" y2="675" stroke="#1E1B2E" strokeWidth="12" strokeLinecap="round" />
              {/* Sweeping Red Second Hand */}
              <g transform={`translate(540, 830) rotate(${secAngle})`}>
                <line x1="0" y1="30" x2="0" y2="-185" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
              </g>
              <circle cx="540" cy="830" r="18" fill="#DC2626" stroke="#1E1B2E" strokeWidth="5" />
            </svg>
          </AbsoluteFill>
        );
      }

      case "bedroom-candle": {
        const flicker = Math.sin(frame * 0.65) * 4;
        if (!isVertical) {
          return (
            <AbsoluteFill
              style={{
                background: "linear-gradient(180deg, #0D1626 0%, #162238 60%, #090F1A 100%)",
              }}
            >
              <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
                {/* Rainy night window (left wall) */}
                <rect x="140" y="170" width="260" height="270" rx="8" fill="#1E293B" stroke="#451A03" strokeWidth="14" />
                <line x1="205" y1="200" x2="187" y2="265" stroke="#94A3B8" strokeWidth="3" opacity="0.45" strokeLinecap="round" />
                <line x1="335" y1="215" x2="317" y2="280" stroke="#94A3B8" strokeWidth="3" opacity="0.45" strokeLinecap="round" />
                <line x1="245" y1="320" x2="227" y2="385" stroke="#94A3B8" strokeWidth="3" opacity="0.45" strokeLinecap="round" />
                <line x1="270" y1="170" x2="270" y2="440" stroke="#451A03" strokeWidth="10" />
                <line x1="140" y1="305" x2="400" y2="305" stroke="#451A03" strokeWidth="10" />
                {/* Wooden Cross on bedroom wall (center wall, Pinoy horror detail!) */}
                <rect x="942" y="185" width="36" height="175" rx="4" fill="#78350F" stroke="#1C1917" strokeWidth="6" />
                <rect x="890" y="228" width="140" height="32" rx="4" fill="#78350F" stroke="#1C1917" strokeWidth="6" />
                {/* Bedroom floor strip */}
                <rect x="0" y="880" width="1920" height="200" fill="#090F1A" />
                {/* Wooden Headboard */}
                <rect x="440" y="490" width="640" height="290" rx="22" fill="#78350F" stroke="#1C1917" strokeWidth="10" />
                {/* Pillow */}
                <rect x="530" y="570" width="460" height="125" rx="40" fill="#E2E8F0" stroke="#1C1917" strokeWidth="8" />
                {/* Pink Polka-dot Blanket */}
                <rect x="425" y="665" width="670" height="415" rx="24" fill="#BE185D" stroke="#1C1917" strokeWidth="10" />
                {[530, 680, 840, 990].map((bx, i) => (
                  <circle key={bx} cx={bx} cy={780 + (i % 2) * 95} r="16" fill="#F9A8D4" opacity="0.65" />
                ))}
                {/* Bedside Table & Flickering White Candle */}
                <rect x="1495" y="750" width="210" height="330" rx="10" fill="#5C3A21" stroke="#1C1917" strokeWidth="8" />
                <circle cx="1600" cy="605" r={145 + flicker * 4} fill="#FDE047" opacity="0.22" />
                <rect x="1580" y="645" width="40" height="108" rx="8" fill="#F8FAFC" stroke="#1C1917" strokeWidth="6" />
                <path
                  d={`M1600 ${565 + flicker} Q1630 615, 1600 643 Q1570 615, 1600 ${565 + flicker}`}
                  fill="#F59E0B"
                  stroke="#FEF08A"
                  strokeWidth="5"
                />
              </svg>
            </AbsoluteFill>
          );
        }
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #0D1626 0%, #162238 60%, #090F1A 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
              {/* Rainy night window */}
              <rect x="64" y="180" width="240" height="320" rx="8" fill="#1E293B" stroke="#451A03" strokeWidth="14" />
              <line x1="184" y1="180" x2="184" y2="500" stroke="#451A03" strokeWidth="10" />
              <line x1="64" y1="340" x2="304" y2="340" stroke="#451A03" strokeWidth="10" />
              {/* Wooden Cross on bedroom wall (Pinoy horror detail!) */}
              <rect x="522" y="210" width="36" height="190" rx="4" fill="#78350F" stroke="#1C1917" strokeWidth="6" />
              <rect x="468" y="256" width="144" height="34" rx="4" fill="#78350F" stroke="#1C1917" strokeWidth="6" />
              {/* Wooden Headboard */}
              <rect x="90" y="900" width="660" height="440" rx="22" fill="#78350F" stroke="#1C1917" strokeWidth="10" />
              {/* Pillow */}
              <rect x="190" y="1020" width="460" height="160" rx="44" fill="#E2E8F0" stroke="#1C1917" strokeWidth="8" />
              {/* Pink Polka-dot Blanket */}
              <rect x="75" y="1140" width="690" height="780" rx="24" fill="#BE185D" stroke="#1C1917" strokeWidth="10" />
              {[180, 320, 480, 620].map((bx, i) => (
                <circle key={bx} cx={bx} cy={1290 + (i % 2) * 120} r="18" fill="#F9A8D4" opacity="0.65" />
              ))}
              {/* Flickering White Candle on Bedside */}
              <circle cx="870" cy="960" r={150 + flicker * 4} fill="#FDE047" opacity="0.22" />
              <rect x="850" y="1010" width="42" height="150" rx="8" fill="#F8FAFC" stroke="#1C1917" strokeWidth="6" />
              <path
                d={`M871 ${920 + flicker} Q905 975, 871 1008 Q837 975, 871 ${920 + flicker}`}
                fill="#F59E0B"
                stroke="#FEF08A"
                strokeWidth="5"
              />
            </svg>
          </AbsoluteFill>
        );
      }

      case "black-title":
        return (
          <AbsoluteFill
            style={{
              background: "radial-gradient(circle at center, #111827 0%, #020617 75%)",
            }}
          />
        );

      case "studio-cream":
        return (
          <AbsoluteFill
            style={{
              background: "radial-gradient(circle at center, #FEFCE8 0%, #E7E0C9 82%)",
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: "12%",
                left: 0,
                right: 0,
                height: 4,
                background: "#44403C",
                opacity: 0.7,
              }}
            />
          </AbsoluteFill>
        );

      case "ocean-map":
        return (
          <AbsoluteFill
            style={{
              background:
                "radial-gradient(circle at 50% 45%, #3B7A8C 0%, #24576B 55%, #123344 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              {Array.from({ length: 18 }).map((_, i) => (
                <line key={`v-${i}`} x1={i * 120} y1={0} x2={i * 120} y2={1080} stroke="rgba(186, 230, 253, 0.07)" strokeWidth="2" />
              ))}
              {Array.from({ length: 10 }).map((_, i) => (
                <line key={`h-${i}`} x1={0} y1={i * 120} x2={1920} y2={i * 120} stroke="rgba(186, 230, 253, 0.07)" strokeWidth="2" />
              ))}
              <path d="M-40 940 Q220 840, 480 960 T980 1050 L-40 1080 Z" fill="#A89B7C" opacity="0.72" />
              <path d="M1480 -20 Q1620 140, 1790 190 T1960 320 L1960 -20 Z" fill="#A89B7C" opacity="0.72" />
              <path d="M1580 760 Q1690 700, 1780 820 T1960 920 L1960 1080 L1460 1080 Z" fill="#9A8E70" opacity="0.65" />
            </svg>
          </AbsoluteFill>
        );

      case "church-plaza":
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #0F172A 0%, #3B2818 58%, #26170D 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              <rect x="280" y="120" width="1360" height="720" fill="#7C6244" />
              <path d="M840 840 L840 440 A120 120 0 0 1 1080 440 L1080 840 Z" fill="#2A1B12" />
              <path d="M880 840 L880 450 A80 80 0 0 1 1040 450 L1040 840 Z" fill="#FDE68A" opacity="0.22" />
              <circle cx="960" cy="235" r="78" fill="#F59E0B" opacity="0.25" />
              <polygon
                points="960,165 980,218 1036,218 990,250 1008,304 960,270 912,304 930,250 884,218 940,218"
                fill="#FBBF24"
                stroke="#991B1B"
                strokeWidth="6"
              />
              <path d="M120 340 Q960 410, 1800 340" fill="none" stroke="#1F2937" strokeWidth="4" />
              {[260, 460, 660, 860, 1060, 1260, 1460, 1660].map((cx, idx) => (
                <circle key={cx} cx={cx} cy={360 + Math.sin(idx) * 14} r="11" fill={["#F87171", "#FBBF24", "#34D399", "#60A5FA"][idx % 4]} />
              ))}
              <rect x="0" y="830" width="1920" height="250" fill="#2B1D13" />
            </svg>
          </AbsoluteFill>
        );

      case "kitchen-warm":
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #52422B 0%, #3E301F 68%, #291E12 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              <line x1="960" y1="0" x2="960" y2="115" stroke="#1C1917" strokeWidth="6" />
              <circle cx="960" cy="135" r="140" fill="#FDE047" opacity="0.16" />
              <circle cx="960" cy="130" r="22" fill="#FEF08A" />
              <circle cx="1420" cy="240" r="56" fill="#F8FAFC" stroke="#292524" strokeWidth="7" />
              <line x1="1420" y1="240" x2="1420" y2="206" stroke="#1C1917" strokeWidth="5" />
              <line x1="1420" y1="240" x2="1448" y2="248" stroke="#1C1917" strokeWidth="4" />
              <rect x="260" y="210" width="320" height="300" rx="8" fill="#1E293B" stroke="#78350F" strokeWidth="14" />
              <circle cx="490" cy="280" r="24" fill="#FEF3C7" opacity="0.85" />
              <rect x="0" y="790" width="1920" height="290" fill="#6D4C2F" />
              <line x1="0" y1="790" x2="1920" y2="790" stroke="#3F2A18" strokeWidth="8" />
            </svg>
          </AbsoluteFill>
        );

      case "bedroom-night":
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #0B1426 0%, #14223B 68%, #09101E 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              <rect x="180" y="180" width="380" height="340" rx="8" fill="#0F1D3A" stroke="#334155" strokeWidth="14" />
              <circle cx="280" cy="260" r="34" fill="#E2E8F0" opacity="0.85" />
              <line x1="370" y1="180" x2="370" y2="520" stroke="#334155" strokeWidth="10" />
              <line x1="180" y1="350" x2="560" y2="350" stroke="#334155" strokeWidth="10" />
              <circle cx="1480" cy="250" r="54" fill="#CBD5E1" stroke="#0F172A" strokeWidth="8" />
              <line x1="1480" y1="250" x2="1480" y2="212" stroke="#0F172A" strokeWidth="5" />
              <line x1="1480" y1="250" x2="1512" y2="250" stroke="#0F172A" strokeWidth="5" />
              <rect x="0" y="810" width="1920" height="270" fill="#0D1628" />
            </svg>
          </AbsoluteFill>
        );

      case "dark-forest":
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #020617 0%, #0F172A 62%, #020617 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              <circle cx="1480" cy="210" r="140" fill="#94A3B8" opacity="0.12" />
              <circle cx="1480" cy="210" r="58" fill="#E2E8F0" opacity="0.85" />
              <ellipse cx="960" cy="790" rx="1100" ry="110" fill="#94A3B8" opacity="0.1" />
              {[120, 340, 560, 1340, 1580, 1790].map((x, idx) => (
                <g key={x} fill="#050B14">
                  <rect x={x} y={240 + (idx % 2) * 80} width="46" height="620" />
                  <circle cx={x + 23} cy={260 + (idx % 2) * 70} r={120 + (idx % 3) * 20} />
                </g>
              ))}
              <rect x="0" y="820" width="1920" height="260" fill="#090D16" />
              <line x1="960" y1="820" x2="960" y2="1080" stroke="#FACC15" strokeWidth="8" strokeDasharray="32 28" opacity="0.4" />
            </svg>
          </AbsoluteFill>
        );

      case "night-street":
      default:
        return (
          <AbsoluteFill
            style={{
              background: "linear-gradient(180deg, #0F172A 0%, #1E293B 65%, #0F172A 100%)",
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
              <circle cx="1520" cy="180" r="46" fill="#FEF3C7" opacity="0.88" />
              {[100, 320, 580, 1180, 1440, 1680].map((x, idx) => (
                <g key={x}>
                  <rect x={x} y={320 + (idx % 3) * 70} width={175} height={520} fill="#17223B" stroke="#0F172A" strokeWidth="6" />
                  {[0, 1, 2].map((r) => (
                    <rect key={r} x={x + 28} y={365 + (idx % 3) * 70 + r * 72} width="38" height="38" rx="4" fill={(idx + r) % 2 === 0 ? "#FDE047" : "#334155"} opacity="0.72" />
                  ))}
                </g>
              ))}
              <line x1="500" y1="290" x2="500" y2="830" stroke="#1E293B" strokeWidth="14" />
              <polygon points="500,300 320,830 680,830" fill="#FEF08A" opacity="0.12" />
              <circle cx="500" cy="295" r="24" fill="#FEF08A" />
              <rect x="0" y="830" width="1920" height="250" fill="#1E293B" />
            </svg>
          </AbsoluteFill>
        );
    }
  };

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#020617", perspective: 1200 }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translate(${tx}px, ${ty}px) rotateY(${rotateY}deg)`,
          filter: blur ? "blur(7px) brightness(0.86)" : "none",
        }}
      >
        {renderArt()}
      </AbsoluteFill>

      {/* Genre Vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `radial-gradient(circle at center, rgba(0,0,0,0) 42%, rgba(0,0,0,${theme.vignetteStrength}) 100%)`,
        }}
      />

      {flickerOpacity > 0 && (
        <AbsoluteFill style={{ backgroundColor: "#000", opacity: flickerOpacity }} />
      )}
    </AbsoluteFill>
  );
};
