# 苏轼的年终述职

1080 × 1920，30 fps，41 秒，H.264 / yuv420p，无音轨。最后 2.5 秒为静态收藏卡。

沿用地龙视频的 Node.js、@napi-rs/canvas 和 FFmpeg 管线。每帧直接把 RGBA 数据写入 libx264。纸纹、山水、印章、地图和插画均由代码绘制，地图仅示意三地相对位置。

## 渲染

需要 Node.js（实测 v24）、npm、curl 与支持 libx264 的 FFmpeg。从仓库根目录执行以下命令，首次安装需要联网。

```sh
cd videos/sushi-annual-review
npm ci
curl -fLsS https://raw.githubusercontent.com/notofonts/noto-cjk/main/Serif/OTF/SimplifiedChinese/NotoSerifCJKsc-Bold.otf -o song.otf
curl -fLsS https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf -o brush.ttf
node render.mjs
```

编码成功后才会替换当前目录下的 `sushi-annual-review.mp4`。字体分别用于宋体字幕、年份和毛笔字、印文。两个字体文件均由上游按 SIL OFL 授权，下载后可离线渲染。

## 单帧预览

在同一目录传入以秒为单位的时间点，生成 `frame-秒数.png`。以下依次预览钩子、三章、翻面中途、翻面结束和收藏卡。

```sh
node render.mjs 0 23 29.7 30.6 39
```

`captions` 定义字幕起点，下一句开始时切换。最后一句在 `cardStart` 结束。`places` 控制填表、落章与光点，`stamp` 按行错开翻面。
