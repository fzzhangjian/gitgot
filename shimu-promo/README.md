# 拾木 Shimu 宣传片

30 秒双规格逐帧工程。两个 Remotion composition 共用时间线、素材和动效，以各自的构图渲染。屏内内容取自随包 PNG，破屏卡取自随包六张独立素材。第 7 段及两张封面使用「交互原型 · 线框 + 高保真」。

## 复现

需要 Node.js 24、npm、Python 3，以及带 libx264 和 AAC 编码器的 FFmpeg / ffprobe。交付在 Ubuntu 上验证。首次运行会下载 Remotion 的 Chrome Headless Shell 和 Noto Sans CJK SC Black 2.004。字体使用固定版本并验证 SHA-256。请为两套无损中间帧预留约 3 GB 磁盘空间。

在仓库根目录运行：

```sh
cd shimu-promo && npm ci && npm run render
```

该命令校验输入，按 30 fps 逐帧渲染两套 900 帧图像序列，从第 877 帧导出 JPG，使用随包原始音轨编码 MP4，并分规格调用随包验收脚本（已补充末帧、音轨时长、封面格式及缺失视频检查）。可用 `npm run review` 单独生成审核用的 10 张无损关键帧。中间帧写入本地 `review/`。

| 规格 | MP4 | JPG | 验收记录 |
| --- | --- | --- | --- |
| 9:16 · 1080×1920 | [成片](out/shimu-1080x1920.mp4) | [封面](out/cover-9x16.jpg) | [9x16](out/qc/9x16/) |
| 1:1 · 1080×1080 | [成片](out/shimu-1080x1080.mp4) | [封面](out/cover-1x1.jpg) | [1x1](out/qc/1x1/) |

## 单独运行验收

```sh
python3 tools/qc.py out/shimu-1080x1920.mp4 --preset 9x16 --cover out/cover-9x16.jpg --out-dir out/qc/9x16
python3 tools/qc.py out/shimu-1080x1080.mp4 --preset 1x1 --cover out/cover-1x1.jpg --out-dir out/qc/1x1
```

每份验收目录包含 `report.json`、`overview.jpg`、`cards.jpg`、`frame510.png`。
