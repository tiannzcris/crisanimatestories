import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  CctvOverlay,
  FbLiveOverlay,
  LineGraphOverlay,
  SignboardOverlay,
} from "../../types/episode";

/**
 * Horror CCTV Night-Vision Overlay (exact Aling Nena CAM 02 TINDAHAN 03:01:12 ● REC style!)
 */
export const CctvNightVisionWidget: React.FC<{ data: CctvOverlay; isVertical: boolean }> = ({
  data,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const totalSec =
    (data.startHour ?? 3) * 3600 +
    (data.startMin ?? 1) * 60 +
    (data.startSec ?? 12) +
    Math.floor(frame / fps);
  const hh = String(Math.floor(totalSec / 3600) % 24).padStart(2, "0");
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  const blinkRec = Math.floor(frame / 15) % 2 === 0;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 35,
        backgroundColor: "rgba(20, 83, 45, 0.42)",
        mixBlendMode: "multiply",
      }}
    >
      {/* Green scanlines + HUD layer */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 3px, transparent 3px, transparent 8px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: isVertical ? 64 : 38,
          left: 48,
          right: 48,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "'Consolas', 'Courier New', monospace",
          fontSize: isVertical ? 34 : 32,
          fontWeight: 800,
          color: "#DCFCE7",
          textShadow: "0 2px 10px rgba(0,0,0,0.9)",
          letterSpacing: 2,
        }}
      >
        <span>{data.cameraLabel || "CAM 02  TINDAHAN"}</span>
        <span>
          {hh}:{mm}:{ss}
        </span>
      </div>

      {/* Corner viewframe brackets */}
      <div
        style={{
          position: "absolute",
          bottom: isVertical ? 230 : 48,
          left: 52,
          display: "flex",
          alignItems: "center",
          gap: 14,
          fontFamily: "'Consolas', 'Courier New', monospace",
          fontSize: 32,
          fontWeight: 900,
          color: "#FFFFFF",
        }}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: "50%",
            backgroundColor: "#EF4444",
            opacity: blinkRec ? 1 : 0.25,
          }}
        />
        <span>REC</span>
      </div>
    </div>
  );
};

/**
 * FB Live Overlay (Aling Precy Live style: LIVE pill, rising viewer count, floating hearts, live chat!)
 */
export const FbLiveWidget: React.FC<{ data: FbLiveOverlay; isVertical: boolean }> = ({
  data,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const viewers = Math.round(
    interpolate(frame, [0, 95], [data.viewersStart, data.viewersEnd], {
      extrapolateRight: "clamp",
    })
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 32,
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      {/* Top-left LIVE Badge + Viewers */}
      <div
        style={{
          position: "absolute",
          top: isVertical ? 74 : 42,
          left: isVertical ? 44 : 52,
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <div
          style={{
            backgroundColor: "#EF4444",
            color: "#FFFFFF",
            fontSize: 28,
            fontWeight: 900,
            padding: "8px 20px",
            borderRadius: 10,
            letterSpacing: 1.5,
          }}
        >
          LIVE
        </div>
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.72)",
            color: "#FFFFFF",
            fontSize: 26,
            fontWeight: 700,
            padding: "8px 20px",
            borderRadius: 10,
          }}
        >
          👁 {viewers} {data.viewerLabel || "nanonood"}
        </div>
      </div>

      {/* Floating Hearts on Right Edge */}
      {Array.from({ length: 10 }).map((_, i) => {
        const y = interpolate((frame * 5 + i * 38) % 520, [0, 520], [0, -520]);
        const op = interpolate((frame * 5 + i * 38) % 520, [0, 60, 420, 520], [0, 1, 0.9, 0]);
        const sway = Math.sin(frame * 0.14 + i) * 18;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              right: (isVertical ? 54 : 80) + sway,
              bottom: isVertical ? 320 : 120,
              transform: `translateY(${y}px)`,
              opacity: op,
              fontSize: 38 + (i % 3) * 8,
            }}
          >
            {i % 2 === 0 ? "❤️" : "💛"}
          </div>
        );
      })}

      {/* Scrolling Live Comments Bottom-Left */}
      <div
        style={{
          position: "absolute",
          left: isVertical ? 42 : 52,
          bottom: isVertical ? 240 : 72,
          display: "flex",
          flexDirection: "column",
          gap: 12,
          maxWidth: isVertical ? 580 : 520,
        }}
      >
        {data.comments.map((txt, idx) => {
          const showAt = idx * 18;
          const op = interpolate(frame, [showAt, showAt + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={idx}
              style={{
                opacity: op,
                backgroundColor: "rgba(15, 23, 42, 0.78)",
                color: "#F8FAFC",
                padding: "12px 18px",
                borderRadius: 14,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              {txt}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Wooden Signboard on Twin Posts (exact "USSOP DUCK RESORT" / "LIBRE ANG BIBINGKA" style!)
 */
export const SignboardWidget: React.FC<{ data: SignboardOverlay; isVertical: boolean }> = ({
  data,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: isVertical ? "36%" : "24%",
        transform: `translateX(-50%) scale(${enter})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 12,
      }}
    >
      <div
        style={{
          background: "linear-gradient(135deg, #EADAC0 0%, #D6BE99 100%)",
          border: "8px solid #78350F",
          borderRadius: 10,
          padding: isVertical ? "36px 56px" : "28px 64px",
          minWidth: isVertical ? 680 : 620,
          textAlign: "center",
          boxShadow: "0 20px 40px rgba(0,0,0,0.45)",
          fontFamily: "'Segoe UI', 'Arial Black', sans-serif",
        }}
      >
        <div
          style={{
            fontSize: isVertical ? 64 : 58,
            fontWeight: 900,
            color: data.accentColor || "#B91C1C",
            letterSpacing: 2,
            lineHeight: 1.1,
          }}
        >
          {data.title}
        </div>
        {data.subtitle && (
          <div
            style={{
              marginTop: 10,
              fontSize: isVertical ? 44 : 40,
              fontWeight: 900,
              color: "#1E3A8A",
              letterSpacing: 1.5,
            }}
          >
            {data.subtitle}
          </div>
        )}
      </div>
      {/* Wooden twin posts */}
      <div style={{ display: "flex", gap: isVertical ? 420 : 380 }}>
        <div style={{ width: 26, height: 180, backgroundColor: "#6B4423", border: "4px solid #3F240F" }} />
        <div style={{ width: 26, height: 180, backgroundColor: "#6B4423", border: "4px solid #3F240F" }} />
      </div>
    </div>
  );
};

/**
 * Animated Line Chart Board (exact 10/100 -> 1-2/100 Semmelweis & Science graph style!)
 */
export const LineGraphWidget: React.FC<{ data: LineGraphOverlay; isVertical: boolean }> = ({
  data,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [8, 65], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const w = 680;
  const h = 360;
  const pts = data.points.length >= 2 ? data.points : [80, 82, 79, 24, 15, 14];
  const stepX = (w - 110) / (pts.length - 1);
  const pathPoints = pts.map((v, i) => {
    const x = 65 + i * stepX;
    const y = h - 55 - (v / 100) * (h - 110);
    return `${x},${y}`;
  });

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: isVertical ? "32%" : "22%",
        transform: "translateX(-50%)",
        backgroundColor: "#451A1A",
        border: "8px solid #7F1D1D",
        borderRadius: 16,
        padding: 28,
        boxShadow: "0 20px 44px rgba(0,0,0,0.55)",
        zIndex: 20,
      }}
    >
      {data.title && (
        <div
          style={{
            color: "#FEF3C7",
            fontSize: 30,
            fontWeight: 900,
            textAlign: "center",
            marginBottom: 8,
            fontFamily: "sans-serif",
          }}
        >
          {data.title}
        </div>
      )}
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {/* Axes */}
        <line x1="55" y1="30" x2="55" y2={h - 45} stroke="#F8FAFC" strokeWidth="5" />
        <line x1="55" y1={h - 45} x2={w - 30} y2={h - 45} stroke="#F8FAFC" strokeWidth="5" />
        {/* Animated Line */}
        <polyline
          points={pathPoints.join(" ")}
          fill="none"
          stroke="#FCA5A5"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1200"
          strokeDashoffset={1200 * (1 - reveal)}
        />
        {/* Start & End Labels */}
        <text x="80" y="64" fill="#FFFFFF" fontSize="36" fontWeight="900" fontFamily="sans-serif">
          {data.startLabel}
        </text>
        {reveal > 0.7 && (
          <text
            x={w - 220}
            y={h - 90}
            fill="#FCA5A5"
            fontSize="36"
            fontWeight="900"
            fontFamily="sans-serif"
          >
            {data.endLabel}
          </text>
        )}
      </svg>
    </div>
  );
};
