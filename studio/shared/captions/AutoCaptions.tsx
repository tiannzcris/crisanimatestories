import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { CaptionWord, EpisodeScene, GenreId } from "../../types/episode";
import { GENRE_THEMES } from "../../themes/genreThemes";

interface AutoCaptionsProps {
  scenes: EpisodeScene[];
  captions?: CaptionWord[];
  genre: GenreId;
  isVertical: boolean;
}

/**
 * Renders safe-zone captions:
 * 1) If Whisper word-level `captions` exist, displays 3-5 word synced chunks with active-word highlight.
 * 2) Otherwise, automatically chunks each scene's `narration` cleanly across its duration.
 */
export const AutoCaptions: React.FC<AutoCaptionsProps> = ({
  scenes,
  captions,
  genre,
  isVertical,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;
  const theme = GENRE_THEMES[genre];

  // Mode 1: Precise Whisper word-level captions
  if (captions && captions.length > 0) {
    const wordsPerChunk = isVertical ? 4 : 6;
    let activeIdx = captions.findIndex(
      (w) => currentSec >= w.startSec && currentSec <= w.endSec + 0.15
    );
    if (activeIdx === -1) {
      // Check if we're just between two words in a short gap
      activeIdx = captions.findIndex(
        (w, i) =>
          currentSec > w.endSec &&
          captions[i + 1] &&
          currentSec < captions[i + 1].startSec &&
          captions[i + 1].startSec - w.endSec < 0.4
      );
    }
    if (activeIdx === -1) return null;

    const chunkStart = Math.floor(activeIdx / wordsPerChunk) * wordsPerChunk;
    const chunk = captions.slice(chunkStart, chunkStart + wordsPerChunk);

    return (
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: isVertical ? "22%" : undefined,
          bottom: isVertical ? undefined : "9%",
          transform: "translateX(-50%)",
          width: isVertical ? "86%" : "78%",
          textAlign: "center",
          pointerEvents: "none",
          zIndex: 40,
        }}
      >
        <div
          style={{
            display: "inline-block",
            backgroundColor: theme.captionBg,
            padding: theme.captionBg.endsWith("0)") ? "0" : "10px 24px",
            borderRadius: 16,
            fontFamily: theme.fontFamily,
            fontSize: isVertical ? 54 : 46,
            fontWeight: 900,
            lineHeight: 1.25,
            textShadow:
              "0 4px 0 #000, 0 -2px 0 #000, 3px 0 0 #000, -3px 0 0 #000, 0 8px 20px rgba(0,0,0,0.85)",
          }}
        >
          {chunk.map((w, idx) => {
            const globalIdx = chunkStart + idx;
            const isActive = globalIdx === activeIdx;
            return (
              <span
                key={globalIdx}
                style={{
                  color: isActive ? theme.captionHighlight : theme.captionColor,
                  marginRight: 12,
                  display: "inline-block",
                  transform: isActive ? "scale(1.07)" : "scale(1)",
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // Mode 2: Automatic scene narration fallback (works even before running Whisper!)
  let elapsed = 0;
  let currentScene: EpisodeScene | null = null;
  let localSec = 0;
  for (const s of scenes) {
    if (currentSec >= elapsed && currentSec < elapsed + s.durationSec) {
      currentScene = s;
      localSec = currentSec - elapsed;
      break;
    }
    elapsed += s.durationSec;
  }

  if (!currentScene || !currentScene.narration.trim()) return null;

  const words = currentScene.narration.trim().split(/\s+/);
  const wordsPerLine = isVertical ? 5 : 8;
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerLine) {
    chunks.push(words.slice(i, i + wordsPerLine).join(" "));
  }
  const chunkIdx = Math.min(
    chunks.length - 1,
    Math.floor((localSec / currentScene.durationSec) * chunks.length)
  );

  const chunkWords = chunks[chunkIdx].split(/\s+/);
  const activeWordInChunk = Math.min(
    chunkWords.length - 1,
    Math.floor(
      (((localSec / currentScene.durationSec) * chunks.length) % 1) *
        chunkWords.length
    )
  );
  const isHorrorPill = genre === "horror";

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: isVertical ? (isHorrorPill ? undefined : "20%") : undefined,
        bottom: isVertical ? (isHorrorPill ? "14%" : undefined) : "9%",
        transform: "translateX(-50%)",
        width: isVertical ? "88%" : "78%",
        textAlign: "center",
        pointerEvents: "none",
        zIndex: 40,
      }}
    >
      <div
        style={{
          display: "inline-block",
          backgroundColor: isHorrorPill ? "transparent" : theme.captionBg,
          padding: isHorrorPill || theme.captionBg.endsWith("0)") ? "0" : "10px 24px",
          borderRadius: 16,
          fontFamily: theme.fontFamily,
          fontSize: isVertical ? (isHorrorPill ? 56 : 52) : 44,
          fontWeight: 900,
          lineHeight: 1.3,
          textTransform: isHorrorPill ? "uppercase" : "none",
          color: theme.captionColor,
          textShadow:
            "0 4px 0 #000, 0 -2px 0 #000, 3px 0 0 #000, -3px 0 0 #000, 0 8px 20px rgba(0,0,0,0.85)",
        }}
      >
        {isHorrorPill
          ? chunkWords.map((w, idx) => (
              <span
                key={idx}
                style={{
                  display: "inline-block",
                  padding: idx === activeWordInChunk ? "2px 12px" : "2px 6px",
                  margin: "0 4px",
                  borderRadius: 10,
                  backgroundColor:
                    idx === activeWordInChunk ? "#E11D48" : "transparent",
                  color: "#FFFFFF",
                }}
              >
                {w}
              </span>
            ))
          : chunks[chunkIdx]}
      </div>
    </div>
  );
};
