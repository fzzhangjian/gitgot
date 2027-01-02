import "./prepare.mjs";
import { mkdirSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { getCompositions, renderStill, openBrowser } from "@remotion/renderer";

const serveUrl = await bundle({ entryPoint: ".remotion/index.tsx" });
const puppeteerInstance = await openBrowser("chrome");
try {
  const compositions = await getCompositions(serveUrl, { puppeteerInstance });
  mkdirSync("out/frames", { recursive: true });
  for (const composition of compositions) {
    const { id, width, height, fps, durationInFrames } = composition;
    console.log({ id, width, height, fps, durationInFrames });
    const frames =
      height === 1920 ? [0, 177, 310, 456, 510, 877] : [0, 177, 510, 877];
    for (const frame of frames) {
      const output = `out/frames/${id}-f${frame}.png`;
      await renderStill({
        serveUrl,
        composition,
        puppeteerInstance,
        frame,
        output,
        imageFormat: "png",
      });
      console.log(output);
    }
  }
} finally {
  await puppeteerInstance.close({ silent: true });
}
