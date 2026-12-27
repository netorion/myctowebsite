import { chromium } from 'playwright-core'
import sharp from 'sharp'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
for (const [width, height, filename] of [
  [1440, 900, 'disk'],
  [390, 844, 'disk-phone'],
]) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  await p.addInitScript(() => {
    localStorage.seen = '1'
    // Export needs a readable WebGL buffer on the document canvas.
    Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', {
      value: undefined,
    })
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (id, attrs) {
      return get.call(this, id, { ...attrs, preserveDrawingBuffer: true })
    }
  })
  await p.goto('http://127.0.0.1:5174/')
  await p.waitForSelector('.live')
  await p.waitForTimeout(1200)
  const { data, ratio, left, top, w } = await p.evaluate(() => {
    const c = document.querySelector('canvas'),
      r = document.querySelector('.still')
    r.style.display = 'block'
    const rect = r.getBoundingClientRect()
    return {
      data: c.toDataURL(),
      ratio: c.width / innerWidth,
      left: rect.left,
      top: parseFloat(getComputedStyle(r).top),
      w: rect.width,
    }
  })
  const src = sharp(Buffer.from(data.split(',')[1], 'base64'))
  const size = Math.round(w * ratio)
  const { width: sw, height: sh } = await src.metadata()
  const x = Math.round(left * ratio),
    y = Math.round(top * ratio - size * 0.5)
  const slices = {
    left: Math.max(0, x),
    top: Math.max(0, y),
    width: Math.min(sw, x + size) - Math.max(0, x),
    height: Math.min(sh, y + size) - Math.max(0, y),
  }
  await src
    .extract(slices)
    .extend({
      top: Math.max(0, -y),
      bottom: Math.max(0, y + size - sh),
      left: Math.max(0, -x),
      right: Math.max(0, x + size - sw),
      background: '#00000000',
    })
    .webp({ quality: 95 })
    .toFile('public/' + filename + '.webp')
  await p.close()
}
await browser.close()
await sharp('public/disk.webp').resize(700).webp({ quality: 95 }).toFile('public/disk700.webp')
