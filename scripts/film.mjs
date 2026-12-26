import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
mkdirSync('review', { recursive: true })
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await p.addInitScript(() => (localStorage.seen = '1'))
await p.goto('http://127.0.0.1:5174')
await p.waitForSelector('.live')
await p.waitForTimeout(500)
const film = spawn(
  'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    '25',
    '-i',
    '-',
    '-vcodec',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '17',
    '-movflags',
    '+faststart',
    'review/Seven-Diskettes.mp4',
  ],
  { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
)
for (let frame = 0; frame <= 90; frame++) {
  const progress = frame / 90
  const phase = progress * 2
  const ease = (t) => t * t * (3 - 2 * t)
  const fraction = phase < 1 ? 0.47 * ease(phase) : 0.47 + 0.53 * ease(phase - 1)
  await p.evaluate(
    (y) =>
      new Promise((r) => {
        scrollTo(0, y)
        requestAnimationFrame(() => requestAnimationFrame(() => r()))
      }),
    fraction * 800,
  )
  const data = await p.screenshot({ type: 'jpeg', quality: 95 })
  if (frame === 45) await p.screenshot({ path: 'review/transition.png' })
  for (let k = 0; k < ([0, 45, 90].includes(frame) ? 24 : 1); k++)
    if (!film.stdin.write(data)) await once(film.stdin, 'drain')
}
film.stdin.end()
console.log('video exit', await once(film, 'exit'))
await browser.close()
