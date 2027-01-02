import React, { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Audio,
  Composition,
  Img,
  registerRoot,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  delayRender,
  continueRender,
  cancelRender,
  random,
} from "remotion";
import data from "../product.json";
import assets from "../assets.json";
import at from "./timeline.json";

const {
  product,
  video_spec,
  theme,
  interactions,
  breakout_cards: pop,
  finale,
} = data;
const gold = theme.accent_primary,
  light = theme.accent_action,
  white = theme.accent_secondary;
const ink = theme.dark_bg;
const photos = new Map(assets.screens.map((s) => [s.id, s.file]));
const abs: CSSProperties = { position: "absolute" };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const progress = (f: number, a: number, b: number) =>
  Math.max(0, Math.min(1, (f - a) / (b - a)));
function smooth(f: number, a: number, b: number) {
  const u = progress(f, a, b);
  return u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3;
}
const out = (f: number, a: number, b: number) =>
  1 - (1 - progress(f, a, b)) ** 4;
function spring(f: number, a: number, b: number) {
  const t = progress(f, a, b) - 1;
  return 1 + 2.35 * t ** 3 + 1.35 * t ** 2;
}

function useFonts() {
  React.useEffect(() => {
    const handle = delayRender("Load local lettering");
    Promise.all(
      [
        ["SansSC", "sans.otf"],
        ["SerifSC", "serif.otf"],
        ["Barlow", "700-normal.woff2"],
        ["Numeral", "800-italic.woff2"],
        ["Brand", "800-normal.woff2"],
      ].map(async ([family, file]) => {
        const face = new FontFace(
          family,
          `url("${staticFile("fonts/" + file)}")`,
        );
        document.fonts.add(await face.load());
      }),
    )
      .then(() => continueRender(handle))
      .catch(cancelRender);
  }, []);
}

function useShot() {
  return { f: useCurrentFrame(), sq: useVideoConfig().height === 1080 };
}

function Backdrop({ paper = false }) {
  return (
    <AbsoluteFill
      style={{
        background: paper
          ? theme.light_bg
          : "radial-gradient(ellipse at 58% 51%, #2B241A, #0A0908 80%)",
      }}
    >
      <svg
        width="1080"
        height="100%"
        viewBox="0 0 1080 1600"
        preserveAspectRatio="none"
        fill="none"
        stroke="rgba(206,172,116,0.08)"
        strokeWidth="1.7"
      >
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} transform={`translate(0 ${i * 19})`}>
            <path d="M-110 220 Q140 590 490 418 T1190 60" />
            <path d="M-120 1460 C200 930 734 1610 1220 1000" />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
}

function Kicker({
  children,
  size = 32,
}: {
  children: ReactNode;
  size?: number;
}) {
  const rule = { width: 60, height: 2, background: gold };
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        fontFamily: "Barlow",
        fontSize: size,
        letterSpacing: 4,
        color: gold,
      }}
    >
      <div style={rule} />
      {children}
      <div style={rule} />
    </div>
  );
}

function Brand({ end = false }) {
  const { sq } = useShot();
  const side = sq && !end;
  return (
    <div
      style={{
        ...abs,
        top: side ? 305 : sq ? 58 : 104,
        left: side ? 64 : 0,
        width: side ? 430 : 1080,
        textAlign: side ? "left" : "center",
      }}
    >
      <div
        style={{
          fontFamily: "SerifSC",
          fontSize: side ? 158 : sq ? 88 : 144,
          letterSpacing: 14,
          paddingLeft: side ? 0 : 14,
          lineHeight: 1.14,
          color: light,
        }}
      >
        阁序
      </div>
      <div
        style={{
          fontFamily: "Brand",
          fontSize: side ? 23 : sq ? 19 : 27,
          letterSpacing: side ? 3 : 5,
          color: gold,
          marginTop: sq ? 9 : 15,
        }}
      >
        {product.brand_en}
      </div>
      {side && (
        <div
          style={{
            width: 70,
            height: 3,
            background: gold,
            margin: "44px 0 30px",
          }}
        />
      )}
      <div
        style={{
          fontSize: side ? 51 : sq ? 41 : 57,
          marginTop: sq ? 13 : 24,
          lineHeight: 1.42,
        }}
      >
        {side ? (
          <>
            25 页滕王阁
            <br />
            旅游 App UI 设计
          </>
        ) : (
          product.category_tagline
        )}
      </div>
    </div>
  );
}

function Screen({ id, style }: { id: string; style?: CSSProperties }) {
  return (
    <Img
      src={staticFile(photos.get(id)!)}
      style={{ ...abs, inset: 0, width: "100%", height: "100%", ...style }}
    />
  );
}

type DeviceProps = {
  x: number;
  y: number;
  w: number;
  roll?: number;
  yaw?: number;
  pitch?: number;
  children: ReactNode;
};
function Device({
  x,
  y,
  w,
  roll = 0,
  yaw = 0,
  pitch = 0,
  children,
}: DeviceProps) {
  return (
    <div
      style={{
        ...abs,
        left: x - 199.5,
        top: y - 418,
        width: 399,
        height: 836,
        borderRadius: 56,
        transform: `perspective(3000px) rotate(${roll}deg) rotateY(${yaw}deg) rotateX(${pitch}deg) scale(${w / 375})`,
        background:
          "linear-gradient(115deg,#6c5e4b,#f2dfbb 12%,#51483e 28%,#b2a18c 56%,#504334 78%,#d6bd98)",
        boxShadow: "0 32px 54px #0009, inset 0 0 2px #fff8, 2px 2px 0 #44392b",
      }}
    >
      {[129, 186, 250, 211].map((top, i) => (
        <div
          key={top}
          style={{
            ...abs,
            top,
            left: i === 3 ? 398 : -2,
            width: 3,
            height: [29, 49, 49, 76][i],
            borderRadius: 2,
            background: "#a89880",
          }}
        />
      ))}
      <AbsoluteFill
        style={{
          inset: 3,
          width: 393,
          height: 830,
          borderRadius: 53,
          background: "#050505",
          boxShadow: "inset 0 0 2px #fff7",
        }}
      />
      <div
        style={{
          ...abs,
          left: 12,
          top: 12,
          width: 375,
          height: 812,
          borderRadius: 44,
          overflow: "hidden",
          background: ink,
        }}
      >
        {children}
        <div
          style={{
            ...abs,
            top: 8,
            left: 141,
            width: 93,
            height: 26,
            background: "#020202",
            borderRadius: 20,
          }}
        >
          <div
            style={{
              ...abs,
              right: 9,
              top: 8,
              width: 10,
              height: 10,
              borderRadius: 9,
              background: "radial-gradient(#293047,#0a0a10 67%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function Opening() {
  const { sq, f } = useShot();
  const near = 1 - out(f, 0, 34);
  const spread = smooth(f, at["01B"], 71) - smooth(f, 102, 119);
  const x = sq ? 772 : 540,
    y = sq ? 540 : 1138;
  return (
    <>
      <Brand />
      {spread > 0 &&
        ["d15", "d18"].map((id, i) => {
          const sign = i * 2 - 1;
          return (
            <Device
              key={id}
              x={x + sign * (sq ? 125 : 236) * spread}
              y={y + 25}
              w={sq ? 188 : 350}
              roll={sign * spread * (sq ? 6 : 9)}
              yaw={-sign * 14}
            >
              <Screen id={id} />
            </Device>
          );
        })}
      <Device
        x={x}
        y={y + near * (sq ? 5 : 6)}
        w={(sq ? 376 : 555) + (sq ? 18 : 14) * near - spread * (sq ? 136 : 154)}
        roll={-near * (sq ? 7 : 9)}
        yaw={-near * 36}
        pitch={near * 6}
      >
        <Screen id="d01" />
      </Device>
    </>
  );
}

function Touch({ id }: { id: string }) {
  const f = useCurrentFrame();
  const point = interactions.touch_points.find((t) => t.screen === id);
  if (!point || f < point.frame || f >= point.frame + 16) return null;
  const u = (f - point.frame) / 16;
  return (
    <div
      style={{
        ...abs,
        left: point.cx - 32,
        top: point.cy - 32,
        width: 64,
        height: 64,
        borderRadius: "50%",
        border: "3px solid #fff8dd",
        transform: `scale(${0.22 + u})`,
        opacity: 1 - u * u,
        background: "#fff5",
        boxShadow: "0 0 12px #ffdb8e",
      }}
    />
  );
}

function Comparison() {
  const { f, sq } = useShot();
  const wipe = progress(f, at["02B"], 185);
  const label = (text: string, active: boolean) => (
    <span style={{ color: active ? light : theme.muted_text }}>{text}</span>
  );
  return (
    <>
      <div
        style={{
          ...abs,
          top: sq ? 378 : 112,
          left: sq ? 64 : 0,
          width: sq ? 433 : 1080,
          textAlign: "center",
        }}
      >
        <Kicker size={sq ? 26 : 33}>HOME PAGE</Kicker>
        <div style={{ fontSize: sq ? 69 : 86, margin: "18px 0 25px" }}>
          首页双态对照
        </div>
        <div style={{ fontSize: sq ? 37 : 46, lineHeight: 1.65 }}>
          {label("低保真线框", wipe < 1)}
          {sq ? <br /> : "  ·  "}
          {label("高保真夜金版", wipe > 0)}
        </div>
      </div>
      <Device x={sq ? 777 : 540} y={sq ? 540 : 1110} w={sq ? 420 : 622}>
        {f < 134 && <Screen id="d01" />}
        <Screen
          id="w06"
          style={{ clipPath: `inset(0 ${100 * (1 - out(f, 120, 134))}% 0 0)` }}
        />
        <Screen
          id="d06"
          style={{ clipPath: `inset(0 ${100 * (1 - wipe)}% 0 0)` }}
        />
        {wipe > 0 && wipe < 1 && (
          <div
            style={{
              ...abs,
              left: 375 * wipe - 1.5,
              width: 3,
              height: 812,
              background: gold,
              boxShadow: "0 0 10px #CEAC74",
            }}
          />
        )}
        <Touch id="d06" />
      </Device>
    </>
  );
}

function Foil() {
  const f = useCurrentFrame();
  const burst = interactions.dynamic_regions[0];
  const { pieces, palette } = burst;
  if (!pieces || !palette) throw Error("Missing foil settings");
  const u = progress(f, burst.start_frame, burst.end_frame);
  if (u === 0 || u === 1) return null;
  return (
    <>
      {Array.from({ length: pieces }, (_, i) => {
        const a = i * 2.4,
          r = (60 + random(i) * 155) * (1 - (1 - u) ** 2);
        return (
          <div
            key={i}
            style={{
              ...abs,
              left: 188 + r * Math.cos(a),
              top: 166 + r * Math.sin(a) + 110 * u * u,
              width: 3,
              height: 7,
              background: palette[i % 3],
              opacity: 1 - u ** 3,
              transform: `rotate(${a + u * 8}rad)`,
            }}
          />
        );
      })}
    </>
  );
}

function Booking() {
  const { sq, f } = useShot();
  const ids = ["d08", "d09", "d11", "d12"];
  const times = [244, at["03B"], at["03C"], at["03D"]];
  const current = times.filter((t) => f >= t).length - 1;
  return (
    <>
      <div
        style={{
          ...abs,
          top: sq ? 213 : 109,
          width: sq ? 420 : 1080,
          left: sq ? 64 : 0,
          textAlign: "center",
        }}
      >
        <Kicker size={sq ? 26 : 32}>BOOKING</Kicker>
        <div style={{ fontSize: sq ? 78 : 88, margin: "16px 0 39px" }}>
          购票流程
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: sq ? "column" : "row",
            gap: sq ? 32 : 36,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {["预约购票", "选择日期", "确认订单", "预约成功"].map((title, i) => {
            const active = Math.max(0, current) === i;
            return (
              <div
                key={title}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  color: active ? light : theme.muted_text,
                  fontSize: sq ? 48 : 37,
                }}
              >
                <span
                  style={{
                    fontFamily: "Barlow",
                    fontSize: sq ? 38 : 32,
                    color: active ? gold : theme.muted_text,
                  }}
                >
                  0{i + 1}
                </span>
                {title}
              </div>
            );
          })}
        </div>
      </div>
      <Device x={sq ? 777 : 540} y={sq ? 540 : 1110} w={sq ? 420 : 622}>
        {f < 251 && <Screen id="d06" />}
        {ids.map((id, i) => {
          if (f < times[i] - (i === 3 ? 6 : 5) || f >= times[i + 1] + 7)
            return null;
          const offset =
            100 * (1 - smooth(f, times[i] - (i === 3 ? 6 : 5), times[i] + 7));
          return (
            <AbsoluteFill
              key={id}
              style={{
                transform: `translate${i === 3 ? "Y" : "X"}(${offset}%)`,
              }}
            >
              <Screen id={id} />
              <Touch id={id} />
              {i === 3 && <Foil />}
            </AbsoluteFill>
          );
        })}
      </Device>
    </>
  );
}

function Breakout() {
  const { sq, f } = useShot();
  const back = smooth(f, pop.return_start_frame, pop.return_end_frame);
  const retreat = smooth(f, 438, 473) - back;
  const width = sq ? 378 - 44 * retreat : 622 - 99 * retreat;
  const y = sq ? 569 : 1100;
  const scale = width / 375;
  const cards = pop.cards
    .map((card) => {
      const start = pop.lift_start_frames[card.row];
      const p = out(f, start, start + pop.lift_duration_frames) - back;
      const [sx, sy, w, h] = card.src_rect;
      const [tx, ty] = sq ? card.target_center_1x1 : card.target_center;
      const targetScale =
        (sq ? [485, 556, 250] : [742, 776, 314])[card.row] / w;
      return {
        ...card,
        sx,
        sy,
        w,
        h,
        p,
        x: mix(540 + (sx + w / 2 - 187.5) * scale, tx, p),
        y: mix(y + (sy + h / 2 - 406) * scale, ty, p),
        size: mix(scale, targetScale, p),
      };
    })
    .filter((card) => card.p > 0);
  const pad = pop.slot_mask_expand_px;
  return (
    <>
      <div
        style={{ ...abs, top: sq ? 56 : 110, width: 1080, textAlign: "center" }}
      >
        {!sq && <Kicker>HOME DETAILS</Kicker>}
        <div style={{ fontSize: sq ? 54 : 79, marginTop: sq ? 0 : 12 }}>
          首页卡片细节
        </div>
      </div>
      <Device x={540} y={y} w={width}>
        <Screen id={pop.source_screen} />
        {cards.map((c) => (
          <div
            key={c.id}
            style={{
              ...abs,
              left: c.sx - pad,
              top: c.sy - pad,
              width: c.w + 2 * pad,
              height: c.h + 2 * pad,
              background: theme.screen_slot_mask_bg,
            }}
          />
        ))}
        {/* Clear captions and the gap behind the two independent PNGs.
            On square, the gap also projects onto the navigation bar. */}
        {cards.some((card) => card.row === 2) && (
          <div
            style={{
              ...abs,
              left: 22 - pad,
              top: 516 - pad,
              width: 331 + 2 * pad,
              height: (sq ? 788 : 668) - 516 + 2 * pad,
              background: theme.screen_slot_mask_bg,
            }}
          />
        )}
        <AbsoluteFill
          style={{
            background: "black",
            opacity: pop.mask_dim_peak * Math.max(0, ...cards.map((c) => c.p)),
          }}
        />
      </Device>
      {cards.map((c) => (
        <Img
          key={c.id}
          src={staticFile(c.file)}
          style={{
            ...abs,
            left: c.x - c.w / 2,
            top: c.y - c.h / 2,
            width: c.w,
            height: c.h,
            transform: `rotate(${c.target_rotate_deg * c.p}deg) scale(${c.size})`,
            filter: `drop-shadow(0 ${10 * c.p}px ${12 * c.p}px rgba(0,0,0,${0.65 * c.p}))`,
          }}
        />
      ))}
    </>
  );
}

function Detail() {
  const { sq, f } = useShot();
  const reading = f >= at["05B"] + 1;
  const stage = interactions.staged_reveals[reading ? 1 : 0];
  const pulse = interactions.dynamic_regions[1];
  const [x, y, w, h] = pulse.rect;
  const width = sq ? 414 : 608;
  const pan = smooth(f, reading ? 621 : 555, reading ? 644 : 590);
  return (
    <>
      <div
        style={{
          ...abs,
          left: sq ? 64 : 0,
          width: sq ? 373 : 1080,
          top: sq ? 409 : 120,
          textAlign: "center",
          color: ink,
        }}
      >
        <div style={{ fontFamily: "Barlow", fontSize: 32, letterSpacing: 4 }}>
          {reading ? "READING" : "AUDIO GUIDE"}
        </div>
        <div style={{ fontSize: sq ? 70 : 86, marginTop: 22 }}>
          {reading ? (
            sq ? (
              <>
                读阁
                <br />
                滕王阁序
              </>
            ) : (
              "读阁 · 滕王阁序"
            )
          ) : (
            "语音讲解"
          )}
        </div>
      </div>
      <Device
        x={sq ? 738 : 540}
        y={(sq ? 108 : 460) + (406 * width) / 375 - pan * (sq ? 26 : 48)}
        w={width}
      >
        <Screen id={stage.screen} />
        {stage.rects.map(([left, top, width, height], i) => {
          const start = stage.start_frame + i * stage.step_frames;
          return (
            <div
              key={i}
              style={{
                ...abs,
                left,
                top,
                width,
                height,
                background: ink,
                clipPath: `inset(0 0 0 ${100 * out(f, start, start + 12)}%)`,
              }}
            />
          );
        })}
        {!reading && f >= pulse.start_frame && f <= pulse.end_frame && (
          <Screen
            id="d18"
            style={{
              clipPath: `inset(${y}px ${375 - x - w}px ${812 - y - h}px ${x}px)`,
              filter: `brightness(${1 + 0.38 * Math.sin((Math.PI * (f - pulse.start_frame)) / 14) ** 2})`,
            }}
          />
        )}
      </Device>
    </>
  );
}

function Matrix() {
  const { sq, f } = useShot();
  const zoom = smooth(f, at["06A"], at["06B"]);
  // Keep the wall oversized. The steady drift continues after the pullback.
  const scroll = mix(-380, -30, zoom) + 2.5 * (f - at["06A"]);
  const enter = spring(f, 697, 722);
  return (
    <>
      <AbsoluteFill
        style={{
          transform: `rotate(${mix(-17, -8, zoom)}deg) scale(${mix(1.38, 0.88, zoom)})`,
        }}
      >
        {data.matrix_5x5.map((column, i) =>
          column.map((id, j) => (
            <div
              key={id}
              style={{
                ...abs,
                width: 328,
                height: 710,
                left: 376 + (i - 2) * 355,
                top:
                  (sq ? 540 : 960) -
                  355 +
                  (j - 2) * 745 +
                  (i % 2 ? 1 : -1) * scroll,
                overflow: "hidden",
                borderRadius: 30,
              }}
            >
              <Screen id={id} />
            </div>
          )),
        )}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse closest-side, rgba(18,17,16,0.82) 0% 62%, rgba(18,17,16,0.78) 75%, rgba(18,17,16,0.55) 88%, rgba(18,17,16,0.33) 100%, rgba(18,17,16,0.3) 115%)",
          opacity: smooth(f, at["06B"], 714),
        }}
      />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${enter})`,
          opacity: enter,
          textShadow: "0 3px 12px rgba(10,9,8,0.8)",
        }}
      >
        <div style={{ fontSize: 86 }}>
          <span
            style={{
              fontFamily: "Numeral",
              fontSize: 480,
              lineHeight: 1,
              color: light,
              marginRight: 28,
            }}
          >
            25
          </span>
          页
        </div>
        <div style={{ fontSize: 60 }}>滕王阁旅游 App UI 设计</div>
        <div style={{ fontSize: 46, color: gold, marginTop: 26 }}>
          {product.deliverable_variants.join(" · ")}
        </div>
      </AbsoluteFill>
    </>
  );
}

function Finale() {
  const { sq, f } = useShot();
  const settle = out(f, 789, 820);
  const y = sq ? 601 : 1045;
  return (
    <>
      <Brand end />
      {[finale.left_phone, finale.right_phone].map((id, i) => {
        const sign = i * 2 - 1;
        return (
          <Device
            key={id}
            x={540 + sign * (sq ? 316 : 273) * settle}
            y={y + 8}
            yaw={-sign * 14}
            w={sq ? 255 : 338}
          >
            <Screen id={id} />
          </Device>
        );
      })}
      <Device x={540} y={y} w={(sq ? 283 : 505) * (1 + 0.05 * (1 - settle))}>
        <Screen id={finale.center_phone} />
      </Device>
      <div
        style={{
          ...abs,
          bottom: sq ? 59 : 123,
          width: 1080,
          textAlign: "center",
          fontSize: sq ? 40 : 55,
          color: light,
          letterSpacing: 3,
        }}
      >
        {finale.bottom_badge}
      </div>
    </>
  );
}

function Film() {
  useFonts();
  const f = useCurrentFrame();
  const cuts: [number, string][] = [
    [at["04A"], gold],
    [at["06A"], ink],
    [at["07A"], light],
  ];
  const Scene =
    f < at["02A"]
      ? Opening
      : f < at["03A"]
        ? Comparison
        : f < at["04A"]
          ? Booking
          : f < at["05A"]
            ? Breakout
            : f < at["06A"]
              ? Detail
              : f < at["07A"]
                ? Matrix
                : Finale;
  return (
    <AbsoluteFill
      style={{
        fontFamily: "SansSC",
        color: white,
        lineHeight: 1.25,
        overflow: "hidden",
      }}
    >
      <Audio
        src={staticFile("music.wav")}
        volume={(frame) => 0.89 * (1 - progress(frame, 850, 897) ** 2)}
      />
      <Backdrop paper={Scene === Detail} />
      <Scene />
      {cuts.map(
        ([center, color]) =>
          Math.abs(f - center) <= 6 && (
            <div
              key={center}
              style={{
                ...abs,
                top: 0,
                bottom: 0,
                width: 1680,
                left: -300,
                transform: `translateX(${(f - center) * 280}px) skewX(-14deg)`,
                background: `linear-gradient(90deg,${color} 88%,${color === ink ? gold : ink} 88%)`,
              }}
            />
          ),
      )}
    </AbsoluteFill>
  );
}

const Root = () => (
  <>
    {video_spec.outputs.map(({ preset, width, height }) => (
      <Composition
        key={preset}
        id={"gexu-" + preset}
        component={Film}
        durationInFrames={video_spec.total_frames}
        fps={video_spec.fps}
        width={width}
        height={height}
      />
    ))}
  </>
);
registerRoot(Root);
