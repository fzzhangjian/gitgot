import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { renameSync, writeFileSync } from 'node:fs'

const title = '苏轼的年终述职'
const captions = [
  [0, '苏轼交年终述职，只写了三个地名。'],
  [3, '考核结果：三次被贬，一次比一次远。'],
  [6, '1080，黄州。乌台诗案后，他没了实权。'],
  [9.3, '他在城东种地，号「东坡居士」。'],
  [12, '1082，他写下《赤壁赋》和《定风波》。'],
  [15.2, '1094，惠州。再贬岭南。'],
  [17.2, '他却写：日啖荔枝三百颗，不辞长作岭南人。'],
  [20.7, '1097，儋州。渡海到海南，讲学授徒。'],
  [23.8, '1100 年遇赦北归。'],
  [25.5, '1101 年，他给自己的画像题了一句：'],
  [28.6, '问汝平生功业，黄州惠州儋州。'],
  [31.6, '述职表上全是贬谪，'],
  [33.4, '他把它们，写成了功业。'],
  [35.5, '你今年最难的一站，是哪？评论区说。'],
]
const width = 1080,
  height = 1920,
  fps = 30
const cardStart = 38.5
const places = [
  { year: '1080', name: '黄州', start: 6, x: 659, y: 974 },
  { year: '1094', name: '惠州', start: 15.2, x: 615, y: 1222 },
  { year: '1097', name: '儋州', start: 20.7, x: 350, y: 1390 },
]
for (const [file, family] of [
  ['song.otf', 'Song'],
  ['brush.ttf', 'Brush'],
]) {
  if (!GlobalFonts.registerFromPath(file, family))
    throw Error('缺少字体 ' + file)
}
const canvas = createCanvas(width, height)
const ctx = canvas.getContext('2d')
const ink = '#222d2a',
  red = '#b0311e',
  muted = '#75644d'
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
function label(value, x, y, size, color = ink, font = 'Song') {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = size + 'px ' + font
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}
function line(path, color, weight = 2) {
  ctx.strokeStyle = color
  ctx.lineWidth = weight
  ctx.stroke(new Path2D(path))
}
function dot(x, y, radius, color) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fillStyle = color
  ctx.fill()
}

// Fixed grain and broken ink edges keep the paper still between frames.
let seed = 1080
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function paperTexture() {
  const sheet = createCanvas(width, height)
  const g = sheet.getContext('2d')
  const pixels = g.createImageData(width, height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (random() - 0.5) * 15
    pixels.data.set([244 + grain, 235 + grain, 213 + grain, 255], i)
  }
  g.putImageData(pixels, 0, 0)
  for (let i = 0; i < 44000; i++) {
    g.fillStyle = random() < 0.5 ? '#85663813' : '#ffffff35'
    g.fillRect(random() * width, random() * height, random() * 8, random() * 2)
  }
  const shade = g.createRadialGradient(540, 900, 380, 540, 900, 1140)
  shade.addColorStop(0, '#97632c00')
  shade.addColorStop(1, '#97632c32')
  g.fillStyle = shade
  g.fillRect(0, 0, width, height)
  return sheet
}

// Layered, eroded ridgelines with a wash that disappears into river mist.
function mountains() {
  const sheet = createCanvas(width, height)
  const g = sheet.getContext('2d')
  for (const side of [1, -1]) {
    g.save()
    if (side < 0) {
      g.translate(width, 0)
      g.scale(-1, 1)
    }
    for (let j = 0; j < 5; j++) {
      const base = 1180 + j * 132 + (side < 0 ? 85 : 0)
      const wash = g.createLinearGradient(0, base - 230, 0, base + 42)
      wash.addColorStop(0, 'rgba(44,68,64,' + (0.19 + j * 0.09) + ')')
      wash.addColorStop(1, '#344d4600')
      g.fillStyle = wash
      let noise = 0
      for (let x = 0; x < 720; x++) {
        noise = 0.94 * noise + (random() - 0.5) * 13
        const peak =
          190 + 52 * Math.sin(x / 45 + j * 14) + 21 * Math.sin(x / 16 + j)
        const top = base - peak * (1 - x / 720) ** 2 + noise
        g.fillRect(x, top, 1, base + 50 - top)
        g.globalAlpha = random() * 0.4
        g.fillRect(x, top, 1, random() * 105)
        g.globalAlpha = 1
      }
    }
    g.restore()
  }
  return sheet
}
function seal(word) {
  const stamp = createCanvas(320, 320)
  const g = stamp.getContext('2d')
  g.fillStyle = red
  g.strokeStyle = red
  g.lineWidth = 9
  g.beginPath()
  g.roundRect(10, 10, 300, 300, 23)
  g.stroke()
  g.beginPath()
  g.roundRect(23, 23, 274, 274, 13)
  g.fill()
  g.globalCompositeOperation = 'destination-out'
  g.font = (word.length === 1 ? 244 : 142) + 'px Brush'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (word.length === 2) g.scale(0.96, 1.65)
  g.fillText(word, word.length === 1 ? 160 : 167, word.length === 1 ? 153 : 93)
  g.resetTransform()
  for (let i = 0; i < 2700; i++) {
    g.globalAlpha = random()
    g.fillRect(random() * 320, random() * 320, random() * 4, random() * 4)
  }
  return stamp
}
const paper = paperTexture(),
  hills = mountains()
const demotion = seal('贬'),
  merit = seal('功业')
function stamp(t, index) {
  const age = t - places[index].start - 0.45
  if (age < 0) return
  const fall = ease(age / 0.32)
  const rebound = Math.sin(Math.PI * clamp((age - 0.32) / 0.19))
  const flip = ease((t - 29.05 - index * 0.32) / 0.68)
  const face = Math.cos(Math.PI * flip)
  const size =
    115 + 95 * (1 - fall) + 7 * rebound + 36 * Math.sin(Math.PI * flip)
  layer(ease(age / 0.14), () => {
    ctx.translate(815, 0)
    ctx.rotate([-0.11, 0.07, -0.06][index] * (2 - fall) + 0.1 * flip)
    const turning = Math.sin(Math.PI * flip)
    ctx.shadowColor = 'rgba(77,35,19,' + 0.42 * turning + ')'
    ctx.shadowBlur = 20 * turning
    ctx.shadowOffsetY = 13 * turning
    ctx.fillStyle = '#842b18'
    const edge = 9 * turning
    ctx.fillRect(-edge / 2, -size * 0.46, edge, size * 0.92)
    ctx.transform(Math.abs(face), 0, 0, 1, edge * face, 0)
    ctx.drawImage(face > 0 ? demotion : merit, -size / 2, -size / 2, size, size)
  })
}
function form(t) {
  label(title, 510, 194, 105, ink, 'Brush')
  ctx.drawImage(sealName, 900, 150, 74, 74)
  line('M96 285H984 M96 293H984', muted, 2)
  label('姓  名', 208, 348, 39, muted)
  label('苏轼', 417, 343, 80, ink, 'Brush')
  line('M96 403H984 M96 403V857H984V403 M380 403V857 M652 403V857', '#806446a0')
  places.forEach(({ year, name, start }, i) => {
    layer(1, () => {
      ctx.translate(0, 479 + i * 151)
      if (i) line('M96 -76H984', '#806446a0')
      layer(ease((t - start) / 0.32), () => {
        label(year, 238, 0, 70)
        label(name, 516, -3, 90, ink, 'Brush')
      })
      stamp(t, i)
    })
  })
}
const sealName = seal('东坡')
const coast =
  'M962 917L939 942L953 955L908 973L928 985L923 1010L891 1020L902 1041L876 1054L857 1094L830 1106L834 1121L800 1138L776 1170L756 1166L726 1198L681 1210L674 1231L643 1235L629 1255L605 1245L583 1268L562 1250L552 1274L531 1268L505 1293L470 1299L454 1320L427 1314L412 1333L416 1356L380 1360L388 1319L366 1313L358 1287L316 1293L294 1282L245 1302L229 1334L186 1356'
const island =
  'M320 1405L340 1377L378 1375L405 1367L438 1385L425 1413L400 1436L367 1450L335 1436Z'
function vignette(t) {
  layer(interval(t, 9.3, 12, 0.4), () => {
    for (let i = 0; i < 3; i++) {
      layer(1, () => {
        ctx.translate(275 + 78 * i, 1175 - 10 * (i % 2))
        ctx.scale(1, ease((t - 9.3 - i * 0.18) / 0.85))
        ctx.fillStyle = '#38554a'
        ctx.fill(
          new Path2D(
            'M0 0Q-6 -65 -40 -75Q-9 -75 0 -30Q-8 -75 13 -108Q4 -65 5 -36Q14 -64 39 -58Q12 -48 4 0Z',
          ),
        )
      })
    }
    line('M203 1202Q304 1165 487 1190M275 1212Q359 1196 443 1209', muted, 4)
  })
  layer(interval(t, 12, 15.2, 0.35), () => {
    label('《赤壁赋》', 349, 1102, 47, ink, 'Brush')
    layer(ease((t - 12.9) / 0.5), () =>
      label('《定风波》', 349, 1170, 47, ink, 'Brush'),
    )
  })
  layer(interval(t, 17.2, 20.7, 0.4), () => {
    ctx.translate(350, 1100)
    ctx.rotate(Math.sin(t * 3) * 0.04)
    line('M-122 -63Q-22 -60 49 16M-28 -31L-44 47M0 -17L7 90', muted, 6)
    ctx.fillStyle = '#335549'
    ctx.fill(
      new Path2D(
        'M-70 -54Q-123 -47 -132 56Q-60 12 -70 -54M-47 -42Q54 -107 139 -41Q74 -25 -47 -42',
      ),
    )
    for (const [x, y] of [
      [52, 36],
      [-43, 51],
      [9, 89],
    ]) {
      dot(x, y, 38, red)
      dot(x - 6, y - 6, 30, '#c8492d')
      for (let i = 0; i < 64; i++) {
        const radius = 4 * Math.sqrt(i)
        dot(
          x + radius * Math.cos(i * 2.4),
          y + radius * Math.sin(i * 2.4),
          2,
          '#f8c98291',
        )
      }
    }
  })
  layer(interval(t, 20.7, 27.2), () => {
    ctx.translate(895 - (t - 20.7) * 17, 1380 + 4 * Math.sin(4 * t))
    ctx.fillStyle = ink
    ctx.fill(
      new Path2D(
        'M-87 -10Q-14 7 85 -8L60 12H-54Z M-8 -104Q-64 -51 -61 -17L-8 -22Z M2 -82L49 -21L2 -20Z',
      ),
    )
    line('M-4 -110V0', ink, 4)
  })
}
function map(t) {
  const wash = ctx.createLinearGradient(0, 900, 0, 1440)
  wash.addColorStop(0, '#76958900')
  wash.addColorStop(0.32, '#7695894d')
  wash.addColorStop(1, '#76958988')
  ctx.fillStyle = wash
  ctx.fill(new Path2D(coast + 'L-20 1410V850Z ' + island))
  line(coast + ' ' + island, '#55695e', 3)
  line(
    'M235 1006Q275 988 320 1010T423 994Q474 976 518 1020T586 986Q600 965 659 988T753 963T838 934L914 963 M385 1210Q439 1194 475 1218T565 1248L576 1258',
    '#f6edd7',
    6,
  )
  for (let i = 0; i < 6; i++) {
    layer(0.4, () => {
      ctx.translate(706 + Math.sin(t + i) * 9, 1300 + i * 18)
      line('M0 0q15 -8 30 0t30 0t30 0t30 0t30 0', '#536c62')
    })
  }
  vignette(t)
  places.forEach(({ x, y, start, name }, i) => {
    const age = t - start
    if (i) {
      const prev = places[i - 1]
      layer(1, () => {
        ctx.beginPath()
        ctx.moveTo(prev.x, prev.y)
        const progress = ease(age / 0.77)
        for (let step = 1; step <= 100 * progress; step++) {
          const p = step / 100
          ctx.lineTo(
            prev.x + (x - prev.x) * p - 44 * Math.sin(Math.PI * p),
            prev.y + (y - prev.y) * p,
          )
        }
        ctx.strokeStyle = red
        ctx.lineWidth = 5
        ctx.stroke()
      })
    }
    layer(ease((age - 0.68) / 0.15), () => {
      const pulse = ((age - 0.68) % 1.6) / 1.6
      layer(0.42 * (1 - pulse), () => dot(x, y, 22 + 46 * pulse, red))
      dot(x, y, 21, '#fff6d8')
      dot(x, y, 15, red)
      label(name, x + 110, y + (i === 1 ? 48 : -6), 60, ink, 'Brush')
    })
  })
}
function verse(t, card) {
  const y = card ? 1105 : 1090
  const size = card ? 124 : 110
  layer(ease((t - 28.6) / 0.33), () =>
    label('问汝平生功业，', 565, y, size, ink, 'Brush'),
  )
  layer(ease((t - 29.85) / 0.42), () =>
    label('黄州惠州儋州', 540, y + 162, size, red, 'Brush'),
  )
  layer(ease((t - 30.25) / 0.45), () => {
    line('M318 1395H480 M600 1395H762', muted)
    ctx.drawImage(sealName, 502, 1357, 76, 76)
  })
}
function subtitle(t) {
  const [, value] = captions.findLast(([start]) => t >= start)
  const size = 46
  ctx.font = size + 'px Song'
  const length = ctx.measureText(value).width
  if (length > 940) throw Error('字幕超宽 ' + value)
  ctx.fillStyle = '#202e2bea'
  ctx.fillRect(0, 1510, width, 153)
  label(value, 540, 1585, size, '#fff6df')
}
function frame(time) {
  const card = time >= cardStart
  const t = Math.min(time, cardStart)
  ctx.drawImage(paper, 0, 0)
  ctx.drawImage(hills, 0, card ? 112 : 0)
  const close = 1 - ease((t - 2.8) / 1.25)
  const emphasis = interval(t, 33.4, 35.5, 0.85)
  const focus = ease((t - 26.9) / 1.55)
  layer(1, () => {
    ctx.translate(540, 500 + close * (240 - 10 * t) + focus * 28)
    ctx.scale(
      1 + 0.065 * close + 0.043 * emphasis,
      1 + 0.065 * close + 0.043 * emphasis,
    )
    ctx.translate(-540, -500)
    form(t)
  })
  layer((1 - close) * (1 - focus), () => map(t))
  verse(t, card)
  if (!card) subtitle(t)
}
if (process.argv.length > 2) {
  for (const seconds of process.argv.slice(2)) {
    frame(Number(seconds))
    writeFileSync('frame-' + seconds + '.png', canvas.toBuffer('image/png'))
  }
} else {
  const temporary = '.render-' + process.pid + '.mp4'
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
      temporary,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const result = once(encoder, 'close')
  for (let i = 0; i < 41 * fps; i++) {
    frame(i / fps)
    if (!encoder.stdin.write(canvas.data())) await once(encoder.stdin, 'drain')
  }
  encoder.stdin.end()
  if ((await result)[0] !== 0) throw Error('FFmpeg failed')
  renameSync(temporary, 'sushi-annual-review.mp4')
}
