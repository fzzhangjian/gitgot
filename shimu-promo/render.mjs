import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  renderStill,
  renderFrames,
  selectComposition,
} from "@remotion/renderer";
import {
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const spec = JSON.parse(readFileSync("product.json")).video_spec;
const review = process.argv.includes("--review");
mkdirSync("out", { recursive: true });
cpSync("assets", "public/assets", { recursive: true });
const font = "public/Black.otf";
if (!existsSync(font)) {
  const response = await fetch(
    "https://raw.githubusercontent.com/notofonts/noto-cjk/Sans2.004/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Black.otf",
  );
  if (!response.ok) throw Error(response.statusText);
  writeFileSync(font, Buffer.from(await response.arrayBuffer()));
}
if (
  createHash("sha256").update(readFileSync(font)).digest("hex") !==
  "2267c4a0312d267dff8c0d1609948f7d949a3da8be3e126f5e2690cb9cc883b4"
)
  throw Error("Unexpected CJK font");
const serveUrl = await bundle({ entryPoint: "./film.jsx" });
const puppeteerInstance = await openBrowser("chrome");
try {
  for (const [preset, frames] of Object.entries({
    "9x16": [0, 177, 310, 456, 510, 877],
    "1x1": [0, 177, 510, 877],
  })) {
    const id = "Shimu-" + preset;
    const composition = await selectComposition({
      serveUrl,
      id,
      puppeteerInstance,
    });
    if (!review) {
      const dir = resolve("review", preset, "sequence");
      mkdirSync(dir, { recursive: true });
      await renderFrames({
        serveUrl,
        composition,
        puppeteerInstance,
        inputProps: {},
        outputDir: dir,
        imageFormat: "png",
        concurrency: 2,
        onStart: () => console.log(preset),
        onFrameUpdate: (count) => {
          if (count % 100 === 0) console.log(count);
        },
      });
      encode(preset, dir);
      continue;
    }
    mkdirSync("review/stills/" + preset, { recursive: true });
    for (const frame of frames) {
      const output = "review/stills/" + preset + "/f" + frame + ".png";
      await renderStill({
        serveUrl,
        composition,
        frame,
        output,
        puppeteerInstance,
        imageFormat: "png",
      });
      console.log(output);
    }
  }
} finally {
  await puppeteerInstance.close({ silent: true });
}

function encode(preset, dir) {
  const { video_file, cover_file } = spec.outputs.find(
    (item) => item.preset === preset,
  );
  const ffmpeg = (...args) =>
    execFileSync("ffmpeg", ["-y", "-v", "error", ...args], {
      stdio: "inherit",
    });
  ffmpeg(
    "-i",
    dir + "/element-" + spec.cover_frame + ".png",
    "-q:v",
    "1",
    "-pix_fmt",
    "yuvj444p",
    cover_file,
  );
  const gain = "0.89*(1-clip((t*30-850)/47,0,1)^2)";
  ffmpeg(
    "-framerate",
    String(spec.fps),
    "-i",
    dir + "/element-%03d.png",
    "-i",
    "public/music.wav",
    "-vf",
    "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-c:v",
    "libx264",
    "-profile:v",
    "high",
    "-crf",
    "15",
    "-preset",
    "fast",
    "-color_range",
    "tv",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-af",
    "aeval='val(0)*" + gain + "|val(1)*" + gain + "':c=stereo",
    "-c:a",
    "aac",
    "-profile:a",
    "aac_low",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-b:a",
    "256k",
    "-movflags",
    "+faststart",
    video_file,
  );
  execFileSync(
    "python3",
    [
      "tools/qc.py",
      video_file,
      "--preset",
      preset,
      "--cover",
      cover_file,
      "--out-dir",
      "out/qc/" + preset,
    ],
    { stdio: "inherit" },
  );
}
