import "./prepare.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, unlinkSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import {
  getCompositions,
  openBrowser,
  renderMedia,
  renderStill,
} from "@remotion/renderer";

const { video_spec: spec } = JSON.parse(readFileSync("product.json", "utf8"));
mkdirSync("out", { recursive: true });
const serveUrl = await bundle({ entryPoint: ".remotion/index.tsx" });
const puppeteerInstance = await openBrowser("chrome");
const options = { serveUrl, puppeteerInstance };
try {
  const compositions = await getCompositions(serveUrl, options);
  for (const output of spec.outputs) {
    const composition = compositions.find(
      (c) => c.id === "gexu-" + output.preset,
    );
    const silent = "out/." + output.preset + "-silent.mp4";
    const muxed = "out/." + output.preset + "-muxed.mp4";
    let last = -1;
    await renderMedia({
      ...options,
      composition,
      codec: "h264",
      colorSpace: "bt709",
      pixelFormat: "yuv420p",
      imageFormat: "png",
      crf: 16,
      concurrency: 2,
      outputLocation: silent,
      muted: true,
      onProgress: ({ progress }) => {
        const step = Math.floor(progress * 20);
        if (step > last) {
          console.log(composition.id, step * 5 + "%");
          last = step;
        }
      },
    });
    // Use the original stereo PCM from sample 0 and fade by sample time.
    execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-i",
        silent,
        "-i",
        "public/music.wav",
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-b:a",
        "256k",
        "-af",
        "aeval='val(ch)*0.89*(1-pow(clip((t*30-850)/47,0,1),2))':c=same",
        "-movflags",
        "+faststart",
        muxed,
      ],
      { stdio: "inherit" },
    );
    renameSync(muxed, output.video_file);
    unlinkSync(silent);
    await renderStill({
      ...options,
      composition,
      frame: spec.cover_frame,
      imageFormat: "jpeg",
      jpegQuality: 98,
      output: output.cover_file,
    });
    console.log("Ready", output.video_file, output.cover_file);
  }
} finally {
  await puppeteerInstance.close({ silent: true });
}
