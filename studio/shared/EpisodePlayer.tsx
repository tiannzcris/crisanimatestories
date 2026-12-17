import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  EpisodeData,
  EpisodeScene,
  SfxCue,
  ShotCut,
  ShotTarget,
  ShotType,
} from "../types/episode";
import {
  ForegroundDepthLayer,
  SceneBackground,
} from "./scenes/SceneBackground";
import { OvalCharacter } from "./characters/OvalCharacter";
import { PhoneUI } from "./overlays/PhoneUI";
import { KineticText } from "./overlays/KineticText";
import { MapTelemetry } from "./overlays/MapTelemetry";
import {
  CctvNightVisionWidget,
  FbLiveWidget,
  LineGraphWidget,
  SignboardWidget,
} from "./overlays/StoryOverlays";
import { AutoCaptions } from "./captions/AutoCaptions";

export interface EpisodePlayerProps {
  episode: EpisodeData;
}

const resolveAudioPath = (file: string, kind: "sfx" | "bgm"): string => {
  if (file.includes("/") || file.endsWith(".mp3") || file.endsWith(".wav")) {
    return file;
  }
  return `audio/${kind}/${file}.mp3`;
};

const normalizeSfxCues = (
  sfx?: string | SfxCue | SfxCue[]
): SfxCue[] => {
  if (!sfx) return [];
  if (typeof sfx === "string") {
    return [{ file: sfx, delaySec: 0, volume: 0.45 }];
  }
  if (Array.isArray(sfx)) {
    return sfx;
  }
  return [sfx];
};

const getActorPositionStyle = (
  position: ShotTarget,
  isVertical: boolean
): React.CSSProperties => {
  const bottom = isVertical ? "14%" : "9%";
  const mapX: Record<ShotTarget, string> = isVertical
    ? {
        "far-left": "16%",
        left: "28%",
        center: "50%",
        right: "72%",
        "far-right": "84%",
      }
    : {
        "far-left": "18%",
        left: "30%",
        center: "50%",
        right: "70%",
        "far-right": "82%",
      };

  return {
    position: "absolute",
    left: mapX[position] || "50%",
    bottom,
    transform: "translateX(-50%)",
    zIndex: position === "center" ? 18 : 15,
  };
};

const resolveFocusTarget = (
  scene: EpisodeScene,
  target?: ShotTarget,
  focusActor?: string
): ShotTarget => {
  if (target) return target;
  if (focusActor && scene.actors) {
    const found = scene.actors.find((a) => a.characterId === focusActor);
    if (found) return found.position;
  }
  if (scene.actors && scene.actors.length === 1) {
    return scene.actors[0].position;
  }
  return "center";
};

const getOriginXForTarget = (target: ShotTarget, tight: boolean): number => {
  if (tight) {
    switch (target) {
      case "far-left":
        return 4;
      case "left":
        return 12;
      case "right":
        return 88;
      case "far-right":
        return 96;
      case "center":
      default:
        return 50;
    }
  }
  switch (target) {
    case "far-left":
      return 12;
    case "left":
      return 24;
    case "right":
      return 76;
    case "far-right":
      return 88;
    case "center":
    default:
      return 50;
  }
};

interface ActiveShotState {
  shot: ShotType;
  target: ShotTarget;
  scale: number;
  originX: number;
  originY: number;
}

const computeActiveShot = (
  scene: EpisodeScene,
  frame: number,
  durationInFrames: number,
  isVertical: boolean
): ActiveShotState => {
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  let activeShot: ShotType = scene.shot ?? "medium";
  let activeTarget = resolveFocusTarget(scene, scene.shotTarget, scene.focusActor);
  let cutStartRatio = 0;
  let cutEndRatio = 1;
  let drift: "push-in" | "pull-out" | "static" = "push-in";

  if (scene.shotCuts && scene.shotCuts.length > 0) {
    const sorted: ShotCut[] = [...scene.shotCuts].sort(
      (a, b) => a.startRatio - b.startRatio
    );
    let idx = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (progress >= sorted[i].startRatio) {
        idx = i;
      }
    }
    const cut = sorted[idx];
    activeShot = cut.shot;
    activeTarget = resolveFocusTarget(
      scene,
      cut.target ?? scene.shotTarget,
      cut.focusActor ?? scene.focusActor
    );
    cutStartRatio = cut.startRatio;
    cutEndRatio = idx + 1 < sorted.length ? sorted[idx + 1].startRatio : 1;
    drift = cut.drift ?? (activeShot === "wide" ? "pull-out" : "push-in");
  } else {
    drift =
      scene.camera === "zoom-out"
        ? "pull-out"
        : scene.camera === "static"
        ? "static"
        : "push-in";
  }

  const cutSpan = Math.max(0.01, cutEndRatio - cutStartRatio);
  const localP = Math.max(0, Math.min(1, (progress - cutStartRatio) / cutSpan));

  let baseScale = 1.0;
  let driftDelta = 0.04;
  let originY = isVertical ? 64 : 58;
  let tightOrigin = false;

  switch (activeShot) {
    case "wide":
      baseScale = 1.0;
      driftDelta = 0.04;
      originY = 52;
      break;
    case "medium":
      baseScale = 1.08;
      driftDelta = 0.05;
      originY = isVertical ? 66 : 60;
      break;
    case "closeup":
      baseScale = isVertical ? 1.46 : 1.42;
      driftDelta = 0.07;
      originY = isVertical ? 71 : 65;
      tightOrigin = true;
      break;
    case "extreme-closeup":
      baseScale = isVertical ? 1.78 : 1.72;
      driftDelta = 0.09;
      originY = isVertical ? 69 : 63;
      tightOrigin = true;
      break;
    case "low-angle":
      baseScale = 1.24;
      driftDelta = 0.05;
      originY = 88;
      break;
    case "over-shoulder":
      baseScale = 1.34;
      driftDelta = 0.05;
      originY = isVertical ? 68 : 62;
      tightOrigin = true;
      break;
    case "insert":
      baseScale = 1.32;
      driftDelta = 0.06;
      originY = 42;
      break;
  }

  let scale = baseScale;
  if (drift === "push-in") {
    scale = interpolate(localP, [0, 1], [baseScale, baseScale + driftDelta]);
  } else if (drift === "pull-out") {
    scale = interpolate(localP, [0, 1], [baseScale + driftDelta, baseScale]);
  }

  const originX =
    activeShot === "wide" || activeShot === "insert"
      ? 50
      : getOriginXForTarget(activeTarget, tightOrigin);

  return {
    shot: activeShot,
    target: activeTarget,
    scale,
    originX,
    originY,
  };
};

const SceneAudioLayer: React.FC<{
  scene: EpisodeScene;
  durationInFrames: number;
  fps: number;
}> = ({ scene, durationInFrames, fps }) => {
  const cues = normalizeSfxCues(scene.sfx);

  // Auto-add subtle rain ambience when weather === "rain" unless explicitly disabled
  const ambientFile =
    scene.ambientSfx === "none"
      ? null
      : scene.ambientSfx
      ? resolveAudioPath(scene.ambientSfx, "sfx")
      : scene.weather === "rain"
      ? "audio/sfx/rain-loop.mp3"
      : null;

  const ambientVol =
    scene.ambientVolume ?? (scene.ambientSfx ? 0.24 : 0.17);

  return (
    <>
      {ambientFile && (
        <Audio
          src={staticFile(ambientFile)}
          volume={(f) => {
            const fadeIn = Math.min(1, f / Math.max(1, Math.round(fps * 0.35)));
            const fadeOut = Math.min(
              1,
              (durationInFrames - f) / Math.max(1, Math.round(fps * 0.35))
            );
            return ambientVol * Math.max(0, Math.min(fadeIn, fadeOut));
          }}
          loop
        />
      )}

      {cues.map((cue, idx) => {
        const delayFrames = Math.max(0, Math.round((cue.delaySec ?? 0) * fps));
        if (delayFrames >= durationInFrames) return null;
        const remainingFrames = Math.max(1, durationInFrames - delayFrames);
        const srcPath = resolveAudioPath(cue.file, "sfx");

        return (
          <Sequence
            key={`sfx-${scene.id}-${idx}`}
            from={delayFrames}
            durationInFrames={remainingFrames}
            layout="none"
          >
            <Audio
              src={staticFile(srcPath)}
              volume={cue.volume ?? 0.45}
              loop={cue.loop ?? false}
            />
          </Sequence>
        );
      })}
    </>
  );
};

const SceneView: React.FC<{
  scene: EpisodeScene;
  episode: EpisodeData;
  durationInFrames: number;
  isVertical: boolean;
  fps: number;
}> = ({ scene, episode, durationInFrames, isVertical, fps }) => {
  const frame = useCurrentFrame();
  const baseActorScale = isVertical ? 2.0 : 1.5;
  const activeShot = computeActiveShot(scene, frame, durationInFrames, isVertical);

  // Determine which side gets the out-of-focus foreground peek silhouette on over-shoulder shots
  const peekOnLeft = activeShot.target === "right" || activeShot.target === "far-right";

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {/* Multi-Layer Scene SFX & Ambient Audio */}
      <SceneAudioLayer scene={scene} durationInFrames={durationInFrames} fps={fps} />

      {/* Cinematography Camera Rig (Frames World + Props + Actors together while keeping HUD/Captions sharp!) */}
      <AbsoluteFill
        style={{
          transformOrigin: `${activeShot.originX}% ${activeShot.originY}%`,
          transform: `scale(${activeShot.scale})`,
        }}
      >
        {/* 2.5D Background Layer (Stylized Procedural or Toon-Matched 3D Image) */}
        <SceneBackground
          background={scene.background}
          backgroundImage={scene.backgroundImage}
          genre={episode.genre}
          weather={scene.weather}
          storeName={scene.storeName}
          ducksCount={scene.ducksCount}
          camera={scene.camera}
          blur={scene.blurBg}
          durationInFrames={durationInFrames}
        />

        {/* Wooden Signboard Prop (behind/beside actors) */}
        {scene.signboardOverlay && (
          <SignboardWidget data={scene.signboardOverlay} isVertical={isVertical} />
        )}

        {/* Map Telemetry Layer (Point Nemo / Zack style) */}
        {scene.mapOverlay && (
          <MapTelemetry data={scene.mapOverlay} isVertical={isVertical} />
        )}

        {/* Animated Line Graph Layer */}
        {scene.lineGraphOverlay && (
          <LineGraphWidget data={scene.lineGraphOverlay} isVertical={isVertical} />
        )}

        {/* Story-Matched 2D Characters (Silent Acting during narration, Viseme Lip-Sync during direct dialogue!) */}
        {(scene.actors || []).map((actor, idx) => {
          const profile = episode.characters[actor.characterId];
          if (!profile) return null;
          return (
            <div
              key={`${actor.characterId}-${idx}`}
              style={getActorPositionStyle(actor.position, isVertical)}
            >
              <OvalCharacter
                profile={profile}
                expression={actor.expression}
                pose={actor.pose}
                speaking={actor.speaking ?? false}
                dialogueText={actor.dialogueText || scene.narration}
                dialogueStartRatio={actor.dialogueStartRatio}
                dialogueEndRatio={actor.dialogueEndRatio}
                sceneDurationFrames={durationInFrames}
                sweat={actor.sweat}
                reactionMark={actor.reactionMark}
                scale={(actor.scale ?? 1) * baseActorScale}
                flipX={actor.flipX}
              />
            </div>
          );
        })}

        {/* 2.5D Foreground Depth Layer (Rain, lightning flash, sunset tint) */}
        <ForegroundDepthLayer
          enabled={scene.foregroundGrass || activeShot.shot === "low-angle"}
          weather={scene.weather}
          lightning={scene.lightning}
          camera={scene.camera}
          durationInFrames={durationInFrames}
        />
      </AbsoluteFill>

      {/* Over-the-Shoulder / Peek Out-of-Focus Foreground Frame */}
      {activeShot.shot === "over-shoulder" && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            zIndex: 28,
            background: peekOnLeft
              ? "linear-gradient(90deg, rgba(2,6,23,0.86) 0%, rgba(2,6,23,0.52) 12%, rgba(2,6,23,0) 27%)"
              : "linear-gradient(270deg, rgba(2,6,23,0.86) 0%, rgba(2,6,23,0.52) 12%, rgba(2,6,23,0) 27%)",
          }}
        />
      )}

      {/* Extreme Close-Up Dramatic Focus Vignette */}
      {activeShot.shot === "extreme-closeup" && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            zIndex: 29,
            background:
              "radial-gradient(circle at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)",
          }}
        />
      )}

      {/* Horror CCTV Night-Vision Mode */}
      {scene.cctvOverlay && (
        <CctvNightVisionWidget data={scene.cctvOverlay} isVertical={isVertical} />
      )}

      {/* Phone UI Insert Layer */}
      {scene.phoneOverlay && (
        <PhoneUI data={scene.phoneOverlay} isVertical={isVertical} />
      )}

      {/* FB Live Overlay (LIVE badge + rising viewers + floating hearts + chat) */}
      {scene.fbLiveOverlay && (
        <FbLiveWidget data={scene.fbLiveOverlay} isVertical={isVertical} />
      )}

      {/* Kinetic Typography / Comic Pop-ups / Stamps / Lower Thirds */}
      {scene.kineticOverlay && (
        <KineticText data={scene.kineticOverlay} isVertical={isVertical} />
      )}
    </AbsoluteFill>
  );
};

export const EpisodePlayer: React.FC<EpisodePlayerProps> = ({ episode }) => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const isVertical = height > width;

  const bgmSrc = episode.bgmFile
    ? resolveAudioPath(episode.bgmFile, "bgm")
    : null;
  const bgmBaseVol = episode.bgmVolume ?? 0.14;

  let frameCursor = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#020617" }}>
      {episode.audioFile && <Audio src={staticFile(episode.audioFile)} volume={1} />}
      {bgmSrc && (
        <Audio
          src={staticFile(bgmSrc)}
          volume={(f) => {
            const fadeIn = Math.min(1, f / Math.max(1, Math.round(fps * 0.8)));
            const fadeOut = Math.min(
              1,
              (durationInFrames - f) / Math.max(1, Math.round(fps * 1.2))
            );
            return bgmBaseVol * Math.max(0, Math.min(fadeIn, fadeOut));
          }}
          loop
        />
      )}

      {episode.scenes.map((scene) => {
        const sceneDurationFrames = Math.max(1, Math.round(scene.durationSec * fps));
        const from = frameCursor;
        frameCursor += sceneDurationFrames;

        return (
          <Sequence
            key={scene.id}
            from={from}
            durationInFrames={sceneDurationFrames}
            name={scene.id}
          >
            <SceneView
              scene={scene}
              episode={episode}
              durationInFrames={sceneDurationFrames}
              isVertical={isVertical}
              fps={fps}
            />
          </Sequence>
        );
      })}

      <AutoCaptions
        scenes={episode.scenes}
        captions={episode.captions}
        genre={episode.genre}
        isVertical={isVertical}
      />
    </AbsoluteFill>
  );
};
