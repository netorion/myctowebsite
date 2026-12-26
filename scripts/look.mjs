import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('review', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const sizes = {
  desktop: [1440, 900],
  phone: [390, 844],
  tablet: [820, 1180],
  laptop: [1366, 768],
  small: [360, 640],
}
for (const mode of process.argv.slice(2)) {
  const [width, height] = sizes[mode] || sizes.desktop
  const p = await b.newPage({
    viewport: { width, height },
    isMobile: width < 900,
    hasTouch: width < 900,
  })
  p.on('pageerror', (e) => console.log(e))
  p.on('console', (m) => {
    if (['warning', 'error', 'info'].includes(m.type())) console.log(m.text().slice(0, 440))
  })
  await p.addInitScript(() => (localStorage.seen = '1'))
  await p.goto('http://127.0.0.1:5174')
  await p.waitForSelector('.live,.reading', { timeout: 13000 })
  await p.waitForTimeout(900)
  const shot = async (name) => {
    const data = await p.screenshot({ path: 'review/' + name + '.png' })
    await sharp(data)
      .resize({ width: Math.min(1000, width) })
      .png()
      .toFile('review/' + name + '-sm.png')
  }
  console.log(
    mode,
    await p.evaluate(() => [
      document.body.className,
      ...['h1', '.intro', '.pin', '.archive', 'canvas'].map((sel) => {
        const r = document.querySelector(sel).getBoundingClientRect()
        return [sel, r.y, r.height]
      }),
    ]),
  )
  await shot(mode)
  if (mode === 'desktop' || mode === 'phone' || mode === 'tablet') {
    await p.evaluate(() => window.scrollTo(0, innerHeight))
    await p.waitForTimeout(1300)
    await shot(mode + '-archive')
  }
  await p.close()
}
await b.close()
