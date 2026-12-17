import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PhoneOverlay } from "../../types/episode";

interface PhoneUIProps {
  data: PhoneOverlay;
  isVertical: boolean;
}

export const PhoneUI: React.FC<PhoneUIProps> = ({ data, isVertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slideUp = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 100 },
  });

  const phoneWidth = isVertical ? 640 : 470;
  const phoneHeight = isVertical ? 980 : 760;
  const translateY = interpolate(slideUp, [0, 1], [140, 0]);
  const vibrateX =
    data.type === "incoming-call" ? Math.sin(frame * 1.8) * 5 : 0;

  const likesNow =
    data.likesStart !== undefined && data.likesEnd !== undefined
      ? Math.round(
          interpolate(frame, [10, 75], [data.likesStart, data.likesEnd], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        )
      : 4200;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: isVertical ? 140 : 45,
        transform: `translateX(-50%) translate(${vibrateX}px, ${translateY}px)`,
        width: phoneWidth,
        height: phoneHeight,
        borderRadius: 46,
        backgroundColor: "#111827",
        padding: 16,
        boxShadow: "0 28px 60px rgba(0,0,0,0.65)",
        border: "5px solid #334155",
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      {/* Notch */}
      <div
        style={{
          position: "absolute",
          top: 24,
          left: "50%",
          transform: "translateX(-50%)",
          width: 130,
          height: 20,
          borderRadius: 12,
          backgroundColor: "#0F172A",
          zIndex: 5,
        }}
      />

      {/* Screen */}
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 34,
          backgroundColor:
            data.type === "incoming-call" ? "#0F172A" : "#F8FAFC",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          padding: "44px 24px 24px",
          boxSizing: "border-box",
        }}
      >
        {data.type === "fb-post" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: "50%",
                  backgroundColor: "#94A3B8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  color: "#FFFFFF",
                  fontSize: 22,
                }}
              >
                {(data.author || "A")[0]}
              </div>
              <div>
                <div style={{ fontSize: 24, fontWeight: 800, color: "#0F172A" }}>
                  {data.author || "Viral Post"}
                </div>
                <div style={{ fontSize: 16, color: "#64748B" }}>
                  {data.timeAgo || "1h · Public"}
                </div>
              </div>
            </div>

            {/* Post Body */}
            <div style={{ fontSize: 22, color: "#1E293B", lineHeight: 1.35 }}>
              {data.postText}
            </div>

            {/* Graphic Card */}
            {data.cardHeadline && (
              <div
                style={{
                  background: "linear-gradient(135deg, #451A03 0%, #78350F 100%)",
                  borderRadius: 18,
                  padding: 26,
                  color: "#FEF3C7",
                  textAlign: "center",
                  border: "3px solid #D97706",
                }}
              >
                <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: 0.5 }}>
                  {data.cardHeadline}
                </div>
                {data.cardSubtext && (
                  <div style={{ fontSize: 20, marginTop: 10, color: "#FDE68A" }}>
                    {data.cardSubtext}
                  </div>
                )}
              </div>
            )}

            {/* Reactions bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderTop: "1px solid #E2E8F0",
                borderBottom: "1px solid #E2E8F0",
                padding: "12px 4px",
                fontSize: 20,
                fontWeight: 700,
                color: "#334155",
              }}
            >
              <span>❤️👍😮 {(likesNow / 1000).toFixed(1)}K</span>
              <span style={{ color: "#64748B", fontWeight: 600 }}>
                {data.sharesText || "12.4K shares"}
              </span>
            </div>

            {/* Pop-in Comments */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(data.comments || []).map((c, idx) => {
                const showAt = 16 + idx * 18;
                const op = interpolate(frame, [showAt, showAt + 8], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const ty = interpolate(frame, [showAt, showAt + 8], [18, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                return (
                  <div
                    key={idx}
                    style={{
                      opacity: op,
                      transform: `translateY(${ty}px)`,
                      backgroundColor: "#E2E8F0",
                      borderRadius: 18,
                      padding: "12px 16px",
                    }}
                  >
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#0F172A" }}>
                      {c.author}
                    </div>
                    <div style={{ fontSize: 20, color: "#1E293B", marginTop: 2 }}>
                      {c.text}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {data.type === "messenger" && (
          <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <div
              style={{
                borderBottom: "2px solid #E2E8F0",
                paddingBottom: 14,
                marginBottom: 18,
              }}
            >
              <div style={{ fontSize: 26, fontWeight: 800, color: "#0F172A" }}>
                {data.contactName || "Mama ❤️"}
              </div>
              <div style={{ fontSize: 16, color: "#16A34A", fontWeight: 600 }}>
                Active now
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
              {(data.messages || []).map((m, idx) => {
                const start = idx * 20;
                const pop = spring({
                  frame: Math.max(0, frame - start),
                  fps,
                  config: { damping: 14, stiffness: 140 },
                });
                const isMe = m.sender === "me";
                return (
                  <div
                    key={idx}
                    style={{
                      alignSelf: isMe ? "flex-end" : "flex-start",
                      maxWidth: "82%",
                      transform: `scale(${pop})`,
                      backgroundColor: isMe ? "#2563EB" : "#E2E8F0",
                      color: isMe ? "#FFFFFF" : "#0F172A",
                      padding: "14px 18px",
                      borderRadius: 22,
                      fontSize: 22,
                      lineHeight: 1.35,
                      fontWeight: 500,
                    }}
                  >
                    {m.text}
                  </div>
                );
              })}

              {data.showTyping && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    backgroundColor: "#E2E8F0",
                    padding: "12px 18px",
                    borderRadius: 20,
                    fontSize: 24,
                    letterSpacing: 4,
                    color: "#475569",
                    opacity: 0.5 + 0.5 * Math.sin(frame * 0.3),
                  }}
                >
                  •••
                </div>
              )}

              {data.showSeen && (
                <div
                  style={{
                    alignSelf: "flex-end",
                    fontSize: 16,
                    color: "#64748B",
                    fontWeight: 600,
                    marginTop: -6,
                  }}
                >
                  Seen
                </div>
              )}
            </div>
          </div>
        )}

        {data.type === "incoming-call" && (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "50px 0 40px",
              color: "#F8FAFC",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 130,
                  height: 130,
                  borderRadius: "50%",
                  backgroundColor: "#334155",
                  margin: "0 auto 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 54,
                }}
              >
                📞
              </div>
              <div style={{ fontSize: 38, fontWeight: 800 }}>
                {data.contactName || "Unknown Number"}
              </div>
              <div style={{ fontSize: 22, color: "#94A3B8", marginTop: 8 }}>
                Incoming call...
              </div>
            </div>

            <div style={{ display: "flex", gap: 90 }}>
              <div
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: "50%",
                  backgroundColor: "#EF4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 36,
                }}
              >
                ✖
              </div>
              <div
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: "50%",
                  backgroundColor: "#22C55E",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 36,
                  transform: `scale(${1 + Math.sin(frame * 0.25) * 0.08})`,
                }}
              >
                📞
              </div>
            </div>
          </div>
        )}

        {data.type === "list-scroll" && (
          <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <div
              style={{
                backgroundColor: "#1E3A8A",
                color: "#FFFFFF",
                padding: "16px 18px",
                borderRadius: 14,
                fontSize: 21,
                fontWeight: 800,
                marginBottom: 14,
              }}
            >
              {data.listTitle || "OFFICIAL RESULTS"}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(data.listItems || []).map((item, idx) => {
                const isHighlight = data.highlightIndex === idx;
                return (
                  <div
                    key={idx}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 10,
                      fontSize: 20,
                      fontWeight: isHighlight ? 900 : 600,
                      backgroundColor: isHighlight ? "#FEF08A" : "#E2E8F0",
                      color: "#0F172A",
                      border: isHighlight ? "3px solid #CA8A04" : "none",
                    }}
                  >
                    {item}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
