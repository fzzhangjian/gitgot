# 阁序 · 滕王阁旅游 App UI 设计

同一套 Remotion + React / TypeScript 工程输出两支 30 秒、30 fps、900 帧的短片。竖屏采用上下布局，方屏为前三段重排文案和设备，为浮卡与三机定格单独计算位置。

| Composition | 视频 | 第 877 帧封面 | 质检 |
| --- | --- | --- | --- |
| gexu-9x16 | [1080×1920](out/gexu-1080x1920.mp4) | [JPG](out/cover-9x16.jpg) | [报告](out/qc/9x16/report.json) · [总览](out/qc/9x16/overview.jpg) · [浮卡](out/qc/9x16/cards.jpg) · [f510](out/qc/9x16/frame510.png) |
| gexu-1x1 | [1080×1080](out/gexu-1080x1080.mp4) | [JPG](out/cover-1x1.jpg) | [报告](out/qc/1x1/report.json) · [总览](out/qc/1x1/overview.jpg) · [浮卡](out/qc/1x1/cards.jpg) · [f510](out/qc/1x1/frame510.png) |

## 复现

在本目录运行。使用 Node.js 24、npm、Python 3、FFmpeg 和 ffprobe。首次执行需要联网下载 npm 依赖和 Remotion 的 Chrome Headless Shell。

```sh
npm ci
./render.sh
```

脚本依次校验投料、检查类型、生成两套成片及封面，再逐套调用原包的质检工具。仅查看十张关键帧可运行 `npm run frames`，结果在 `out/frames/`。

## 实现

- `.remotion/index.tsx` 注册两个 Composition。独立入口让仓库根应用的 TypeScript 扫描与视频工程分开。运行时由 `prepare.mjs` 从 `timeline.csv` 生成镜头起帧表，复制原图和本地英文字体。
- `product.json` 定义规格、触点、浮卡目标、矩阵和交付口径。`assets.json` 对应 37 张屏图和 4 张带透明圆角的子卡。中文用本地 Noto Sans / Serif CJK SC Bold 字形子集，增加文案时需检查字形覆盖。
- f438、444、450 分行抬起。每张卡的进度大于零时，屏内先用夜墨色外扩 2 个设计单位覆盖原位，再压暗至峰值 0.68。双列区同时覆盖中缝和下方标签，方屏向下遮住缝中可见的导航内容。四张原图独立投影，f515–537 归位。
- `render.mjs` 以 PNG 中间帧编码 H.264、BT.709、yuv420p。FFmpeg 从第 0 个采样对齐原始 48 kHz 双声道配乐，增益 0.89，f850–897 二次曲线淡出，封装为 AAC 和 MP4 faststart。
