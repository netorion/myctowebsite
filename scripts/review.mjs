import { chromium } from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const phone = process.argv.includes('phone'),
  width = phone ? 390 : 1440,
  height = phone ? 844 : 900
const url = process.env.REVIEW_URL || 'http://127.0.0.1:5174/'
const p = await b.newPage({
  viewport: { width, height },
  isMobile: phone,
  hasTouch: phone,
})
p.setDefaultTimeout(16000)
const wait = (t) => p.waitForTimeout(t)
const errors = []
p.on('pageerror', (e) => {
  errors.push(e)
  console.log(e)
})
p.on('console', (m) => {
  if (['warning', 'error', 'info'].includes(m.type())) console.log(m.text().slice(0, 310))
})
async function shot(name) {
  await wait(550)
  const file = 'review/' + (phone ? 'm-' : '') + name
  const data = await p.screenshot({ path: file + '.png' })
  await sharp(data)
    .resize({ width: Math.min(900, width) })
    .png()
    .toFile(file + '-sm.png')
}
try {
  await p.goto(url)
  await p.waitForSelector('.live')
  await wait(1500)
  await shot('home')
  await p.click('.sound')
  await p.waitForSelector('.sound[aria-pressed="true"]')
  await p.click('.sound')
  await p.waitForSelector('.sound[aria-pressed="false"]')
  await p.click('.actions a')
  await p.waitForFunction(() => Math.abs(window.scrollY - innerHeight) < 3)
  await shot('archive')
  await p.focus('#drag')
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.textContent('.count'), '02 / 07')
  await p.keyboard.press('ArrowLeft')
  await p.click('#inspect')
  const area = await p.locator('#drag').boundingBox()
  await p.mouse.move(width * 0.38, area.y + area.height * 0.5)
  await p.mouse.down()
  await p.mouse.move(width * 0.65, area.y + area.height * 0.58, { steps: 7 })
  await p.mouse.up()
  await p.click('#flip')
  await p.click('#light')
  await wait(600)
  await shot('night')
  await p.click('#light')
  await p.keyboard.press('Escape')
  await wait(600)
  console.log('inspected')
  await p.click('#open')
  await p.waitForSelector('#reader[open]')
  for (let i = 0; i < 7; i++) {
    if (i) await p.click('article:visible .after a')
    console.log('open', i, p.url())
    if (i < 4) await p.waitForSelector('article:visible canvas')
    await shot('story' + (i + 1))
    if (i === 0) {
      await p.focus('input.compare')
      await p.keyboard.press('Home')
      await p.keyboard.press('End')
      assert.equal(await p.inputValue('.compare'), '100')
      await p.keyboard.press('Home')
      assert.equal(await p.inputValue('.compare'), '0')
    }
    if (i === 1) {
      const corridor = await p.locator('.scene1').boundingBox()
      await p.mouse.move(width * 0.8, corridor.y + corridor.height * 0.58, {
        steps: 5,
      })
      await p.click('#demo')
      assert.equal(await p.textContent('#chat'), 'WhatsApp')
      await p.waitForTimeout(540)
      await p.click('#demo')
      assert.equal(await p.textContent('#chat'), 'In-app chat')
    }
    if (i === 2) {
      await p.focus('.route input')
      await p.keyboard.press('End')
      assert.match(await p.textContent('output'), /Four/)
    }
    if (i === 3) {
      await p.click('#pull')
      assert.match(await p.textContent('#time'), /Under/)
      await shot('receipt')
      await p.click('#pull')
      assert.match(await p.textContent('#time'), /Several hours/)
      const receipt = await p.locator('.scene3').boundingBox()
      await p.mouse.move(width * 0.57, receipt.y + receipt.height * 0.38)
      await p.mouse.down()
      await p.mouse.move(width * 0.57, receipt.y + receipt.height * 0.61, {
        steps: 5,
      })
      await p.mouse.up()
      assert.match(await p.textContent('#time'), /Under 30 minutes/)
    }
    if (i === 4) {
      for (const target of ['5-1', '5-7', '5-10']) {
        await p.click('[data-target="' + target + '"]')
        await p.waitForFunction((key) => {
          const reader = document.getElementById('reader')
          const bar = reader.querySelector('.bar').getBoundingClientRect()
          const heading = document.getElementById('p' + key).getBoundingClientRect()
          const atBottom = reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 2
          return (
            heading.top >= bar.bottom && heading.bottom <= innerHeight && (heading.top < 200 || atBottom)
          )
        }, target)
        await wait(350)
      }
    }
    if (i === 5) {
      for (const n of [1, 2, 3]) {
        await p.click('[data-day="' + n + '"]')
        assert.equal(await p.textContent('.phaseCopy'), await p.textContent('#p6-' + (4 + n * 3)))
      }
      await p.click('#readPhase')
      await wait(900)
    }
  }
  await p.keyboard.press('Escape')
  await wait(950)
  console.log('returned', await p.evaluate(() => [scrollY, document.activeElement.id]))
  await p.goForward()
  await p.waitForSelector('#reader[open]')
  await p.goBack()
  await wait(900)
  await p.click('#switch button')
  await p.waitForSelector('.reading')
  await shot('reading')
  await p.click('.row a')
  await p.waitForSelector('#reader[open]')
  await p.click('#reader .mode')
  await wait(500)
  await p.click('#reader .close')
  await wait(800)
  await p.click('#index')
  await shot('menu')
  await p.click('#menu a[href="#role"]')
  await wait(1250)
  await shot('role')
  await p.click('nav a[href="#contact"]')
  await wait(1000)
  await shot('contact')
  assert.equal(await p.getAttribute('footer .hot', 'href'), 'mailto:victorsylva@gmail.com')
  assert.equal(
    await p.getAttribute('footer [target]', 'href'),
    'https://www.linkedin.com/in/victorsylva/',
  )
  for (const section of ['lead', 'about']) {
    await p.evaluate((sel) => document.getElementById(sel).scrollIntoView(), section)
    await shot(section)
  }
  await p.goto(url + '#palm-tourism')
  await p.reload()
  await p.waitForSelector('.scene2 canvas')
  await p.keyboard.press('Escape')
  await wait(800)
  console.log('deep link returned', await p.evaluate(() => scrollY))
  assert.equal(errors.length, 0)
  console.log('passed')
} catch (e) {
  console.log(e)
  await shot('failure')
  process.exitCode = 1
} finally {
  await b.close()
}
