import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
const url = process.env.REVIEW_URL || 'http://127.0.0.1:4173/'
const copy = JSON.parse(readFileSync('src/content.json', 'utf8'))
const site = 'https://victorsylva.vercel.app'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  const staticPage = await b.newPage({ javaScriptEnabled: false })
  const get = async (path) => {
    const result = await staticPage.request.get(new URL(path, url).href)
    assert.equal(result.status(), 200, path)
    return result.text()
  }
  const sitemap = await get('/sitemap.xml')
  assert.match(await get('/robots.txt'), /sitemap\.xml/)
  for (const item of [null, ...copy.stories]) {
    const path = item ? '/stories/' + item.id + '/' : '/'
    const response = await staticPage.goto(new URL(path, url).href)
    assert.equal(response.status(), 200)
    assert.equal(await staticPage.getAttribute('link[rel=canonical]', 'href'), site + path)
    assert.ok(sitemap.includes('<loc>' + site + path + '</loc>'))
    assert.ok((await staticPage.title()).includes(item?.title ?? copy.name))
    assert.equal(await staticPage.locator('h1').count(), 1)
    assert.equal(await staticPage.textContent('h1').then((t) => t.trim()), item?.title ?? copy.name)
    assert.match(
      await staticPage.getAttribute('meta[name=robots]', 'content'),
      /max-image-preview:large/,
    )
    assert.equal(
      JSON.parse(await staticPage.textContent('script[type="application/ld+json"]')).isPartOf.url,
      site + '/',
    )
    assert.equal(
      JSON.parse(await staticPage.textContent('script[type="application/ld+json"]'))['@type'],
      item ? 'Article' : 'ProfilePage',
    )
    if (item) assert.ok((await staticPage.innerText('article')).includes(item.body[0]))
    else assert.equal(await staticPage.locator('.list a:visible').count(), 7)
  }
  console.log('Static HTML, canonical, structured data and sitemap passed for all 8 pages')
  await staticPage.close()
  const p = await b.newPage()
  p.setDefaultTimeout(15000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  const shot = async (name) => {
    const path = 'review/' + name
    const data = await p.screenshot({ path: path + '.png' })
    await sharp(data)
      .resize({ width: 900, withoutEnlargement: true })
      .png()
      .toFile(path + '-sm.png')
  }
  const download = async (locator) => {
    const [pdf] = await Promise.all([p.waitForEvent('download'), p.click(locator)])
    assert.equal(pdf.suggestedFilename(), copy.cvUrl.slice(1))
    const bytes = readFileSync(await pdf.path())
    assert.ok(bytes.equals(readFileSync('public' + copy.cvUrl)))
    console.log(locator, bytes.length, 'CV matches')
  }
  await p.goto(url)
  await p.waitForSelector('.live')
  await p.waitForTimeout(1600)
  await download('nav .cv')
  async function checkHeader(scrolled) {
    await p.evaluate((pastTop) => window.scrollTo(0, pastTop ? innerHeight : 0), scrolled)
    await p.waitForFunction(
      (pastTop) => document.body.classList.contains('floating') === pastTop,
      scrolled,
    )
    const dims = await p.evaluate(() => {
      const header = document.querySelector('header').getBoundingClientRect()
      const buttons = Array.from(document.querySelectorAll('header a,header button'))
        .filter((el) => !el.closest('#switch') || document.body.classList.contains('floating'))
        .map((el) => el.getBoundingClientRect())
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        tall: buttons.some((r) => r.height > 48),
        overlap: buttons.some((r, i) => i && buttons[i - 1].right > r.left + 1),
        visible: buttons.every(
          (r) => r.left >= 0 && r.right <= header.right && r.bottom <= header.bottom,
        ),
      }
    })
    assert.deepEqual(dims, { overflow: 0, tall: false, overlap: false, visible: true })
  }
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [412, 915],
    [461, 844],
    [521, 844],
    [844, 390],
    [820, 1180],
    [951, 900],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(300)
    console.log('Checking navigation at', width)
    await checkHeader(false)
    await p.waitForTimeout(500)
    await shot('nav' + width)
    await checkHeader(true)
    await p.waitForTimeout(450)
    await shot('scrolled' + width)
  }
  await p.goto(url + 'stories/90-days/')
  await p.waitForSelector('article:visible .wheel')
  assert.equal(await p.innerText('article:visible .headline h1'), copy.stories[5].title)
  await p.waitForFunction(() => document.querySelector('.planPortrait img').naturalWidth > 0)
  await p.waitForTimeout(600)
  await shot('blue')
  await download('#reader .cv')
  await p.click('.wheel')
  assert.equal(await p.getAttribute('[data-day="1"]', 'aria-pressed'), 'true')
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.getAttribute('[data-day="2"]', 'aria-pressed'), 'true')
  await p.click('[data-day="0"]')
  await p.waitForTimeout(530)
  const rect = await p.locator('.wheel').boundingBox()
  await p.mouse.move(rect.x + rect.width * 0.4, rect.y + rect.height / 2)
  await p.mouse.down()
  await p.mouse.move(rect.x + rect.width * 0.4 + 85, rect.y + rect.height / 2, { steps: 8 })
  await p.mouse.up()
  assert.equal(await p.getAttribute('[data-day="2"]', 'aria-pressed'), 'true')
  await p.click('#reader .mode')
  assert.ok(await p.isVisible('article:visible .printPhoto img'))
  await p.click('#reader .mode')
  await p.click('#reader .close')
  await p.waitForSelector('#reader', { state: 'hidden' })
  await p.waitForSelector('.live')
  await p.click('#next')
  assert.match(await p.innerText('.count'), /07 \/ 07/)
  await p.click('#prev')
  assert.match(await p.innerText('.count'), /06 \/ 07/)
  await p.click('#inspect')
  await p.keyboard.press('ArrowLeft')
  await p.click('#exit')
  await p.click('[data-select="0"]')
  await p.evaluate(() => scrollTo(0, innerHeight * 0.47))
  await p.waitForTimeout(540)
  await shot('quote')
  await p.click('.quote a')
  await p.waitForSelector('#reader[open]')
  assert.equal(await p.innerText('article:visible .headline h1'), 'Who built this?')
  await p.click('#reader a[href="/#contact"]')
  await p.waitForFunction(() => scrollY + innerHeight >= document.body.scrollHeight - 3)
  await p.click('.end a')
  await p.waitForFunction(() => scrollY === 0)
  assert.deepEqual(errors, [])
  console.log('Navigation, dial, inspection, quote, contact and return passed')
} finally {
  await b.close()
}
