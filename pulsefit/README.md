# 轻燃 PulseFit · 按你的节奏，练起来

[下载 50 秒竖屏成片](pulsefit_50s.mp4) · [查看四张确认帧](keyframes/) · [查看原始素材](assets/)

## 重新渲染

使用 Python 3.10.12、系统 Cairo、FFmpeg 4.4.2（含 libx264 和 ffprobe）。Ubuntu 可通过系统包 python3-venv、libcairo2 和 ffmpeg 安装运行环境。字体随项目提供，见 [Noto CJK](https://github.com/notofonts/noto-cjk) 和 [SIL OFL 许可](assets/OFL.txt)。

在仓库根目录执行一次安装。

```sh
cd pulsefit
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

在 pulsefit 目录执行以下一行，依次重建关键帧及图层、覆盖成片并核验。

```sh
.venv/bin/python stills.py && .venv/bin/python render.py && .venv/bin/python verify.py
```

直接使用已提交的图层时可单独运行 `.venv/bin/python render.py`。Pillow 按帧号计算时间，将 RGB 帧直接送入 FFmpeg。CairoSVG 栅格化 Logo 和背景装饰。不同版本的编码器可能产生不同的压缩字节。

## 剪辑与素材

| 秒 | 界面 | 画面操作 |
| --- | --- | --- |
| 0–4 | 07 | 暗色深蹲特写上推，计时跳动 |
| 4–16 | 03、05 | 点击减脂塑形、每周 3–4 次，11 秒切至周课表 |
| 16–29 | 04、07 | 按下开始训练，20 秒进入计时和进度条，25 秒模拟组间休息 |
| 29–41 | 09 Light、09 Dark | 柱图依次生长，33 秒揭示体重曲线，37 秒切换深色并高亮饮食入口 |
| 41–47 | 09 双主题、30 | 同屏划分明暗，44 秒弹出战绩海报 |
| 47–50 | PulseFit_Logo.svg | 静止收藏卡 |

修改确认帧的排版和图层请编辑 stills.py。其余场景标题、字幕和入点在 render.py 的 CUTS 中。手机内坐标以 375×812 截图为基准。深蹲照片来自原始截图，计时、休息、触控和图表动画由程序绘制。数据和海报均标注「界面示例演示」。

## 交付自检

- [x] ffprobe 检出单个 H.264 视频流，1080×1920、30 fps、1500 帧、50.000 秒、yuv420p、无音轨。
- [x] faststart 通过。解析 MP4 顶层结构，moov 位于第 32 字节偏移，早于 mdat 的 18787。
- [x] 47–50 秒定格 3 秒。第 1410–1499 帧（从 0 开始）渲染画面与 KF4 逐像素一致。解码得到 90 帧，相对首帧的最大平均亮度差为 0.00394（满量程 255）。
- [x] 10 条收益字幕均为单行，含标点 9–13 字，54 px，中心约 y=1700。手机框下缘 y=1586，字幕位于框外。
- [x] 使用 Noto Sans CJK SC Bold。对成片在 0、5.3、12.3、19.6、22、27、31、35.8、39.7、42、45、48 秒抽帧，放大逐字检查标题和字幕，未发现错字、缺笔或裁切。
- [x] layers 中 18 张独立 PNG 均为 RGBA，alpha 最小 0、最大 255。4 张确认帧和 18 张图层重新生成后 SHA-256 与原件一致。

### 核验输出

运行 `.venv/bin/python verify.py` 可重查流参数、容器顺序、图层、字幕长度和片尾。下面保留本次 ffprobe JSON 及脚本输出。

```text
{
  "programs": [],
  "streams": [
    {
      "codec_name": "h264",
      "codec_type": "video",
      "width": 1080,
      "height": 1920,
      "pix_fmt": "yuv420p",
      "r_frame_rate": "30/1",
      "avg_frame_rate": "30/1",
      "duration": "50.000000",
      "nb_frames": "1500"
    }
  ]
}
{'ftyp': 0, 'moov': 32, 'free': 18779, 'mdat': 18787}
RGBA 18
4 智能定制计划 13 按目标和时间，排好每周训练
11 一周课表 11 每天练什么，一眼就知道
16 一键开练 9 点一下，在家跟着练
20 沉浸式跟练 12 跟着示范练，组间自动计时
25 组间休息 13 休息倒计时，轻松接上下一组
29 训练数据 10 每周练几次，随时查看
33 体重趋势 9 用曲线看清体重变化
37 饮食与运动 10 训练和饮食，一起记录
41 双主题切换 10 明亮或深色，随心切换
44 战绩分享 13 把今天的努力，存成一张海报
Final frames 90 peak mean luma difference 0.003939525462962963
```
