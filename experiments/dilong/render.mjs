import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { writeFileSync } from 'node:fs'

const title = '没电没锅炉，古人地板为什么是热的'
const captions = [
  '零下十度没空调',
  '地板却是热的',
  '炭盆烟大还危险',
  '他们把火藏到地下',
  '灶在墙外烧',
  '热烟钻进地板下',
  '沿烟道走一整圈',
  '再从烟囱排出去',
  '热量留在砖石里',
  '慢慢往上放',
  '这就是古代地龙',
  '多见北方宫廷大宅',
  '今天的地暖管',
  '都是让地面向上散热',
  '剖面图存下来',
  '你家取暖靠什么',
]
const width = 1080,
  height = 1920,
  fps = 30
if (!GlobalFonts.registerFromPath('font.otf', 'Han'))
  throw Error('请先下载 font.otf')
const canvas = createCanvas(width, height)
const ctx = canvas.getContext('2d')
const ivory = '#fff4d7',
  gold = '#ffbf65',
  ice = '#a1dfef',
  ink = '#091927'
const clamp = (x) => Math.min(1, Math.max(x, 0))
function ease(x) {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
function interval(t, a, b, fade = 0.5) {
  return ease((t - a) / fade) * ease((b - t) / fade)
}
function layer(alpha, draw) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha *= alpha
  draw()
  ctx.restore()
}
function rect(x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}
function dot(x, y, r, color) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
}
function path(d, fill, stroke, size = 2) {
  const p = new Path2D(d)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill(p)
  }
  if (stroke) {
    ctx.lineWidth = size
    ctx.strokeStyle = stroke
    ctx.stroke(p)
  }
}
const line = (x, y, u, v, color, size) =>
  path('M' + x + ' ' + y + ' L' + u + ' ' + v, null, color, size)
function gradient(y, h, ...colors) {
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function glow(x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  rect(x - r, y - r, 2 * r, 2 * r, g)
}
function label(str, x, y, size, color = ivory, limit = 890) {
  ctx.font = size + 'px Han'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(str, x, y, limit)
}
let seed = 31
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const snow = Array.from({ length: 190 }, () => [
  random() * 1200,
  random() * 1100,
  1 + random() * 3,
])
function landscape() {
  rect(
    0,
    0,
    width,
    height,
    gradient(0, 1400, '#061427', '#103753', '#4d8597', '#102032'),
  )
  glow(147, 581, 310, '#99ebff66')
  dot(147, 581, 112, '#fff3cc')
  for (let j = 0; j < 3; j++) {
    let ridge = 'M-20 1200'
    for (let x = -20; x <= 1110; x += 15) {
      const y =
        690 +
        j * 125 +
        100 * Math.sin(x / 109 + j) +
        random() * 27 +
        28 * Math.sin(x / 43)
      ridge += ' L' + x + ' ' + y
    }
    path(
      ridge + ' L1110 1200Z',
      ['#416e83', '#27536a', '#16344b'][j],
      '#81afbe',
      4,
    )
  }
  for (const x of [5, 74, 142, 859, 1020, 1070]) {
    const top = 725 + random() * 160
    for (let i = 0; i < 10; i++) {
      const y = top + i * 33,
        r = 20 + i * 7
      path(`M${x} ${y} l${r} 93 q${-r} 26 ${-2 * r} 0Z`, '#102b41')
      line(x, y, x - r, y + 93, '#76a1af', 5)
    }
  }
  rect(
    0,
    1070,
    width,
    850,
    gradient(1070, 680, '#302b31', '#111e2b', '#071524'),
  )
  for (let i = 0; i < 2600; i++)
    dot(random() * width, 1070 + random() * 420, random() * 2, '#e9b78433')
  for (const x of [0, 846]) {
    rect(x, 1051, 234, 23, '#91bed0')
    rect(x, 1046, 234, 12, '#def6ff')
  }
}
landscape()
const sky = createCanvas(width, height)
sky.getContext('2d').drawImage(canvas, 0, 0)

function roof() {
  // Mirror the swept eaves and ribs around the ridge.
  for (const side of [-1, 1])
    layer(1, () => {
      ctx.translate(535, 0)
      ctx.scale(side, 1)
      path(
        'M-2 563 L204 563 Q272 690 367 642 Q325 753 224 755 H-2Z',
        '#112235',
        '#d89551',
        6,
      )
      for (let i = 0; i < 20; i++) {
        const x = i * 10.5,
          end = i * 17.8
        const y = 735 - 61 * (i / 19) ** 5
        path(`M${x} 570 Q${x * 1.24} 688 ${end} ${y}`, null, '#47647a', 9)
        dot(end, y, 8, '#e0a761')
        dot(end, y, 4, '#543f37')
      }
      path(
        'M-2 551 H172 Q208 551 228 521 Q224 569 188 577 H-2Z',
        '#22354b',
        '#df9951',
        4,
      )
      path('M-2 546 H173 Q207 546 228 520', null, '#e4f5f6', 12)
      path('M-1 715 Q295 725 365 645', null, '#c0e1eb', 12)
      dot(202, 536, 13, gold)
    })
  rect(219, 751, 632, 37, '#822e23')
  rect(217, 752, 636, 6, gold)
  for (let x = 235; x < 845; x += 30)
    path(`M${x} 764 l10 8 -10 8 -10 -8Z`, gold)
}
function room(t, heat, palace) {
  rect(250, 780, 570, 259, gradient(780, 260, '#3c2021', '#703523', '#321f24'))
  for (let x = 300; x < 790; x += 100) {
    rect(x, 804, 71, 159, gradient(810, 149, '#cf7439', '#ffdb86', '#ea883d'))
    for (let i = 1; i <= 3; i++) rect(x + i * 17, 804, 4, 159, '#693021')
    for (const h of [19, 37, 120, 138]) rect(x, 804 + h, 71, 5, '#693021')
    rect(x - 6, 969, 83, 6, '#c17f46')
  }
  for (const x of [242, 786]) {
    rect(x, 772, 42, 264, '#812616')
    rect(x + 6, 780, 8, 240, '#c54f2d')
    rect(x - 7, 998, 56, 36, '#59707b')
    rect(x - 7, 997, 56, 7, gold)
  }
  roof()
  for (const x of [198, 872])
    layer(1, () => {
      ctx.translate(x, 748)
      ctx.rotate(Math.sin(t * 2 + x) * 0.065)
      line(0, 0, 0, 160, gold, 4)
      glow(0, 87, 88 + palace * 44, '#ff6a2088')
      rect(-15, 45, 30, 86, gold)
      path(
        'M-15 51 C-48 53 -48 121 -15 124 H15 C48 121 48 53 15 51Z',
        '#fa4623',
        gold,
        3,
      )
      path('M-8 53 Q-27 86 -8 122 M8 53 Q27 86 8 122', null, '#ffb64a', 4)
      rect(-5, 134, 10, 30, '#fd512b')
    })
  layer(heat, () => {
    rect(
      285,
      811,
      501,
      218,
      gradient(811, 218, '#ff782000', '#ff8a2033', '#ffb331cc'),
    )
  })
}
function flame(x, y, t, scale) {
  layer(1, () => {
    ctx.translate(x, y)
    ctx.scale(scale, scale)
    glow(0, -30, 135 + 8 * Math.sin(11 * t), '#ff5700cf')
    for (let i = 0; i < 3; i++) {
      const h = 100 - i * 24 + 11 * Math.sin(12 * t + i)
      const sway = 14 * Math.sin(7 * t + i)
      path(
        `M0 0 C-58 0 -37 -52 -31 -66 Q-23 -44 -17 -47 Q2 -65 ${sway} ${-h} C58 -53 48 -3 0 0`,
        ['#ff4110', '#ff9816', '#fff489'][i],
      )
      ctx.scale(0.69, 1)
    }
    for (let i = 0; i < 9; i++) {
      const u = (i / 9 + t * 0.84) % 1
      dot(28 * Math.sin(3 * i + u * 4), -50 - u * 82, 3 * (1 - u), ivory)
    }
  })
}
function smoke(x, y, t, amount) {
  layer(amount, () => {
    for (let i = 0; i < 24; i++) {
      const u = (t * 0.49 + i / 24) % 1
      layer(1 - u, () =>
        dot(
          x + Math.sin(u * 8 - t * 3) * 17 - u * 43,
          y - u * 193,
          10 + u * 34,
          '#ddeafa45',
        ),
      )
    }
  })
}
function bricks(x, y, w, rows) {
  for (let j = 0; j < rows; j++) {
    for (let i = x - (j % 2) * 32; i < x + w; i += 64) {
      const left = Math.max(i, x)
      rect(
        left,
        y + j * 29,
        Math.min(x + w, i + 62) - left,
        27,
        gradient(y + j * 29, 27, '#826254', '#483938'),
      )
    }
  }
}
// Each straight and semicircle is sampled by distance, including the chimney.
const bends = Math.PI * 46
const length = 555 + 2 * bends + 490 + 650 + 770
function route(s) {
  if (s < 555) return [165 + s, 1170]
  s -= 555
  if (s < bends)
    return [720 + 46 * Math.sin(s / 46), 1216 - 46 * Math.cos(s / 46)]
  s -= bends
  if (s < 490) return [720 - s, 1262]
  s -= 490
  if (s < bends)
    return [230 - 46 * Math.sin(s / 46), 1308 - 46 * Math.cos(s / 46)]
  s -= bends
  if (s < 650) return [230 + s, 1354]
  s -= 650
  if (s < Math.PI * 32)
    return [880 + 64 * Math.sin(s / 64), 1290 + 64 * Math.cos(s / 64)]
  return [944, 1290 - (s - Math.PI * 32)]
}
function channel(t, front, modern) {
  const points = []
  for (let s = 0; s <= length; s += 5) points.push(route(s))
  const full = new Path2D()
  const hot = new Path2D()
  for (const [i, [x, y]] of points.entries()) {
    full.lineTo(x, y)
    if (i * 5 < front) hot.lineTo(x, y)
  }
  function stroke(p, color, w) {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.stroke(p)
  }
  stroke(full, '#ae8060', 68)
  stroke(full, '#201820', 62)
  for (const [size, color] of [
    [91, '#ff4c0022'],
    [67, '#ff580044'],
    [54, '#b93613'],
    [36, '#f96512'],
    [18, '#ffae28'],
  ])
    stroke(hot, color, size)
  layer(modern, () => {
    stroke(full, '#182d3b', 72)
    stroke(hot, '#ffeed0', 43)
    stroke(hot, '#e75822', 33)
    stroke(hot, '#ff9939', 16)
  })
  for (let i = 0; i < 115; i++) {
    const s = ((i * length) / 115 + t * 330) % length
    if (s > front) continue
    const [x, y] = route(s),
      [a, b] = route(s + 1)
    const offset = 19 * Math.sin(53 * i + t * 4)
    dot(x + (b - y) * offset, y - (a - x) * offset, 2 + (i % 4), '#fff7b7da')
  }
  for (let s = 310; s < front - 15; s += 274) {
    const [x, y] = route(s),
      [a, b] = route(s + 1)
    layer(1, () => {
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(b - y, a - x))
      path('M-10 -12 L4 0 -10 12', null, ivory, 7)
    })
  }
}
function section(t, heat, front, modern) {
  bricks(126, 1098, 794, 11)
  layer(1 - modern, () => {
    bricks(894, 614, 101, 27)
    rect(881, 603, 126, 27, '#7d5241')
    rect(878, 599, 132, 8, ice)
    smoke(944, 597, t, clamp((front - length + 20) / 20))
  })
  layer(modern, () => rect(878, 1098, 134, 320, '#274758'))
  layer(1, () => {
    if (modern > 0) {
      ctx.beginPath()
      ctx.rect(0, 1098 * modern, 1080, 1500)
      ctx.clip()
    }
    channel(t, front, modern)
  })
  layer(1 - modern, () => {
    bricks(44, 1078, 155, 5)
    path('M61 1216 V1146 A60 60 0 0 1 181 1146 V1216Z', '#241821', '#d09053', 6)
    rect(159, 1142, 42, 57, front > 0 ? '#ff7714' : '#241821')
    layer(clamp(front / 60), () => flame(120, 1204, t, 1.05))
    rect(34, 1066, 176, 18, '#b48059')
    rect(35, 1064, 174, 6, ivory)
  })
  for (let i = 0; i < 9; i++) {
    const x = 220 + 70 * i
    rect(x, 1027, 67, 75, gradient(1027, 75, '#f8d596', '#96705d', '#583d35'))
    layer(ease(heat * 1.55 - i * 0.065), () => {
      glow(x + 32, 1060, 105, '#ff7600a0')
      rect(x, 1027, 67, 75, gradient(1027, 75, '#fff396', '#ffaf26', '#f35210'))
    })
  }
  const rise =
    interval(t, 1.3, 3.5) +
    interval(t, 20.3, 29) +
    interval(t, 30.4, 41) +
    interval(t, -1, 1.5)
  layer(rise, () => {
    for (let i = 0; i < 5; i++) {
      const x = 335 + 100 * i,
        u = (t * 0.78 + i * 0.19) % 1
      layer(Math.sin(Math.PI * u), () => {
        ctx.translate(x, 1009 - u * 101)
        path(
          'M0 5 Q-12 -9 0 -22 T0 -49 M-11 -39 L0 -53 11 -39',
          null,
          '#fff9ad',
          7,
        )
      })
    }
  })
}
function focus(t) {
  // Camera targets in scene coordinates, with the time each move finishes.
  const keys = [
    [0, 1, 540, 960],
    [1.5, 1.06, 540, 950],
    [3, 1.12, 540, 986],
    [3.7, 1.55, 535, 947],
    [5.5, 1.56, 535, 945],
    [7.8, 1, 540, 960],
    [8.7, 1.44, 376, 1080],
    [10.5, 1.45, 376, 1080],
    [11.7, 1.15, 480, 1070],
    [15.5, 1.12, 511, 1060],
    [16.6, 1.32, 668, 905],
    [18, 1.32, 668, 905],
    [19, 1.49, 535, 1036],
    [22, 1.48, 535, 1028],
    [23.8, 1, 540, 960],
    [25.5, 1, 540, 960],
    [26.5, 1.13, 534, 862],
    [28, 1.13, 534, 862],
    [28.8, 1.48, 502, 1110],
    [30.5, 1.48, 502, 1110],
    [32, 1.37, 510, 1024],
    [33.6, 1, 540, 960],
  ]
  let [time, zoom, x, y] = keys[0]
  for (const [end, z, a, b] of keys.slice(1)) {
    const u = ease((t - time) / (end - time))
    zoom += (z - zoom) * u
    x += (a - x) * u
    y += (b - y) * u
    time = end
  }
  ctx.translate(540, 960)
  ctx.scale(zoom, zoom)
  ctx.translate(-x, -y)
}
function scene(t) {
  const intro = 1 - ease((t - 3) / 0.65)
  const front =
    length * intro +
    120 * ease((t - 7.5) / 0.9) +
    435 * ease((t - 10.5) / 2.4) +
    (length - 770 - 555) * ease((t - 12.9) / 2.6) +
    770 * ease((t - 15.5) / 1.6)
  const heat = clamp(
    intro * (0.62 + 0.38 * ease(t - 1)) + ease((t - 17.6) / 2.8),
  )
  const modern = interval(t, 28, 33.5, 0.72)
  layer(1, () => {
    focus(t)
    ctx.drawImage(sky, 0, 0)
    for (const [x, y, r] of snow)
      dot(
        ((x + t * 17 + 10 * Math.sin(t + y)) % 1200) - 60,
        (y + t * r * 25) % 1080,
        r,
        '#edffffbb',
      )
    room(t, heat, interval(t, 25, 28.6))
    section(t, heat, front, modern)
    const bowl = interval(t, 3, 7, 0.6)
    layer(bowl, () => {
      ctx.translate(535, 1025 + ease((t - 5.5) / 1.5) * 178)
      smoke(0, -77, t, 1)
      flame(0, -39, t, 0.68)
      path('M-68 -51 H68 L44 -7 H-44Z', '#36262b', gold, 4)
      rect(-72, -55, 144, 8, gold)
      rect(-49, -8, 98, 8, gold)
    })
    layer(interval(t, 4, 5.7, 0.25), () => {
      dot(643, 899, 29, '#d6371b')
      label('!', 643, 897, 43)
    })
    layer(interval(t, -1, 1.75, 0.25), () => {
      label('−10°C', 147, 570, 55, '#18334a')
    })
    layer(
      interval(t, 8, 10.9) + interval(t, 15.5, 18.4) + interval(t, 18.5, 20.7),
      () => {
        const [x, y] =
          t < 12 ? [120, 1150] : t < 18.5 ? [944, 657] : [534, 1062]
        ctx.beginPath()
        ctx.arc(x, y, 87 + 12 * Math.sin(t * 6), 0, 2 * Math.PI)
        ctx.lineWidth = 4
        ctx.strokeStyle = ivory
        ctx.stroke()
      },
    )
  })
}
function overlay(t) {
  const index =
    t < 3 ? Math.floor(t / 1.5) : Math.min(15, 2 + Math.floor((t - 3) / 2.5))
  const elapsed = t - (index < 2 ? index * 1.5 : 3 + (index - 2) * 2.5)
  rect(0, 0, width, 385, gradient(0, 385, '#061526', '#0a1d32f5', '#0d233aec'))
  rect(0, 385, width, 135, gradient(385, 135, '#0d233aec', '#0d233a00'))
  rect(
    0,
    1400,
    width,
    520,
    gradient(1400, 212, '#07152400', '#071524de', '#071524'),
  )
  label(title, 540, 183, 38, ice)
  line(103, 242, 495, 242, '#80acbb77')
  line(585, 242, 977, 242, '#80acbb77')
  path('M514 242 l26 -9 26 9 -26 9Z', gold)
  const u = index === 0 ? 1 : ease(elapsed / 0.22)
  const caption = t >= 38 ? '古代地龙' : captions[index]
  layer(0.6 + 0.4 * u, () => {
    label(
      caption,
      540,
      355 + 24 * (1 - u),
      100,
      index === 0 ? ivory : gold,
      874,
    )
  })
  if (t < 3) {
    label('零下十度没空调，地板却热得能光脚站？', 540, 1536, 49, ivory, 890)
  } else if (t >= 33.5) {
    layer(ease((t - 33.5) / 0.4), () => {
      label('灶→烟道→地砖→烟囱', 540, 1511, 66, gold)
      label('剖面示意，非复原图', 540, 1610, 34, ice)
      line(135, 1007, 135, 1055, gold, 3)
      label('灶', 135, 974, 38)
      label('烟囱', 922, 547, 36)
      rect(465, 960, 140, 58, ink)
      label('地砖', 535, 986, 36)
      rect(458, 1233, 154, 58, ink)
      label('烟道', 535, 1259, 36)
    })
  } else {
    const phases = [
      '室内明火',
      '地下供暖',
      '墙外生火',
      '热烟入道',
      '曲折烟道',
      '室外排烟',
      '砖石蓄热',
      '地面散热',
      '地龙剖面',
      '北方宅院',
      '现代水暖',
      '向上散热',
    ]
    label(phases[index - 2], 540, 1535, 43, ice)
    line(190, 1537, 385, 1537, '#6595a9', 3)
    line(695, 1537, 890, 1537, '#6595a9', 3)
    line(190, 1537, 190 + 195 * (elapsed / 2.5), 1537, gold, 4)
  }
}
function frame(time) {
  rect(0, 0, width, height, ink)
  const t = Math.min(38, time)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  scene(t)
  overlay(t)
}
if (process.argv.length > 2) {
  for (const seconds of process.argv.slice(2)) {
    frame(Number(seconds))
    writeFileSync('frame-' + seconds + '.png', canvas.toBuffer('image/png'))
  }
} else {
  const encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      '1080x1920',
      '-r',
      String(fps),
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-metadata',
      'title=' + title,
      'dilong.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const result = once(encoder, 'close')
  for (let i = 0; i < 40 * fps; i++) {
    frame(i / fps)
    if (!encoder.stdin.write(canvas.data())) await once(encoder.stdin, 'drain')
  }
  encoder.stdin.end()
  if ((await result)[0] !== 0) throw Error('FFmpeg failed')
}
