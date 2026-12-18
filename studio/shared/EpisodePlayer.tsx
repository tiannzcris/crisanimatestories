import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  EpisodeData,
  EpisodeScene,
  GenreId,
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

const SFX_ALIASES: Record<string, string> = {
  rain: "rain-loop",
  thunder: "thunder-boom",
  clock: "clock-tick",
  tick: "clock-tick",
  "clock-tick": "clock-tick",
  heart: "heartbeat",
  heartbeat: "heartbeat",
  whoosh: "whoosh",
  swoosh: "whoosh",
  boom: "boom-impact",
  impact: "boom-impact",
  knock: "door-knock",
  gasp: "gasp-sting",
  sting: "gasp-sting",
  quack: "duck-quack",
  duck: "duck-quack",
};

const BGM_ALIASES: Record<string, string> = {
  horror: "horror-drone",
  drama: "drama-warm",
  comedy: "comedy-upbeat",
  doc: "doc-pulse",
  explainer: "doc-pulse",
};

const GENRE_DEFAULT_BGM: Record<GenreId, { file: string; volume: number }> = {
  horror: { file: "horror-drone", volume: 0.16 },
  "pinoy-drama": { file: "drama-warm", volume: 0.14 },
  "life-stories": { file: "drama-warm", volume: 0.14 },
  comedy: { file: "comedy-upbeat", volume: 0.14 },
  explainer: { file: "doc-pulse", volume: 0.13 },
  "mystery-maps": { file: "doc-pulse", volume: 0.13 },
  "zack-explainers": { file: "doc-pulse", volume: 0.13 },
};

const resolveAudioPath = (file: string, kind: "sfx" | "bgm"): string => {
  const trimmed = file.trim();
  const lower = trimmed.toLowerCase();
  if (trimmed.includes("/") || lower.endsWith(".mp3") || lower.endsWith(".wav")) {
    return trimmed;
  }
  const normalized = lower.replace(/\s+/g, "-");
  const aliases = kind === "sfx" ? SFX_ALIASES : BGM_ALIASES;
  const canonical = aliases[normalized] ?? normalized;
  return `audio/${kind}/${canonical}.mp3`;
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

const ACTOR_ANCHORS_X_VERTICAL: Record<ShotTarget, number> = {
  "far-left": 16,
  left: 28,
  center: 50,
  right: 72,
  "far-right": 84,
};

const ACTOR_ANCHORS_X_HORIZONTAL: Record<ShotTarget, number> = {
  "far-left": 18,
  left: 30,
  center: 50,
  right: 70,
  "far-right": 82,
};

const clamp = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

const getActorPositionStyle = (
  position: ShotTarget,
  isVertical: boolean
): React.CSSProperties => {
  const bottom = isVertical ? "14%" : "9%";
  const mapX = isVertical ? ACTOR_ANCHORS_X_VERTICAL : ACTOR_ANCHORS_X_HORIZONTAL;

  return {
    position: "absolute",
    left: `${mapX[position] ?? 50}%`,
    bottom,
    transform: "translateX(-50%)",
    zIndex: position === "center" ? 18 : 15,
  };
};

interface FocusInfo {
  target: ShotTarget;
  actorScale: number;
}

const resolveFocusInfo = (
  scene: EpisodeScene,
  target?: ShotTarget,
  focusActor?: string
): FocusInfo => {
  const actors = scene.actors ?? [];
  if (focusActor) {
    const byId = actors.find((a) => a.characterId === focusActor);
    if (byId) {
      return {
        target: target ?? byId.position,
        actorScale: byId.scale ?? 1,
      };
    }
  }
  if (target) {
    const byPos = actors.find((a) => a.position === target);
    return {
      target,
      actorScale: byPos?.scale ?? 1,
    };
  }
  if (actors.length === 1) {
    return {
      target: actors[0].position,
      actorScale: actors[0].scale ?? 1,
    };
  }
  const centerActor = actors.find((a) => a.position === "center");
  return {
    target: "center",
    actorScale: centerActor?.scale ?? 1,
  };
};

interface ActiveShotState {
  shot: ShotType;
  target: ShotTarget;
  scale: number;
  originX: number;
  originY: number;
  overShoulderOpacity: number;
  extremeCloseupOpacity: number;
  peekOnLeft: boolean;
}

const evaluateShotState = (params: {
  shot: ShotType;
  target: ShotTarget;
  actorScale: number;
  localP: number;
  drift: "push-in" | "pull-out" | "static";
  isVertical: boolean;
  canvasHeight: number;
}): ActiveShotState => {
  const { shot, target, actorScale, localP, drift, isVertical, canvasHeight } =
    params;

  const bottomPct = isVertical ? 14 : 9;
  const baseActorScale = isVertical ? 2.0 : 1.5;
  const actorHeightPct =
    ((350 * baseActorScale * actorScale) / Math.max(1, canvasHeight)) * 100;
  const faceY = 100 - bottomPct - (242 / 350) * actorHeightPct;
  const actorX =
    (isVertical ? ACTOR_ANCHORS_X_VERTICAL : ACTOR_ANCHORS_X_HORIZONTAL)[
      target
    ] ?? 50;
  const peekOnLeft = target === "right" || target === "far-right";

  let baseScale = 1.0;
  let driftDelta = 0.04;
  let targetScreenX = 50;
  let targetScreenY = isVertical ? 56 : 50;
  let fixedOriginX: number | null = null;
  let fixedOriginY: number | null = null;

  switch (shot) {
    case "wide":
      baseScale = 1.0;
      driftDelta = 0.04;
      fixedOriginX = 50;
      fixedOriginY = 50;
      break;
    case "medium":
      baseScale = 1.1;
      driftDelta = 0.05;
      targetScreenX = 50;
      targetScreenY = isVertical ? 60 : 54;
      break;
    case "closeup":
      baseScale = isVertical ? 1.46 : 1.42;
      driftDelta = 0.06;
      targetScreenX = 50;
      targetScreenY = isVertical ? 56 : 50;
      break;
    case "extreme-closeup":
      baseScale = isVertical ? 1.78 : 1.72;
      driftDelta = 0.07;
      targetScreenX = 50;
      targetScreenY = isVertical ? 55 : 48;
      break;
    case "low-angle":
      baseScale = 1.24;
      driftDelta = 0.05;
      targetScreenX = 50;
      fixedOriginY = 86;
      break;
    case "over-shoulder":
      baseScale = 1.34;
      driftDelta = 0.05;
      targetScreenX = peekOnLeft ? 60 : 40;
      targetScreenY = isVertical ? 58 : 52;
      break;
    case "insert":
      baseScale = 1.28;
      driftDelta = 0.05;
      fixedOriginX = 50;
      fixedOriginY = isVertical ? 44 : 50;
      break;
  }

  let scale = baseScale;
  if (drift === "push-in") {
    scale = interpolate(localP, [0, 1], [baseScale, baseScale + driftDelta]);
  } else if (drift === "pull-out") {
    scale = interpolate(localP, [0, 1], [baseScale + driftDelta, baseScale]);
  }

  const originX =
    fixedOriginX !== null
      ? fixedOriginX
      : Math.abs(scale - 1) < 1e-3
      ? 50
      : clamp((actorX * scale - targetScreenX) / (scale - 1), 0, 100);

  const originY =
    fixedOriginY !== null
      ? fixedOriginY
      : Math.abs(scale - 1) < 1e-3
      ? 50
      : clamp((faceY * scale - targetScreenY) / (scale - 1), 0, 100);

  return {
    shot,
    target,
    scale,
    originX,
    originY,
    overShoulderOpacity: shot === "over-shoulder" ? 1 : 0,
    extremeCloseupOpacity: shot === "extreme-closeup" ? 1 : 0,
    peekOnLeft,
  };
};

const computeActiveShot = (
  scene: EpisodeScene,
  frame: number,
  durationInFrames: number,
  isVertical: boolean,
  canvasHeight: number
): ActiveShotState => {
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  if (scene.shotCuts && scene.shotCuts.length > 0) {
    const sorted: ShotCut[] = [...scene.shotCuts].sort(
      (a, b) => a.startRatio - b.startRatio
    );
    const toCutStartFrame = (ratio: number): number =>
      ratio <= 0
        ? 0
        : Math.min(durationInFrames, Math.ceil(ratio * durationInFrames - 1e-9));
    const cutStartFrames = sorted.map((c) => toCutStartFrame(c.startRatio));

    let idx = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (frame >= cutStartFrames[i]) {
        idx = i;
      }
    }

    const cut = sorted[idx];
    const cutStartFrame = cutStartFrames[idx];
    const cutEndFrame =
      idx + 1 < sorted.length ? cutStartFrames[idx + 1] : durationInFrames;
    const cutLengthFrames = Math.max(1, cutEndFrame - cutStartFrame);
    const localP = Math.max(
      0,
      Math.min(1, (frame - cutStartFrame) / cutLengthFrames)
    );

    const focus = resolveFocusInfo(
      scene,
      cut.target ?? scene.shotTarget,
      cut.focusActor ?? scene.focusActor
    );
    const drift = cut.drift ?? (cut.shot === "wide" ? "pull-out" : "push-in");

    const currState = evaluateShotState({
      shot: cut.shot,
      target: focus.target,
      actorScale: focus.actorScale,
      localP,
      drift,
      isVertical,
      canvasHeight,
    });

    if (idx > 0 && (cut.transition ?? "smooth") !== "cut") {
      const requestedFrames = Math.max(0, cut.transitionFrames ?? 10);
      const transitionDur = Math.min(requestedFrames, cutLengthFrames);
      const framesIntoCut = frame - cutStartFrame;

      if (transitionDur > 0 && framesIntoCut >= 0 && framesIntoCut < transitionDur) {
        const prevCut = sorted[idx - 1];
        const prevFocus = resolveFocusInfo(
          scene,
          prevCut.target ?? scene.shotTarget,
          prevCut.focusActor ?? scene.focusActor
        );
        const prevDrift =
          prevCut.drift ?? (prevCut.shot === "wide" ? "pull-out" : "push-in");
        const prevState = evaluateShotState({
          shot: prevCut.shot,
          target: prevFocus.target,
          actorScale: prevFocus.actorScale,
          localP: 1,
          drift: prevDrift,
          isVertical,
          canvasHeight,
        });

        const t = Easing.inOut(Easing.cubic)(framesIntoCut / transitionDur);
        return {
          shot: currState.shot,
          target: currState.target,
          scale: interpolate(t, [0, 1], [prevState.scale, currState.scale]),
          originX: interpolate(t, [0, 1], [prevState.originX, currState.originX]),
          originY: interpolate(t, [0, 1], [prevState.originY, currState.originY]),
          overShoulderOpacity: interpolate(
            t,
            [0, 1],
            [prevState.overShoulderOpacity, currState.overShoulderOpacity]
          ),
          extremeCloseupOpacity: interpolate(
            t,
            [0, 1],
            [prevState.extremeCloseupOpacity, currState.extremeCloseupOpacity]
          ),
          peekOnLeft:
            currState.shot === "over-shoulder"
              ? currState.peekOnLeft
              : prevState.peekOnLeft,
        };
      }
    }

    return currState;
  }

  const activeShot: ShotType = scene.shot ?? "medium";
  const focus = resolveFocusInfo(scene, scene.shotTarget, scene.focusActor);
  const drift: "push-in" | "pull-out" | "static" =
    scene.camera === "zoom-out"
      ? "pull-out"
      : scene.camera === "static"
      ? "static"
      : "push-in";

  return evaluateShotState({
    shot: activeShot,
    target: focus.target,
    actorScale: focus.actorScale,
    localP: progress,
    drift,
    isVertical,
    canvasHeight,
  });
};

const computeOuterCameraTransform = (
  camera: EpisodeScene["camera"],
  frame: number,
  durationInFrames: number
): { scale: number; tx: number; ty: number } => {
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));
  if (camera === "shake") {
    const decay = Math.max(0, 1 - frame / 12);
    return {
      scale: 1.04,
      tx: Math.sin(frame * 1.7) * 6 * decay,
      ty: Math.cos(frame * 2.1) * 4 * decay,
    };
  }
  if (camera === "pan-left") {
    return {
      scale: 1.08,
      tx: interpolate(progress, [0, 1], [32, -32]),
      ty: 0,
    };
  }
  if (camera === "pan-right") {
    return {
      scale: 1.08,
      tx: interpolate(progress, [0, 1], [-32, 32]),
      ty: 0,
    };
  }
  return { scale: 1, tx: 0, ty: 0 };
};

const SceneAudioLayer: React.FC<{
  scene: EpisodeScene;
  durationInFrames: number;
  fps: number;
}> = ({ scene, durationInFrames, fps }) => {
  const explicitCues = normalizeSfxCues(scene.sfx);
  const cues: SfxCue[] = [...explicitCues];
  const ambientDisabled = scene.ambientSfx?.trim().toLowerCase() === "none";

  // Auto-trigger thunder-boom on lightning scenes if no explicit thunder cue is present
  const hasThunderCue = explicitCues.some(
    (c) => resolveAudioPath(c.file, "sfx") === "audio/sfx/thunder-boom.mp3"
  );
  if (scene.lightning === true && !hasThunderCue) {
    cues.push({
      file: "thunder-boom",
      delaySec: 0.45,
      volume: 0.48,
    });
  }

  // Auto-schedule subtle transition whoosh on intra-scene shotCuts (startRatio > 0)
  if (scene.shotCuts && scene.shotCuts.length > 0 && !ambientDisabled) {
    for (const cut of scene.shotCuts) {
      if (cut.startRatio <= 0) continue;
      const startSec = cut.startRatio * scene.durationSec;
      const hasNearbyCue = explicitCues.some(
        (c) => Math.abs((c.delaySec ?? 0) - startSec) <= 0.65
      );
      if (!hasNearbyCue) {
        cues.push({
          file: "whoosh",
          delaySec: Math.max(0, startSec - 0.1),
          volume: 0.18,
        });
      }
    }
  }

  // Auto-add ambient SFX: explicit -> rain weather -> clock-3am background (unless disabled with "none")
  const ambientFile = ambientDisabled
    ? null
    : scene.ambientSfx
    ? resolveAudioPath(scene.ambientSfx, "sfx")
    : scene.weather === "rain"
    ? "audio/sfx/rain-loop.mp3"
    : scene.background === "clock-3am"
    ? "audio/sfx/clock-tick.mp3"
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
        const baseVol = cue.volume ?? 0.45;
        const isLoop = cue.loop ?? false;
        const fadeInFrames = isLoop ? Math.max(1, Math.round(fps * 0.12)) : 0;
        const fadeOutFrames =
          remainingFrames > Math.round(fps * 0.3)
            ? Math.max(1, Math.round(fps * 0.25))
            : 0;

        return (
          <Sequence
            key={`sfx-${scene.id}-${idx}`}
            from={delayFrames}
            durationInFrames={remainingFrames}
            layout="none"
          >
            <Audio
              src={staticFile(srcPath)}
              volume={(f) => {
                const fadeIn =
                  fadeInFrames > 0 ? Math.min(1, f / fadeInFrames) : 1;
                const fadeOut =
                  fadeOutFrames > 0
                    ? Math.min(1, (remainingFrames - f) / fadeOutFrames)
                    : 1;
                return baseVol * Math.max(0, Math.min(fadeIn, fadeOut));
              }}
              loop={isLoop}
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
  canvasHeight: number;
  fps: number;
}> = ({ scene, episode, durationInFrames, isVertical, canvasHeight, fps }) => {
  const frame = useCurrentFrame();
  const baseActorScale = isVertical ? 2.0 : 1.5;
  const activeShot = computeActiveShot(
    scene,
    frame,
    durationInFrames,
    isVertical,
    canvasHeight
  );
  const outerCam = computeOuterCameraTransform(
    scene.camera,
    frame,
    durationInFrames
  );
  const hasOuterCamTransform =
    outerCam.scale !== 1 || outerCam.tx !== 0 || outerCam.ty !== 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {/* Multi-Layer Scene SFX & Ambient Audio */}
      <SceneAudioLayer scene={scene} durationInFrames={durationInFrames} fps={fps} />

      {/* Outer Scene Camera Wrapper (shake / pan overscan with centered origin — zero edge gaps!) */}
      <AbsoluteFill
        style={{
          transformOrigin: "center center",
          transform: hasOuterCamTransform
            ? `translate(${outerCam.tx}px, ${outerCam.ty}px) scale(${outerCam.scale})`
            : undefined,
        }}
      >
        {/* Inner Cinematography Shot Rig (Frames World + Props + Actors together while keeping HUD/Captions sharp!) */}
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
            camera="static"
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
            camera="static"
            durationInFrames={durationInFrames}
          />
        </AbsoluteFill>
      </AbsoluteFill>

      {/* Over-the-Shoulder / Peek Out-of-Focus Foreground Frame */}
      {activeShot.overShoulderOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            zIndex: 28,
            background: activeShot.peekOnLeft
              ? `linear-gradient(90deg, rgba(2,6,23,${0.86 * activeShot.overShoulderOpacity}) 0%, rgba(2,6,23,${0.52 * activeShot.overShoulderOpacity}) 12%, rgba(2,6,23,0) 27%)`
              : `linear-gradient(270deg, rgba(2,6,23,${0.86 * activeShot.overShoulderOpacity}) 0%, rgba(2,6,23,${0.52 * activeShot.overShoulderOpacity}) 12%, rgba(2,6,23,0) 27%)`,
          }}
        />
      )}

      {/* Extreme Close-Up Dramatic Focus Vignette */}
      {activeShot.extremeCloseupOpacity > 0.01 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            zIndex: 29,
            background: `radial-gradient(circle at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${0.45 * activeShot.extremeCloseupOpacity}) 100%)`,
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

  const defaultBgm = GENRE_DEFAULT_BGM[episode.genre];
  const bgmDisabled = episode.bgmFile?.trim().toLowerCase() === "none";
  const bgmSrc = bgmDisabled
    ? null
    : episode.bgmFile
    ? resolveAudioPath(episode.bgmFile, "bgm")
    : defaultBgm
    ? resolveAudioPath(defaultBgm.file, "bgm")
    : null;
  const bgmBaseVol =
    episode.bgmVolume ?? (episode.bgmFile ? 0.14 : defaultBgm?.volume ?? 0.14);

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
              canvasHeight={height}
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
