import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { MapOverlay } from "../../types/episode";

interface MapTelemetryProps {
  data: MapOverlay;
  isVertical: boolean;
}

export const MapTelemetry: React.FC<MapTelemetryProps> = ({
  data,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const pulse = (frame % 45) / 45;
  const lineGrow = interpolate(frame, [10, 48], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const counterVal =
    data.counterStart !== undefined && data.counterEnd !== undefined
      ? Math.round(
          interpolate(frame, [10, 60], [data.counterStart, data.counterEnd], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        )
      : null;

  const cx = isVertical ? 540 : 960;
  const cy = isVertical ? 960 : 540;
  const ringRadius = isVertical ? 310 : 250;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <svg
        width="100%"
        height="100%"
        viewBox={isVertical ? "0 0 1080 1920" : "0 0 1920 1080"}
      >
        {/* Danger Zone Fill */}
        {data.dangerZone && (
          <circle
            cx={cx}
            cy={cy}
            r={ringRadius * pop}
            fill="rgba(239, 68, 68, 0.24)"
            stroke="#F87171"
            strokeWidth="5"
            strokeDasharray="18 14"
          />
        )}

        {/* Outer Dashed Radar Ring */}
        <circle
          cx={cx}
          cy={cy}
          r={ringRadius * 0.85 * pop}
          fill="rgba(250, 204, 21, 0.08)"
          stroke="#FACC15"
          strokeWidth="4"
          strokeDasharray="14 10"
        />

        {/* Pulsing Sonar Ring */}
        <circle
          cx={cx}
          cy={cy}
          r={40 + pulse * ringRadius}
          fill="none"
          stroke="#7DD3FC"
          strokeWidth="4"
          opacity={1 - pulse}
        />

        {/* Animated Distance Measurement Line */}
        {data.distanceLabel && (
          <g>
            <line
              x1={cx}
              y1={cy}
              x2={cx + 220 * lineGrow}
              y2={cy - 260 * lineGrow}
              stroke="#FACC15"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx={cx + 220 * lineGrow} cy={cy - 260 * lineGrow} r="14" fill="#FACC15" />
            <circle
              cx={cx + 220 * lineGrow}
              cy={cy - 260 * lineGrow}
              r="28"
              fill="none"
              stroke="#FACC15"
              strokeWidth="3"
              opacity="0.7"
            />
          </g>
        )}

        {/* Falling Impact Dots & Ripples (Sample #3 Spacecraft Cemetery style) */}
        {data.impacts &&
          Array.from({ length: 28 }).map((_, i) => {
            const angle = i * 2.39996;
            const dist = 35 + ((i * 29) % 210);
            const ix = cx + Math.cos(angle) * dist;
            const iy = cy + Math.sin(angle) * dist * 0.72;
            const appear = frame > i * 2;
            if (!appear) return null;
            return (
              <g key={i}>
                <circle cx={ix} cy={iy} r="6" fill="#FBBF24" />
                {frame - i * 2 < 18 && (
                  <circle
                    cx={ix}
                    cy={iy}
                    r={(frame - i * 2) * 3.5}
                    fill="none"
                    stroke="#BAE6FD"
                    strokeWidth="2.5"
                    opacity={1 - (frame - i * 2) / 18}
                  />
                )}
              </g>
            );
          })}

        {/* Central Holographic Icon */}
        <g transform={`translate(${cx}, ${cy}) scale(${pop})`}>
          {data.iconType === "iss" ? (
            <g stroke="#BAE6FD" strokeWidth="5" fill="rgba(56, 189, 248, 0.3)">
              <line x1="-110" y1="0" x2="110" y2="0" strokeWidth="8" />
              <rect x="-95" y="-58" width="24" height="116" rx="4" />
              <rect x="-58" y="-58" width="24" height="116" rx="4" />
              <rect x="34" y="-58" width="24" height="116" rx="4" />
              <rect x="71" y="-58" width="24" height="116" rx="4" />
              <rect x="-18" y="-26" width="36" height="52" rx="6" fill="#E0F2FE" />
            </g>
          ) : data.iconType === "boat" ? (
            <g stroke="#E0F2FE" strokeWidth="5" fill="rgba(56, 189, 248, 0.45)">
              <polygon points="-44,18 44,18 28,40 -28,40" />
              <polygon points="0,-46 36,12 0,12" fill="rgba(255,255,255,0.75)" />
            </g>
          ) : (
            <g>
              <circle cx="0" cy="0" r="18" fill="#FACC15" stroke="#0F172A" strokeWidth="4" />
              <circle cx="0" cy="0" r="36" fill="none" stroke="#FACC15" strokeWidth="4" />
            </g>
          )}
        </g>
      </svg>

      {/* Floating 3D-style Location Name */}
      <div
        style={{
          position: "absolute",
          top: isVertical ? "32%" : "22%",
          left: "50%",
          transform: `translateX(-50%) scale(${pop})`,
          textAlign: "center",
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: isVertical ? 76 : 72,
            fontWeight: 900,
            color: "#7DD3FC",
            textShadow: "0 8px 26px rgba(2, 6, 23, 0.9)",
            letterSpacing: 1,
          }}
        >
          {data.locationName}
        </div>
        {data.distanceLabel && (
          <div
            style={{
              marginTop: 10,
              fontSize: isVertical ? 54 : 52,
              fontWeight: 900,
              color: "#FEF08A",
              textShadow: "0 6px 20px rgba(0,0,0,0.85)",
            }}
          >
            {data.distanceLabel}
          </div>
        )}
        {counterVal !== null && (
          <div
            style={{
              marginTop: 12,
              fontSize: isVertical ? 82 : 78,
              fontWeight: 900,
              color: "#FFFFFF",
              textShadow: "0 8px 24px rgba(0,0,0,0.9)",
            }}
          >
            {counterVal}
            {data.counterSuffix || ""}
          </div>
        )}
        {data.subtitleTag && (
          <div
            style={{
              marginTop: 8,
              fontSize: isVertical ? 34 : 30,
              fontWeight: 700,
              color: "#E2E8F0",
              backgroundColor: "rgba(15, 23, 42, 0.7)",
              padding: "8px 22px",
              borderRadius: 999,
              display: "inline-block",
            }}
          >
            {data.subtitleTag}
          </div>
        )}
      </div>
    </div>
  );
};
