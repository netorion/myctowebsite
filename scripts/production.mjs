import { chromium } from 'playwright-core'
import sharp from 'sharp'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const failures = []
try {
  for (const [id, width, height] of [
    ['desktop', 1440, 900],
    ['tablet', 820, 1180],
    ['phone', 390, 844],
    ['landscape', 844, 390],
  ]) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: id !== 'desktop',
      hasTouch: id !== 'desktop',
    })
    p.on('pageerror', (e) => failures.push(e))
    p.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) failures.push(m.text())
    })
    p.on('response', (res) => {
      if (res.status() > 399) failures.push(res.url())
    })
    await p.goto('http://127.0.0.1:4173/')
    await p.waitForSelector('.live', { timeout: 8000 })
    await p.waitForTimeout(1580)
    async function capture(label) {
      const file = 'review/' + label
      const data = await p.screenshot({ path: file + '.png' })
      await sharp(data)
        .resize(Math.min(width, 940))
        .png()
        .toFile(file + '-sm.png')
    }
    await capture(id)
    await p.evaluate(() => scrollTo(0, innerHeight))
    await p.waitForTimeout(870)
    await capture(id + '-archive')
    console.log(
      id,
      await p.evaluate(() => [innerWidth, innerHeight, document.documentElement.scrollWidth]),
    )
    if (id === 'desktop') {
      await p.click('#open')
      await p.waitForSelector('.scene0 canvas')
      await p.waitForTimeout(980)
      await capture('story1')
      await p.keyboard.press('Escape')
      await p.waitForTimeout(800)
      await p.evaluate(() => document.querySelector('footer').scrollIntoView())
      await p.waitForTimeout(570)
      await capture('contact')
    }
    if (id === 'tablet') {
      await p.click('.list a[href="#90-days"]')
      await p.waitForSelector('article:visible .dial')
      await p.click('[data-day="2"]')
      await p.waitForTimeout(560)
      await capture('plan')
    }
    await p.close()
  }
  console.log(failures)
} finally {
  await browser.close()
}
