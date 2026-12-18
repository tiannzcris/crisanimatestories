import assert from "node:assert/strict";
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
  id: "reg-comp",
});
const SequenceContext = React.createContext({ from: 0, durationInFrames: 300 });

globalThis.__REMOTION_SHOT_CUT_REG_HARNESS__ = {
  interpolate: realRemotion.interpolate,
  Easing: realRemotion.Easing,
  spring: realRemotion.spring,
  staticFile: realRemotion.staticFile,
  useCurrentFrame: () => React.useContext(FrameContext),
  useVideoConfig: () => React.useContext(VideoConfigContext),
  AbsoluteFill: ({ children, style, ...rest }) =>
    React.createElement(
      "div",
      { style: { position: "absolute", inset: 0, ...style }, ...rest },
      children
    ),
  Img: ({ src, style, ...rest }) =>
    React.createElement("img", { src, style, ...rest }),
  Sequence: ({ from = 0, durationInFrames = 300, name, children }) => {
    const parentFrame = React.useContext(FrameContext);
    return React.createElement(
      SequenceContext.Provider,
      { value: { from, durationInFrames, name } },
      React.createElement(
        FrameContext.Provider,
        { value: parentFrame - from },
        children
      )
    );
  },
  Audio: () => null,
};

async function loadEpisodePlayer() {
  const result = await esbuild.build({
    stdin: {
      contents: `export { EpisodePlayer } from "./studio/shared/EpisodePlayer";`,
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
            contents: `module.exports = globalThis.__REMOTION_SHOT_CUT_REG_HARNESS__;`,
            loader: "js",
          }));
        },
      },
    ],
  });
  const mod = { exports: {} };
  new Function("exports", "require", "module", result.outputFiles[0].text)(
    mod.exports,
    require,
    mod
  );
  return mod.exports.EpisodePlayer;
}

const EpisodePlayer = await loadEpisodePlayer();

function renderShotScaleAtFrame(ep, frame) {
  const fps = ep.fps ?? 30;
  const durationInFrames = Math.max(
    fps,
    Math.round(ep.scenes.reduce((a, s) => a + s.durationSec, 0) * fps)
  );
  const html = renderToStaticMarkup(
    React.createElement(
      VideoConfigContext.Provider,
      { value: { width: 1080, height: 1920, fps, durationInFrames, id: ep.id } },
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
  const m = html.match(
    /style="([^"]*transform-origin:\s*[0-9.]+%\s+[0-9.]+%[^"]*)"/
  );
  assert.ok(m, "Expected shot rig style");
  const scaleMatch = m[1].match(/transform:scale\(([0-9.]+)\)/);
  assert.ok(scaleMatch, "Expected scale(...) on shot rig");
  return parseFloat(scaleMatch[1]);
}

test("Regression: smooth shotCut transition must not flash full target scale for 1 frame on IEEE-754 boundary ratios", () => {
  for (const startRatio of [0.14, 0.28, 0.56]) {
    const ep = {
      id: "ieee754-boundary-regression",
      title: "IEEE-754 Boundary Regression",
      language: "pinoy",
      genre: "horror",
      fps: 30,
      characters: {
        a: {
          name: "A",
          skinColor: "#E5B488",
          hairStyle: "neat",
          hairColor: "#111",
          shirtColor: "#333",
        },
      },
      scenes: [
        {
          id: "s1",
          durationSec: 10.0, // 300 frames -> 0.14 * 300 = 42.00000000000001
          narration: "Boundary test",
          background: "sari-sari-store",
          shotCuts: [
            { startRatio: 0.0, shot: "wide", drift: "static" },
            {
              startRatio,
              shot: "extreme-closeup",
              focusActor: "a",
              drift: "static",
              transition: "smooth",
              transitionFrames: 10,
            },
          ],
          actors: [{ characterId: "a", position: "center" }],
        },
      ],
    };

    const totalFrames = 300;
    const approx = Math.floor(startRatio * totalFrames);
    const scales = [];
    for (let f = approx - 2; f <= approx + 11; f++) {
      scales.push({ f, scale: renderShotScaleAtFrame(ep, f) });
    }

    for (let i = 1; i < scales.length; i++) {
      assert.ok(
        scales[i].scale + 1e-6 >= scales[i - 1].scale,
        `startRatio=${startRatio}: non-monotonic scale jump/reversal at frame ${scales[i].f} (${scales
          .map((x) => `${x.f}:${x.scale.toFixed(3)}`)
          .join(", ")})`
      );
    }
  }
});
