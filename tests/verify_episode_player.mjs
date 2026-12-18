import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const realRemotion = require("remotion");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const FrameContext = React.createContext(0);
const VideoConfigContext = React.createContext({
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 300,
  id: "test-comp",
});
const SequenceContext = React.createContext({ from: 0, durationInFrames: 300 });

const harnessState = {
  audios: [],
  sceneBackgroundCalls: [],
};

globalThis.__REMOTION_HARNESS__ = {
  interpolate: realRemotion.interpolate,
  Easing: realRemotion.Easing,
  spring: realRemotion.spring,
  staticFile: realRemotion.staticFile,
  useCurrentFrame: () => React.useContext(FrameContext),
  useVideoConfig: () => React.useContext(VideoConfigContext),
  AbsoluteFill: ({ children, style, ...rest }) =>
    React.createElement(
      "div",
      {
        "data-remotion-fill": "1",
        style: { position: "absolute", inset: 0, ...style },
        ...rest,
      },
      children
    ),
  Img: ({ src, style, ...rest }) =>
    React.createElement("img", { src, style, ...rest }),
  Sequence: ({ from = 0, durationInFrames = 300, name, children }) => {
    const parentFrame = React.useContext(FrameContext);
    const parentSeq = React.useContext(SequenceContext);
    const seqDur = durationInFrames ?? 300;
    const localFrame = parentFrame - from;
    return React.createElement(
      SequenceContext.Provider,
      { value: { from, durationInFrames: seqDur, name: name ?? parentSeq.name } },
      React.createElement(
        FrameContext.Provider,
        { value: localFrame },
        React.createElement(
          "div",
          {
            "data-remotion-seq": name || "seq",
            "data-from": String(from),
            "data-dur": String(seqDur),
          },
          children
        )
      )
    );
  },
  Audio: ({ src, volume, loop = false }) => {
    const seq = React.useContext(SequenceContext);
    const dur = Math.max(1, seq.durationInFrames);
    const evalVol = (f) => (typeof volume === "function" ? volume(f) : volume ?? 1);
    const mid = Math.floor(dur / 2);
    const nearEnd = Math.max(0, dur - 1);
    harnessState.audios.push({
      src,
      loop: Boolean(loop),
      seqFrom: seq.from,
      seqDuration: dur,
      seqName: seq.name,
      volStart: evalVol(0),
      volMid: evalVol(mid),
      volNearEnd: evalVol(nearEnd),
      volPastEnd: evalVol(dur),
      evalVol,
    });
    return React.createElement("audio", {
      "data-src": src,
      "data-loop": String(Boolean(loop)),
    });
  },
};

async function loadBundledComponents() {
  const entryCode = `
    export { EpisodePlayer } from "./studio/shared/EpisodePlayer";
    export { SceneBackground } from "./studio/shared/scenes/SceneBackground";
    export { EPISODE_REGISTRY } from "./studio/registry";
  `;

  const result = await esbuild.build({
    stdin: {
      contents: entryCode,
      resolveDir: ROOT,
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    jsx: "automatic",
    external: ["react", "react-dom", "react/jsx-runtime"],
    plugins: [
      {
        name: "remotion-harness",
        setup(build) {
          build.onResolve({ filter: /^remotion$/ }, () => ({
            path: "remotion-harness",
            namespace: "remotion-harness",
          }));
          build.onLoad({ filter: /.*/, namespace: "remotion-harness" }, () => ({
            contents: `
              const h = globalThis.__REMOTION_HARNESS__;
              module.exports = h;
            `,
            loader: "js",
          }));
        },
      },
    ],
  });

  const code = result.outputFiles[0].text;
  const mod = { exports: {} };
  const fn = new Function("exports", "require", "module", code);
  fn(mod.exports, require, mod);
  return mod.exports;
}

const { EpisodePlayer, SceneBackground, EPISODE_REGISTRY } = await loadBundledComponents();

function computeTotalFrames(ep) {
  const fps = ep.fps ?? 30;
  const totalSec = ep.scenes.reduce((acc, s) => acc + s.durationSec, 0);
  return Math.max(fps, Math.round(totalSec * fps));
}

function renderEpisode(ep, { frame = 0, width = 1080, height = 1920, fps = 30 } = {}) {
  const durationInFrames = computeTotalFrames(ep);
  harnessState.audios = [];
  const html = renderToStaticMarkup(
    React.createElement(
      VideoConfigContext.Provider,
      { value: { width, height, fps, durationInFrames, id: ep.id } },
      React.createElement(
        SequenceContext.Provider,
        { value: { from: 0, durationInFrames, name: "root" } },
        React.createElement(
          FrameContext.Provider,
          { value: frame },
          React.createElement(EpisodePlayer, { episode: ep })
        )
      )
    )
  );
  return { html, audios: [...harnessState.audios], durationInFrames };
}

function renderSceneBackground(props, { frame = 0, width = 1920, height = 1080, fps = 30 } = {}) {
  return renderToStaticMarkup(
    React.createElement(
      VideoConfigContext.Provider,
      { value: { width, height, fps, durationInFrames: props.durationInFrames ?? 120, id: "bg" } },
      React.createElement(
        FrameContext.Provider,
        { value: frame },
        React.createElement(SceneBackground, props)
      )
    )
  );
}

function extractShotRigTransforms(html) {
  const origins = [...html.matchAll(/transform-origin:([^;"]+)/g)].map((m) => m[1].trim());
  const transforms = [...html.matchAll(/transform:([^;"]+)/g)].map((m) => m[1].trim());
  return { origins, transforms };
}

function findShotRigStyle(html) {
  // Inner shot rig is the div with percentage transform-origin (`X% Y%`) and `scale(...)`
  const matches = [
    ...html.matchAll(/style="([^"]*transform-origin:\s*([0-9.]+)%\s+([0-9.]+)%[^"]*)"/g),
  ];
  assert.ok(matches.length > 0, "Expected inner shot rig with percentage transform-origin");
  const styleStr = matches[0][1];
  const originX = parseFloat(matches[0][2]);
  const originY = parseFloat(matches[0][3]);
  const scaleMatch = styleStr.match(/transform:scale\(([0-9.]+)\)/);
  assert.ok(scaleMatch, `Expected transform:scale(...) in shot rig style: ${styleStr}`);
  return { originX, originY, scale: parseFloat(scaleMatch[1]) };
}

function findOuterCameraStyle(html) {
  const match = html.match(
    /style="([^"]*transform-origin:center center[^"]*)"/
  );
  if (!match) return null;
  const styleStr = match[1];
  const tMatch = styleStr.match(
    /transform:translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/
  );
  if (!tMatch) return { raw: styleStr };
  return {
    tx: parseFloat(tMatch[1]),
    ty: parseFloat(tMatch[2]),
    scale: parseFloat(tMatch[3]),
  };
}

function makeBaseEpisode(overrides = {}) {
  return {
    id: "test-ep",
    title: "Test Episode",
    language: "pinoy",
    genre: "horror",
    fps: 30,
    characters: {
      hero: {
        name: "Hero",
        skinColor: "#E5B488",
        hairStyle: "neat",
        hairColor: "#111111",
        shirtColor: "#334155",
      },
    },
    scenes: [
      {
        id: "s1",
        durationSec: 4.0,
        narration: "Test narration.",
        background: "sari-sari-store",
        camera: "static",
        actors: [{ characterId: "hero", position: "center", speaking: false }],
      },
    ],
    ...overrides,
  };
}

test("R1: Audio alias resolution, genre auto-BGM, bgmFile='none', and auto micro-SFX", () => {
  // 1. Genre default BGM across all 7 genres
  const expectedGenreBgm = {
    horror: "/audio/bgm/horror-drone.mp3",
    "pinoy-drama": "/audio/bgm/drama-warm.mp3",
    "life-stories": "/audio/bgm/drama-warm.mp3",
    comedy: "/audio/bgm/comedy-upbeat.mp3",
    explainer: "/audio/bgm/doc-pulse.mp3",
    "mystery-maps": "/audio/bgm/doc-pulse.mp3",
    "zack-explainers": "/audio/bgm/doc-pulse.mp3",
  };

  for (const [genre, expectedSrc] of Object.entries(expectedGenreBgm)) {
    const ep = makeBaseEpisode({ genre });
    const { audios } = renderEpisode(ep);
    const bgm = audios.find((a) => a.src.includes("/audio/bgm/"));
    assert.ok(bgm, `Missing default BGM for genre ${genre}`);
    assert.equal(bgm.src, expectedSrc);
    assert.equal(bgm.loop, true);
  }

  // 2. bgmFile === "none" disables BGM
  const noBgmEp = makeBaseEpisode({ bgmFile: "none" });
  const noBgmRes = renderEpisode(noBgmEp);
  assert.equal(
    noBgmRes.audios.filter((a) => a.src.includes("/audio/bgm/")).length,
    0,
    "bgmFile='none' should disable BGM"
  );

  // 3. Shorthand SFX + BGM alias resolution + passthrough
  const aliasEp = makeBaseEpisode({
    bgmFile: "doc",
    scenes: [
      {
        id: "alias-scene",
        durationSec: 5.0,
        narration: "Aliases",
        background: "sari-sari-store",
        sfx: [
          { file: "rain", delaySec: 0 },
          { file: "thunder", delaySec: 0.2 },
          { file: "clock tick", delaySec: 0.4 },
          { file: "heart", delaySec: 0.6 },
          { file: "swoosh", delaySec: 0.8 },
          { file: "boom", delaySec: 1.0 },
          { file: "knock", delaySec: 1.2 },
          { file: "gasp", delaySec: 1.4 },
          { file: "quack", delaySec: 1.6 },
          { file: "audio/custom/my-sfx.mp3", delaySec: 1.8 },
        ],
      },
    ],
  });
  const aliasRes = renderEpisode(aliasEp);
  const srcs = aliasRes.audios.map((a) => a.src);
  for (const expected of [
    "/audio/bgm/doc-pulse.mp3",
    "/audio/sfx/rain-loop.mp3",
    "/audio/sfx/thunder-boom.mp3",
    "/audio/sfx/clock-tick.mp3",
    "/audio/sfx/heartbeat.mp3",
    "/audio/sfx/whoosh.mp3",
    "/audio/sfx/boom-impact.mp3",
    "/audio/sfx/door-knock.mp3",
    "/audio/sfx/gasp-sting.mp3",
    "/audio/sfx/duck-quack.mp3",
    "/audio/custom/my-sfx.mp3",
  ]) {
    assert.ok(srcs.includes(expected), `Expected resolved audio src ${expected}, got ${srcs.join(", ")}`);
  }

  // 4. Auto clock-tick on clock-3am, auto thunder-boom on lightning, auto whoosh on shotCuts
  const autoEp = makeBaseEpisode({
    scenes: [
      {
        id: "auto-clock-lightning-cuts",
        durationSec: 6.0,
        narration: "Auto cues",
        background: "clock-3am",
        lightning: true,
        shotCuts: [
          { startRatio: 0.0, shot: "wide" },
          { startRatio: 0.5, shot: "insert" }, // startSec = 3.0 -> auto whoosh @ 2.9s
        ],
        sfx: [{ file: "pop", delaySec: 5.0 }], // far from 3.0s so whoosh still auto-schedules
      },
    ],
  });
  const autoRes = renderEpisode(autoEp);
  const clockAmbient = autoRes.audios.find((a) => a.src === "/audio/sfx/clock-tick.mp3");
  assert.ok(clockAmbient && clockAmbient.loop, "clock-3am should auto-default ambient to looping clock-tick");

  const autoThunder = autoRes.audios.find((a) => a.src === "/audio/sfx/thunder-boom.mp3");
  assert.ok(autoThunder, "lightning=true should auto-trigger thunder-boom");
  assert.equal(autoThunder.seqFrom, Math.round(0.45 * 30));

  const autoWhoosh = autoRes.audios.find((a) => a.src === "/audio/sfx/whoosh.mp3");
  assert.ok(autoWhoosh, "shotCuts startRatio > 0 without nearby cue should auto-schedule whoosh");
  assert.equal(autoWhoosh.seqFrom, Math.round((3.0 - 0.1) * 30));

  // 4b. Explicit thunder suppresses duplicate auto thunder; nearby cue (<=0.65s) suppresses auto whoosh; ambientSfx="none" disables auto ambient+whoosh
  const suppressEp = makeBaseEpisode({
    scenes: [
      {
        id: "suppress-scene",
        durationSec: 6.0,
        narration: "Suppress dupes",
        background: "clock-3am",
        lightning: true,
        shotCuts: [
          { startRatio: 0.0, shot: "wide" },
          { startRatio: 0.5, shot: "insert" }, // startSec = 3.0
        ],
        sfx: [
          { file: "thunder", delaySec: 0.1 },
          { file: "boom-impact", delaySec: 3.3 }, // within +-0.65s of 3.0s
        ],
      },
      {
        id: "ambient-none-scene",
        durationSec: 4.0,
        narration: "Ambient none",
        background: "clock-3am",
        ambientSfx: "none",
        shotCuts: [
          { startRatio: 0.0, shot: "wide" },
          { startRatio: 0.5, shot: "insert" },
        ],
      },
    ],
  });
  const suppressRes = renderEpisode(suppressEp);
  const s1Audios = suppressRes.audios.filter((a) => a.seqName === "suppress-scene");
  assert.equal(
    s1Audios.filter((a) => a.src === "/audio/sfx/thunder-boom.mp3").length,
    1,
    "Explicit thunder should prevent duplicate auto thunder-boom"
  );
  assert.equal(
    s1Audios.filter((a) => a.src === "/audio/sfx/whoosh.mp3").length,
    0,
    "Explicit cue within 0.65s of cut should suppress auto whoosh"
  );
  const s2Audios = suppressRes.audios.filter((a) => a.seqName === "ambient-none-scene");
  assert.equal(
    s2Audios.filter((a) => a.src === "/audio/sfx/clock-tick.mp3").length,
    0,
    "ambientSfx='none' should disable auto clock-tick"
  );
  assert.equal(
    s2Audios.filter((a) => a.src === "/audio/sfx/whoosh.mp3").length,
    0,
    "ambientSfx='none' should disable auto whoosh"
  );

  // 5. Looping SFX fade-in & fade-out envelope
  const fadeEp = makeBaseEpisode({
    scenes: [
      {
        id: "fade-scene",
        durationSec: 5.0,
        narration: "Loop fade",
        background: "sari-sari-store",
        sfx: [{ file: "heartbeat", delaySec: 1.0, volume: 0.4, loop: true }],
      },
    ],
  });
  const fadeRes = renderEpisode(fadeEp);
  const hb = fadeRes.audios.find((a) => a.src === "/audio/sfx/heartbeat.mp3");
  assert.ok(hb);
  assert.equal(hb.volStart, 0, "Looping SFX should fade in from 0");
  assert.ok(Math.abs(hb.volMid - 0.4) < 1e-6, `Expected mid volume 0.4, got ${hb.volMid}`);
  assert.ok(hb.volNearEnd < 0.15, `Expected fade-out near end, got ${hb.volNearEnd}`);
  assert.equal(hb.volPastEnd, 0, "Looping SFX should fade to 0 at sequence end");
});

test("R2: Shot framing centering, actor.scale Y-framing, smooth cuts, and outer camera overscan", () => {
  // 1. All 7 shot types render cleanly in 9:16 and 16:9 with origin clamped in [0, 100]
  const shotTypes = [
    "wide",
    "medium",
    "closeup",
    "extreme-closeup",
    "low-angle",
    "over-shoulder",
    "insert",
  ];
  for (const [w, h] of [
    [1080, 1920],
    [1920, 1080],
  ]) {
    for (const shot of shotTypes) {
      const ep = makeBaseEpisode({
        scenes: [
          {
            id: `shot-${shot}`,
            durationSec: 3.0,
            narration: shot,
            background: "sari-sari-store",
            shot,
            shotTarget: "right",
            actors: [{ characterId: "hero", position: "right", scale: 1.15 }],
          },
        ],
      });
      const { html } = renderEpisode(ep, { frame: 15, width: w, height: h });
      const rig = findShotRigStyle(html);
      assert.ok(rig.originX >= 0 && rig.originX <= 100, `${shot} originX out of bounds: ${rig.originX}`);
      assert.ok(rig.originY >= 0 && rig.originY <= 100, `${shot} originY out of bounds: ${rig.originY}`);
      assert.ok(rig.scale >= 1.0, `${shot} scale < 1: ${rig.scale}`);
    }
  }

  // 2. Centering math check on closeup for right actor (72% in 9:16): originX > 88 (centered, not edge-biased)
  const rightEp = makeBaseEpisode({
    scenes: [
      {
        id: "right-cu",
        durationSec: 2.0,
        narration: "Right actor",
        background: "sari-sari-store",
        shot: "closeup",
        camera: "static",
        actors: [{ characterId: "hero", position: "right" }],
      },
    ],
  });
  const rightRig = findShotRigStyle(renderEpisode(rightEp, { frame: 0, width: 1080, height: 1920 }).html);
  // With actorX=72, S=1.46, targetScreenX=50 -> (72*1.46 - 50)/0.46 = 119.8 -> clamped to 100 (not 88!)
  assert.ok(rightRig.originX >= 99, `Expected centered right actor originX near 100, got ${rightRig.originX}`);

  // 3. actor.scale shifts originY to track taller actor's face center
  const scale1Ep = makeBaseEpisode({
    scenes: [
      {
        id: "s-1",
        durationSec: 2.0,
        narration: "Scale 1",
        background: "bedroom-candle",
        shot: "extreme-closeup",
        camera: "static",
        actors: [{ characterId: "hero", position: "center", scale: 1.0 }],
      },
    ],
  });
  const scale115Ep = makeBaseEpisode({
    scenes: [
      {
        id: "s-115",
        durationSec: 2.0,
        narration: "Scale 1.15",
        background: "bedroom-candle",
        shot: "extreme-closeup",
        camera: "static",
        actors: [{ characterId: "hero", position: "center", scale: 1.15 }],
      },
    ],
  });
  const rig1 = findShotRigStyle(renderEpisode(scale1Ep, { frame: 0, width: 1080, height: 1920 }).html);
  const rig115 = findShotRigStyle(renderEpisode(scale115Ep, { frame: 0, width: 1080, height: 1920 }).html);
  assert.ok(
    rig115.originY < rig1.originY,
    `Larger actor.scale (1.15) should raise face focus (lower originY): ${rig115.originY} vs ${rig1.originY}`
  );

  // 4. Smooth cut interpolation & vignette fade (overShoulderOpacity -> extremeCloseupOpacity)
  const smoothEp = makeBaseEpisode({
    scenes: [
      {
        id: "smooth-cuts",
        durationSec: 4.0, // 120 frames
        narration: "Smooth cut",
        background: "bedroom-candle",
        shotCuts: [
          { startRatio: 0.0, shot: "over-shoulder", focusActor: "hero", drift: "static" },
          { startRatio: 0.5, shot: "extreme-closeup", focusActor: "hero", drift: "static", transitionFrames: 10 },
        ],
        actors: [{ characterId: "hero", position: "center" }],
      },
    ],
  });
  const preCut = renderEpisode(smoothEp, { frame: 59 });
  const midCut = renderEpisode(smoothEp, { frame: 65 }); // 5 frames into 10-frame transition
  const postCut = renderEpisode(smoothEp, { frame: 72 });
  const preRig = findShotRigStyle(preCut.html);
  const midRig = findShotRigStyle(midCut.html);
  const postRig = findShotRigStyle(postCut.html);
  assert.ok(
    midRig.scale > preRig.scale && midRig.scale < postRig.scale,
    `Expected smooth mid-transition scale strictly between ${preRig.scale} and ${postRig.scale}, got ${midRig.scale}`
  );
  // Both over-shoulder gradient and extreme-closeup radial vignette should be softly blended at midCut
  assert.ok(midCut.html.includes("linear-gradient("), "Expected fading over-shoulder overlay mid-transition");
  assert.ok(midCut.html.includes("radial-gradient(circle at center"), "Expected fading extreme-closeup vignette mid-transition");

  // 4b. transition="cut" snaps immediately at cutStartFrame
  const hardCutEp = makeBaseEpisode({
    scenes: [
      {
        id: "hard-cut",
        durationSec: 4.0,
        narration: "Hard cut",
        background: "bedroom-candle",
        shotCuts: [
          { startRatio: 0.0, shot: "wide", drift: "static" },
          { startRatio: 0.5, shot: "extreme-closeup", focusActor: "hero", drift: "static", transition: "cut" },
        ],
        actors: [{ characterId: "hero", position: "center" }],
      },
    ],
  });
  const hardCutAt60 = findShotRigStyle(renderEpisode(hardCutEp, { frame: 60 }).html);
  assert.ok(Math.abs(hardCutAt60.scale - 1.78) < 1e-4, `transition='cut' should snap immediately at frame 60, got ${hardCutAt60.scale}`);

  // 5. Outer camera overscan wrapper (shake & pan-left) without edge gaps
  const shakeEp = makeBaseEpisode({
    scenes: [{ id: "shake", durationSec: 2.0, narration: "Shake", background: "sari-sari-store", camera: "shake" }],
  });
  const shakeF2 = findOuterCameraStyle(renderEpisode(shakeEp, { frame: 2 }).html);
  assert.ok(shakeF2 && shakeF2.scale >= 1.04, "Shake camera must overscan scale >= 1.04");
  assert.ok(Math.abs(shakeF2.tx) > 0 || Math.abs(shakeF2.ty) > 0, "Shake should offset on frame 2");
  const shakeF12 = findOuterCameraStyle(renderEpisode(shakeEp, { frame: 12 }).html);
  assert.equal(Math.round(shakeF12.tx * 1000), 0, "Shake tx must decay to 0 by frame 12");

  const panEp = makeBaseEpisode({
    scenes: [{ id: "pan", durationSec: 2.0, narration: "Pan", background: "sari-sari-store", camera: "pan-left" }],
  });
  const panF0 = findOuterCameraStyle(renderEpisode(panEp, { frame: 0 }).html);
  const panF59 = findOuterCameraStyle(renderEpisode(panEp, { frame: 59 }).html);
  assert.ok(panF0.scale >= 1.08, "Pan camera must overscan scale >= 1.08");
  assert.ok(panF0.tx > panF59.tx, "Pan-left should sweep tx right-to-left");
});

test("R2: SceneBackground 16:9 responsive SVG layouts for clock-3am and bedroom-candle", () => {
  for (const bg of ["clock-3am", "bedroom-candle"]) {
    const html16x9 = renderSceneBackground(
      { background: bg, genre: "horror", camera: "static", durationInFrames: 120 },
      { width: 1920, height: 1080, frame: 10 }
    );
    assert.ok(
      html16x9.includes('viewBox="0 0 1920 1080"'),
      `${bg} in 16:9 must use 1920x1080 landscape viewBox`
    );

    const html9x16 = renderSceneBackground(
      { background: bg, genre: "horror", camera: "static", durationInFrames: 120 },
      { width: 1080, height: 1920, frame: 10 }
    );
    assert.ok(
      html9x16.includes('viewBox="0 0 1080 1920"'),
      `${bg} in 9:16 must use 1080x1920 portrait viewBox`
    );
  }
});

test("R2/R3: All 5 registered episodes render cleanly in 9:16 and 16:9 without errors", () => {
  assert.equal(EPISODE_REGISTRY.length, 5, "Expected 5 registered episodes in studio/registry.ts");
  for (const ep of EPISODE_REGISTRY) {
    for (const [w, h] of [
      [1080, 1920],
      [1920, 1080],
    ]) {
      const totalFrames = computeTotalFrames(ep);
      for (const frame of [0, Math.floor(totalFrames / 2), Math.max(0, totalFrames - 2)]) {
        const { html } = renderEpisode(ep, { frame, width: w, height: h, fps: ep.fps ?? 30 });
        assert.ok(html.length > 200, `Empty render output for ${ep.id} (${w}x${h}) at frame ${frame}`);
      }
    }
  }
});
