import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const url = process.env.REVIEW_URL || 'http://127.0.0.1:5174/'
try {
  for (const mode of ['reduced', 'blocked', 'in-page', 'touch']) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
    })
    p.setDefaultTimeout(15000)
    if (mode === 'in-page' || mode === 'blocked') {
      await p.addInitScript(() => {
        Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
          value: undefined,
        })
      })
    }
    if (mode === 'blocked')
      await p.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (id, ...args) {
          return id.startsWith('webgl') ? null : get.call(this, id, ...args)
        }
      })
    await p.goto(url)
    if (mode === 'reduced' || mode === 'blocked') {
      await p.waitForSelector('.reading')
      await p.screenshot({ path: 'review/' + mode + '.png' })
      await p.tap('.actions a')
      await p.tap('.row:nth-of-type(3) a')
      await p.waitForSelector('article:visible')
      assert.match(await p.innerText('article:visible'), /AED 3 million/)
      await p.tap('#reader .close')
      await p.waitForSelector('#reader', { state: 'hidden' })
      console.log(mode, 'reading and opening passed')
    } else {
      await p.waitForSelector('.live')
      assert.equal(p.workers().length, mode === 'touch' ? 1 : 0)
      await p.tap('.actions a')
      await p.waitForFunction(() => Math.abs(scrollY - innerHeight) < 3)
      const session = await p.context().newCDPSession(p)
      for (const [type, x] of [
        ['touchStart', 280],
        ['touchMove', 220],
        ['touchMove', 163],
        ['touchEnd', 135],
      ])
        await session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y: 275 }],
        })
      await p.waitForTimeout(650)
      assert.equal(await p.textContent('.count'), '02 / 07')
      await p.touchscreen.tap(192, 265)
      await p.waitForSelector('.scene1 canvas')
      await p.tap('#demo')
      await p.tap('#reader .close')
      await p.waitForTimeout(900)
      await p.tap('.list a[href="/stories/palm-tourism/"]')
      await p.waitForSelector('.scene2 canvas')
      await p.waitForTimeout(750)
      await p.screenshot({ path: 'review/route.png' })
      console.log(mode, 'swipe, tap and scene passed')
    }
    await p.close()
  }
} finally {
  await b.close()
}
