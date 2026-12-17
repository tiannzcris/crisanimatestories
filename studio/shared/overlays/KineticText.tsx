import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { KineticOverlay } from "../../types/episode";

interface KineticTextProps {
  data: KineticOverlay;
  isVertical: boolean;
}

export const KineticText: React.FC<KineticTextProps> = ({ data, isVertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const popScale = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 11, stiffness: 160 },
  });

  const stampScale = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 9, stiffness: 220 },
  });

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {/* Tilted Comic Pop-up Text (Sample #2 style) */}
      {data.popText && (
        <div
          style={{
            position: "absolute",
            top: isVertical ? "10%" : "11%",
            right: isVertical ? "8%" : "10%",
            transform: `scale(${popScale}) rotate(-5deg)`,
            fontSize: isVertical ? 58 : 60,
            fontWeight: 900,
            color: data.popColor || "#BEF264",
            fontFamily: "'Comic Sans MS', 'Trebuchet MS', sans-serif",
            WebkitTextStroke: "3px #0F172A",
            textShadow: "0 8px 18px rgba(0,0,0,0.65)",
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          {data.popText}
        </div>
      )}

      {/* Slamming Red Stamp (Sample #2 "PINIGILAN" style) */}
      {data.stampText && frame >= 18 && (
        <div
          style={{
            position: "absolute",
            top: "42%",
            left: "50%",
            transform: `translate(-50%, -50%) scale(${interpolate(
              stampScale,
              [0, 1],
              [2.2, 1]
            )}) rotate(-12deg)`,
            border: "8px solid #DC2626",
            borderRadius: 16,
            padding: "14px 36px",
            color: "#DC2626",
            backgroundColor: "rgba(255,255,255,0.88)",
            fontSize: isVertical ? 68 : 74,
            fontWeight: 900,
            letterSpacing: 4,
            textTransform: "uppercase",
            boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
          }}
        >
          {data.stampText}
        </div>
      )}

      {/* Numbered Point Badge (#1 Logic / #2 Science) */}
      {data.badgeNumber && (
        <div
          style={{
            position: "absolute",
            top: isVertical ? "18%" : "24%",
            left: isVertical ? "50%" : "26%",
            transform: `translateX(-50%) scale(${popScale})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              width: 130,
              height: 130,
              borderRadius: "50%",
              backgroundColor: "#FBBF24",
              border: "6px solid #1C1917",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 54,
              fontWeight: 900,
              color: "#1C1917",
            }}
          >
            {data.badgeNumber}
          </div>
          {data.badgeLabel && (
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: "#1C1917",
                borderBottom: "6px solid #F59E0B",
                paddingBottom: 6,
              }}
            >
              {data.badgeLabel}
            </div>
          )}
        </div>
      )}

      {/* Chapter Title Card (Black screen bold title) */}
      {data.chapterTitle && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 80px",
            textAlign: "center",
            opacity: popScale,
          }}
        >
          <div
            style={{
              fontSize: isVertical ? 76 : 86,
              fontWeight: 900,
              color: "#FFFFFF",
              textShadow: "0 6px 24px rgba(0,0,0,0.8)",
              lineHeight: 1.15,
            }}
          >
            {data.chapterTitle}
          </div>
          {data.chapterSub && (
            <div
              style={{
                marginTop: 22,
                fontSize: isVertical ? 32 : 34,
                fontWeight: 700,
                color: "#94A3B8",
                letterSpacing: 4,
                textTransform: "uppercase",
              }}
            >
              {data.chapterSub}
            </div>
          )}
        </div>
      )}

      {/* Split-Screen VS Banner */}
      {data.vsLeft && data.vsRight && (
        <div
          style={{
            position: "absolute",
            top: isVertical ? "15%" : "10%",
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "space-around",
            alignItems: "center",
            padding: "0 40px",
          }}
        >
          <div
            style={{
              fontSize: isVertical ? 40 : 48,
              fontWeight: 900,
              color: "#38BDF8",
              WebkitTextStroke: "2px #0F172A",
            }}
          >
            {data.vsLeft}
          </div>
          <div
            style={{
              width: 82,
              height: 82,
              borderRadius: "50%",
              backgroundColor: "#EF4444",
              border: "5px solid #0F172A",
              color: "#FFFFFF",
              fontSize: 34,
              fontWeight: 900,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${popScale})`,
            }}
          >
            VS
          </div>
          <div
            style={{
              fontSize: isVertical ? 40 : 48,
              fontWeight: 900,
              color: "#BEF264",
              WebkitTextStroke: "2px #0F172A",
            }}
          >
            {data.vsRight}
          </div>
        </div>
      )}

      {/* Thought Bubble */}
      {data.thoughtText && (
        <div
          style={{
            position: "absolute",
            top: isVertical ? "22%" : "18%",
            right: isVertical ? "8%" : "14%",
            maxWidth: 380,
            backgroundColor: "#FFFFFF",
            color: "#0F172A",
            border: "5px solid #0F172A",
            borderRadius: 42,
            padding: "22px 28px",
            fontSize: 30,
            fontWeight: 800,
            textAlign: "center",
            transform: `scale(${popScale})`,
            boxShadow: "0 12px 28px rgba(0,0,0,0.3)",
          }}
        >
          {data.thoughtText}
        </div>
      )}

      {/* Lower-Third Name Tag (Sample #2 style) */}
      {data.lowerThirdName && (
        <div
          style={{
            position: "absolute",
            left: isVertical ? 48 : 72,
            bottom: isVertical ? 260 : 84,
            backgroundColor: "rgba(15, 23, 42, 0.9)",
            borderLeft: "10px solid #FACC15",
            padding: "16px 28px",
            borderRadius: "0 12px 12px 0",
            transform: `translateX(${interpolate(popScale, [0, 1], [-120, 0])}px)`,
          }}
        >
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          >
            {data.lowerThirdName}
          </div>
          {data.lowerThirdRole && (
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#CBD5E1",
                letterSpacing: 1.5,
                textTransform: "uppercase",
                marginTop: 4,
              }}
            >
              {data.lowerThirdRole}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
