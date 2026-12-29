import React from "react";
import {
  AbsoluteFill,
  Composition,
  delayRender,
  continueRender,
  cancelRender,
  Img,
  registerRoot,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import "@fontsource/montserrat/latin-800.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import config from "./product.json";
import manifest from "./assets.json";

const {
  theme: t,
  product,
  breakout_cards: report,
  interactions,
  video_spec: spec,
} = config;
const paths = Object.fromEntries(manifest.screens.map((s) => [s.id, s.file]));
const unit = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a)));
const out = (f, a, b) => 1 - (1 - unit(f, a, b)) ** 4;
function ease(f, a, b) {
  const u = unit(f, a, b);
  return u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3;
}
function pop(f, a, b) {
  const v = unit(f, a, b) - 1;
  return 1 + 2.35 * v ** 3 + 1.35 * v ** 2;
}
const mix = (a, b, p) => a + (b - a) * p;
const box = (left, top, width, height) => ({
  position: "absolute",
  left,
  top,
  width,
  height,
});
const center = (x, y, transform = "") => ({
  position: "absolute",
  left: x,
  top: y,
  transform: "translate(-50%,-50%) " + transform,
});
const row = { display: "flex", alignItems: "center", justifyContent: "center" };
const gold = t.accent_primary;
const cream = t.light_bg;
const forest = t.brand_primary;
const clay = t.accent_action;
const dark =
  "radial-gradient(ellipse at 72% 64%," +
  t.dark_radial_from +
  "," +
  t.dark_radial_to +
  ")";
const number = {
  fontFamily: "Barlow Condensed",
  fontWeight: 800,
  fontStyle: "italic",
};
const eyebrow = {
  fontFamily: "Barlow Condensed, ShimuCN",
  fontWeight: 700,
  letterSpacing: 4,
};

function Lines({ f, light }) {
  return (
    <div
      style={{
        ...center(590, "58%", "rotate(-27deg)"),
        opacity: light ? 0.095 : 0.16,
      }}
    >
      {Array.from({ length: 7 }, (_, i) => (
        <div
          key={i}
          style={{
            ...center(0, 0),
            width: 804 + 38 * i,
            height: 2180 + 38 * i,
            borderRadius: 410 + i * 19,
            border: "2px solid " + (light ? clay : gold),
            overflow: "hidden",
          }}
        >
          <div
            style={{
              ...box(0, (f * 4 + i * 68) % 2100, 4, 150),
              background: light ? clay : cream,
            }}
          />
        </div>
      ))}
    </div>
  );
}

function Phone({ x, y, w, z = 0, yaw = 0, pitch = 0, id, children }) {
  const transform =
    "perspective(3000px) rotate(" +
    z +
    "deg) rotateY(" +
    yaw +
    "deg) rotateX(" +
    pitch +
    "deg) scale(" +
    w / 375 +
    ")";
  return (
    <div
      style={{
        ...center(x, y, transform),
        width: 399,
        height: 836,
        borderRadius: 56,
        background:
          "linear-gradient(118deg,#777,#eee 12%,#888 31%,#444 60%,#ddd 83%,#666)",
        boxShadow:
          "0 22px 42px #07140e45, 0 5px 10px #07140e4d, " +
          yaw * 0.32 +
          "px 1px 0 #686b66",
      }}
    >
      {[
        [-2, 135, 30],
        [-2, 194, 60],
        [-2, 266, 60],
        [397, 216, 91],
      ].map(([left, top, h]) => (
        <div
          key={top}
          style={{
            ...box(left, top, 4, h),
            background: "#84867f",
            borderRadius: 2,
          }}
        />
      ))}
      <div
        style={{
          ...box(3, 3, 393, 830),
          background: "#101211",
          borderRadius: 53,
        }}
      />
      <div
        style={{
          ...box(12, 12, 375, 812),
          borderRadius: 44,
          overflow: "hidden",
          background: "white",
        }}
      >
        {id && <Screen id={id} />}
        {children}
        <div
          style={{
            ...center(187.5, 21),
            width: 79,
            height: 21,
            borderRadius: 15,
            background: "#101211",
          }}
        >
          <div
            style={{
              ...box(62, 6, 9, 9),
              borderRadius: "50%",
              background: "radial-gradient(#374457,#101723)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
function Screen({ id, style }) {
  return (
    <Img
      src={staticFile(paths[id])}
      style={{ ...box(0, 0, 375, 812), ...style }}
    />
  );
}

function Brand({ square }) {
  const size = square ? 72 : 114;
  return (
    <div
      style={{
        ...center(540, square ? 102 : 187),
        ...row,
        gap: size * 0.19,
        fontSize: size,
      }}
    >
      <Img
        src={staticFile(product.logo_svg)}
        style={{
          width: size * 1.14,
          borderRadius: size * 0.27,
          boxShadow: "inset 0 0 0 1px " + gold,
          outline: "2px solid #dfab7e77",
        }}
      />
      {product.brand_cn}
      <span
        style={{
          fontFamily: "Montserrat",
          fontWeight: 800,
          letterSpacing: -size * 0.047,
        }}
      >
        {product.brand_en}
      </span>
    </div>
  );
}
function Tagline({ square }) {
  return (
    <div
      style={{
        ...center(540, square ? 203 : 342),
        ...row,
        fontSize: square ? 43 : 58,
        gap: 12,
      }}
    >
      <span
        style={{
          ...number,
          color: gold,
          fontSize: square ? 76 : 105,
          marginTop: -7,
        }}
      >
        50
      </span>
      页二手家具 App UI 设计
    </div>
  );
}
function Intro({ f, square }) {
  const settle = out(f, 0, 34);
  const close = ease(f, 102, 119);
  const fan = out(f, 45, 71) - close;
  const x = square ? 774 + fan * -45 : 540;
  const y = square ? 540 : mix(1550, 1130, settle) - 50 * close;
  return (
    <>
      {square ? (
        <div style={{ position: "absolute", left: 70, top: 238, fontSize: 93 }}>
          <Img
            src={staticFile(product.logo_svg)}
            style={{
              width: 120,
              borderRadius: 30,
              outline: "2px solid #dfab7e88",
              display: "block",
              marginBottom: 30,
            }}
          />
          {product.brand_cn}
          <div style={{ font: "800 84px/1.25 Montserrat", letterSpacing: -4 }}>
            {product.brand_en}
          </div>
          <div
            style={{ width: 75, height: 5, background: gold, margin: "34px 0" }}
          />
          <div style={{ fontSize: 45, lineHeight: 1.35 }}>
            <span style={{ ...number, fontSize: 80, color: gold }}>50</span>{" "}
            页二手家具
            <br />
            App UI 设计
          </div>
        </div>
      ) : (
        <>
          <Brand />
          <Tagline />
        </>
      )}
      {fan > 0 &&
        [-1, 1].map((d) => (
          <Phone
            key={d}
            id={d < 0 ? "h09" : "h13"}
            x={x + d * fan * (square ? 116 : 333)}
            y={y + fan * 45}
            z={d * fan * (square ? 8 : 13)}
            w={square ? 238 : 442}
          />
        ))}
      <Phone
        id="h01"
        x={x}
        y={y}
        w={square ? 411 - 112 * fan : mix(866, 599, settle) + 35 * close}
        z={(square ? -4 : -8) * (1 - settle)}
        yaw={(square ? -29 : -45) * (1 - settle)}
        pitch={5 * (1 - settle)}
      />
    </>
  );
}

function Heading({ square, label, title, top, compact = false }) {
  const left = square && !compact;
  return (
    <div
      style={{
        position: "absolute",
        left: left ? 72 : 0,
        width: left ? 445 : 1080,
        top: top ?? (left ? 415 : 105),
        textAlign: left ? "left" : "center",
      }}
    >
      <div
        style={{
          ...row,
          justifyContent: left ? "flex-start" : "center",
          gap: 18,
          color: clay,
          ...eyebrow,
          fontSize: square ? 31 : 35,
        }}
      >
        <div style={{ width: 55, height: 3, background: clay }} />
        {label}
        {!left && <div style={{ width: 55, height: 3, background: clay }} />}
      </div>
      <div
        style={{
          fontSize: square ? (compact ? 57 : 66) : 85,
          marginTop: left ? 28 : 14,
          lineHeight: 1.25,
        }}
      >
        {title}
      </div>
    </div>
  );
}

function Feedback({ id, f }) {
  const touch = interactions.touch_points.find((p) => p.screen === id);
  const [slot, burst] = interactions.dynamic_regions;
  const u = touch ? unit(f, touch.frame, touch.frame + 16) : 1;
  const pulse = Math.sin(Math.PI * unit(f, slot.frame - 4, slot.frame + 6));
  const v = unit(f, burst.start_frame, burst.end_frame);
  return (
    <>
      {id === slot.screen && pulse > 0 && (
        <div
          style={{
            ...box(...slot.rect),
            borderRadius: 12,
            boxShadow: "inset 0 0 0 3px " + gold,
            opacity: pulse,
          }}
        />
      )}
      {touch && f >= touch.frame && u < 1 && (
        <div
          style={{
            ...center(touch.cx, touch.cy),
            opacity: 1 - unit(u, 6 / 16, 1),
            ...row,
          }}
        >
          <div
            style={{
              ...center(0, 0),
              width: 22 + 58 * u,
              height: 22 + 58 * u,
              borderRadius: "50%",
              border: "2px solid " + clay,
              background: "#dfab7e55",
            }}
          />
          <div
            style={{
              ...center(0, 0),
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: gold,
              border: "2px solid white",
            }}
          />
        </div>
      )}
      {id === burst.screen &&
        f >= burst.start_frame &&
        v < 1 &&
        Array.from({ length: burst.pieces }, (_, i) => {
          const angle = i * 2.4;
          const distance = (90 + 17 * (i % 7)) * Math.sqrt((v + 0.035) / 1.035);
          return (
            <div
              key={i}
              style={{
                ...center(
                  188 + Math.cos(angle) * distance,
                  155 + Math.sin(angle) * distance + 115 * v * v,
                  "rotate(" + (i * 23 + v * 380) + "deg)",
                ),
                width: 5,
                height: 10,
                opacity: 1 - v ** 3,
                background: burst.colors[i % 4],
              }}
            />
          );
        })}
    </>
  );
}
function Shopping({ square, f }) {
  const cuts = [
    [244, "h09", "PRODUCT", "商品详情"],
    [285, "h18", "CHECKOUT", "确认订单"],
    [345, "h19", "DELIVERY", "预约配送"],
    [375, "h20", "PAYMENT", "下单成功"],
  ];
  const current = cuts.filter(([at]) => f >= at).at(-1);
  const title =
    current?.[3] ??
    (f < 159 ? "低保真线框原型" : f < 201 ? "高保真界面" : "选购二手家具");
  const wipe = unit(f, 151, 169);
  return (
    <>
      <Heading
        square={square}
        label={current?.[2] ?? "01 · 首页"}
        title={
          square && f < 159 ? (
            <>
              低保真
              <br />
              线框原型
            </>
          ) : (
            title
          )
        }
      />
      <Phone
        x={square ? 785 : 540}
        y={square ? 540 : 1080}
        w={square ? 417 : 634}
        id="h01"
      >
        {f < 169 && (
          <Screen
            id="w01"
            style={{
              clipPath:
                "inset(0 " +
                100 * (1 - ease(f, 120, 132)) +
                "% 0 " +
                100 * wipe +
                "%)",
            }}
          />
        )}
        {wipe > 0 && wipe < 1 && (
          <div
            style={{
              ...box(wipe * 375, 0, 3, 812),
              background: clay,
              boxShadow: "0 0 12px " + clay,
            }}
          />
        )}
        <Feedback id="h01" f={f} />
        {cuts.map(([at, id]) => {
          const vertical = id === "h20";
          const p = ease(f, at - (vertical ? 6 : 5), at + 7);
          return (
            p > 0 && (
              <AbsoluteFill
                key={id}
                style={{
                  transform:
                    (vertical ? "translateY(" : "translateX(") +
                    100 * (1 - p) +
                    "%)",
                }}
              >
                <Screen id={id} />
                <Feedback id={id} f={f} />
              </AbsoluteFill>
            )
          );
        })}
      </Phone>
    </>
  );
}

function Inspection({ f, square }) {
  const back = ease(f, report.return_start_frame, report.return_end_frame);
  const progress = report.lift_start_frames.map(
    (start) => out(f, start, start + report.lift_duration_frames) - back,
  );
  const dim = progress[0];
  const scale = (square ? 366 - 45 * dim : 626 - 103 * dim) / 375;
  const cy = square ? 618 : 1095;
  const pad = report.slot_mask_expand_px;
  return (
    <>
      <Heading
        square={square}
        compact
        label={report.title_eyebrow}
        title={report.title_cn}
        top={square ? 56 : 130}
      />
      <Phone id={report.source_screen} x={540} y={cy} w={scale * 375}>
        {report.cards.map(
          ({ id, row, src_rect: [x, y, w, h], slot_mask_color }) =>
            progress[row] > 0 && (
              <div
                key={id}
                style={{
                  ...box(x - pad, y - pad, w + 2 * pad, h + 2 * pad),
                  background: slot_mask_color,
                }}
              />
            ),
        )}
        <AbsoluteFill
          style={{ background: t.dark_bg, opacity: dim * report.mask_dim_peak }}
        />
      </Phone>
      {report.cards.map((card) => {
        const {
          row,
          src_rect: [x, y, w, h],
          grid_pos,
          corner_radius,
        } = card;
        const p = progress[row];
        if (p <= 0) return null;
        const [tx, ty] = square ? card.target_center_1x1 : card.target_center;
        const k = mix(
          scale,
          (square ? [1.54, 1.6, 1.43] : [2.4, 2.39, 2.18])[row],
          p,
        );
        const angle = card.target_rotate_deg * p;
        const radians = (angle * Math.PI) / 180;
        // Rotate both grid offsets around the shared pivot. Each tile keeps its own shadow.
        const dx = grid_pos ? (grid_pos[0] - 0.5) * 164 * k : 0;
        const dy = grid_pos ? (grid_pos[1] - 0.5) * 60 * k : 0;
        const originX = grid_pos ? 188 : x + w / 2;
        const originY = grid_pos ? 328 : y + h / 2;
        const cx =
          mix(540 + (originX - 187.5) * scale, tx, p) +
          dx * Math.cos(radians) -
          dy * Math.sin(radians);
        const mid =
          mix(cy + (originY - 406) * scale, ty, p) +
          dx * Math.sin(radians) +
          dy * Math.cos(radians);
        const shadow = grid_pos ? "0 8px 16px -2px " : "0 11px 26px ";
        return (
          <div
            key={card.id}
            style={{
              ...center(cx, mid, "rotate(" + angle + "deg) scale(" + k + ")"),
              width: w,
              height: h,
              borderRadius: corner_radius,
              boxShadow: shadow + "rgba(8,36,23," + 0.23 * p + ")",
            }}
          >
            <Img
              src={staticFile(card.file)}
              style={{ ...box(0, 0, w, h), borderRadius: corner_radius }}
            />
            {row === 2 &&
              [0, 1, 2, 3].map((i) => {
                const start = 456 + 13 * i;
                const u = unit(f, start, start + 13);
                return (
                  <div
                    key={i}
                    style={{
                      ...box(6, 5 + i * 61, 331, 51),
                      borderRadius: 8,
                      opacity: Math.sin(Math.PI * u),
                      background:
                        "linear-gradient(105deg,#334b3c18 " +
                        (u * 120 - 20) +
                        "%, #dfab7e55 " +
                        u * 120 +
                        "%, #334b3c18 " +
                        (u * 120 + 20) +
                        "%)",
                      boxShadow: "inset 0 0 0 1px #334b3c66",
                    }}
                  />
                );
              })}
          </div>
        );
      })}
    </>
  );
}
function Closeup({ square, f }) {
  const chat = f < 607;
  const scene = interactions.staged_reveals[chat ? 0 : 1];
  const width = square ? (chat ? 572 : 480) : 865;
  const top = square ? 214 : 360;
  return (
    <>
      <Heading
        square={square}
        compact
        label={scene.title_eyebrow}
        title={scene.title_cn}
        top={square ? 56 : 102}
      />
      <Phone id={scene.screen} w={width} x={540} y={top + (418 * width) / 375}>
        {scene.rects.map(([x, y, w, h], i) => {
          const start = scene.start_frame + i * scene.step_frames;
          const p = pop(f, start, start + 10);
          return (
            <div
              key={y}
              style={{ ...box(x, y, w, h), background: t.screen_slot_mask_bg }}
            >
              {p > 0 && (
                <div
                  style={{
                    ...box(0, 0, w, h),
                    overflow: "hidden",
                    opacity: Math.min(1, p * 2),
                    transform:
                      "translateX(" +
                      (1 - p) * (chat && i % 2 ? 28 : -28) +
                      "px) scale(" +
                      (0.85 + 0.15 * p) +
                      ")",
                  }}
                >
                  <Screen id={scene.screen} style={{ left: -x, top: -y }} />
                </div>
              )}
            </div>
          );
        })}
      </Phone>
    </>
  );
}
function Matrix({ f, square }) {
  const settle = ease(f, 660, 690);
  const show = pop(f, 697, 722);
  const w = square ? 218 : 211;
  const h = (w * 812) / 375;
  return (
    <>
      <div
        style={{
          ...center(
            540,
            "50%",
            "rotate(" +
              mix(-17, -8, settle) +
              "deg) scale(" +
              mix(1.6, 1, settle) +
              ")",
          ),
        }}
      >
        {config.matrix_5x5.map((column, i) =>
          column.map((id, j) => (
            <Img
              key={id}
              src={staticFile(paths[id])}
              style={{
                ...center(
                  (i - 2) * (w + 16),
                  (j - 2) * (h + 18) + (i % 2 ? 1 : -1) * (f - 720) * 3,
                ),
                width: w,
                height: h,
                borderRadius: 22,
              }}
            />
          )),
        )}
      </div>
      <AbsoluteFill
        style={{ background: "#111c16", opacity: 0.84 * ease(f, 695, 714) }}
      />
      {show > 0 && (
        <div
          style={{
            ...center(540, "50%", "scale(" + show + ")"),
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 110 }}>
            <span
              style={{ ...number, color: gold, fontSize: 380, lineHeight: 1 }}
            >
              50
            </span>{" "}
            页
          </div>
          <div style={{ fontSize: 77, lineHeight: 1.6 }}>
            二手家具 App UI 设计
          </div>
          <div style={{ fontSize: 39, color: t.accent_secondary }}>
            {product.deliverable_variants.join(" · ")}
          </div>
        </div>
      )}
    </>
  );
}
function Finale({ square, f }) {
  const fan = out(f, 789, 820);
  const y = square ? 598 : 1036;
  return (
    <>
      <Brand square={square} />
      <Tagline square={square} />
      {[-1, 1].map((d) => (
        <Phone
          key={d}
          id={d < 0 ? "w01" : "h09"}
          x={540 + d * fan * (square ? 260 : 289)}
          y={y + (square ? 12 : 34)}
          z={d * 14 * fan}
          w={square ? 252 : 415}
        />
      ))}
      <Phone
        id="h01"
        x={540}
        y={y}
        w={(square ? 291 : 512) * (1 + 0.12 * (1 - out(f, 780, 805)))}
      />
      <div
        style={{
          ...center(540, square ? 982 : 1724),
          opacity: out(f, 801, 830),
          fontSize: square ? 37 : 44,
          border: "2px solid " + gold,
          borderRadius: 80,
          padding: square ? "14px 35px 17px" : "22px 48px 26px",
          background: forest,
        }}
      >
        {product.deliverable_badge}
      </div>
    </>
  );
}

function Film() {
  const f = useCurrentFrame();
  const [handle] = React.useState(() => delayRender("Load title fonts"));
  React.useEffect(() => {
    Promise.all([
      document.fonts.load("900 80px ShimuCN", "拾木"),
      document.fonts.load("800 80px Montserrat"),
      document.fonts.load('700 35px "Barlow Condensed"'),
      document.fonts.load('italic 800 90px "Barlow Condensed"'),
    ])
      .then(() => continueRender(handle))
      .catch(cancelRender);
  }, [handle]);
  const { height } = useVideoConfig();
  const square = height === 1080;
  const light = f >= 120 && f < 660;
  const Scene =
    f < 120
      ? Intro
      : f < 420
        ? Shopping
        : f < 540
          ? Inspection
          : f < 660
            ? Closeup
            : f < 780
              ? Matrix
              : Finale;
  return (
    <AbsoluteFill
      style={{
        background: light ? (f >= 540 ? t.pop_scene_bg : cream) : dark,
        color: light ? forest : cream,
        fontFamily: "ShimuCN",
        fontWeight: 900,
        lineHeight: 1,
        whiteSpace: "nowrap",
      }}
    >
      <style>
        {'@font-face{font-family:ShimuCN;font-weight:900;src:url("' +
          staticFile("Black.otf") +
          '")}'}
      </style>
      <Lines f={Math.min(f, 830)} light={light} />
      <Scene f={f} square={square} />
      {[420, 660, 780].map(
        (at) =>
          Math.abs(f - at) < 6 && (
            <div
              key={at}
              style={{
                ...center(540 + (f - at) * 310, height / 2, "skewX(-18deg)"),
                width: 1800,
                height,
                background: t.slash_colors["frame_" + at],
              }}
            />
          ),
      )}
    </AbsoluteFill>
  );
}
function Root() {
  return spec.outputs.map(({ preset, width, height }) => (
    <Composition
      key={preset}
      id={"Shimu-" + preset}
      width={width}
      height={height}
      durationInFrames={spec.total_frames}
      fps={spec.fps}
      component={Film}
    />
  ));
}
registerRoot(Root);
