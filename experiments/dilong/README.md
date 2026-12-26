# 没电没锅炉，古人地板为什么是热的

40 秒无声竖屏动画，1080 × 1920，30 fps。Canvas 逐帧绘制建筑、砖石、火焰、烟道和粒子。烟道的折返路线展开在同一剖面内，用于说明热量传递。

## 渲染

在仓库根目录开始。需要 Node.js（实测 v24）、npm、curl 和带 libx264 的 FFmpeg。首次安装时下载依赖和 Noto Sans CJK SC Black 中文字体，之后可离线渲染。

```sh
cd experiments/dilong
npm ci
curl -fLsS https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Black.otf -o font.otf
node render.mjs
```

输出为当前目录的 `dilong.mp4`，再次渲染会覆盖同名文件。渲染过程使用 CPU，将 RGBA 帧直接送入 FFmpeg，输出 H.264 / yuv420p。

## 预览与调整

在同一目录传入秒数，可单独导出首帧、烟道流动、地暖管和结尾收藏卡。

```sh
node render.mjs 0 14 29 38
```

对应输出 `frame-0.png`、`frame-14.png`、`frame-29.png`、`frame-38.png`。

- 0–3 秒显示完整钩子，前两句字幕各占 1.5 秒。
- 3–38 秒每句 2.5 秒。修改 `captions` 可调整字幕，`focus` 控制镜头，`scene` 控制点火、热烟推进和砖石升温，`route` 定义烟道中心线。
- 38–40 秒固定在完整标注画面。
