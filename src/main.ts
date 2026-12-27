import './base.css'
import './reader.css'
import './responsive.css'
import './plan.css'
import './navigation.css'
import { metadata, storyPath } from './metadata'
import { gsap } from 'gsap'
import { viewport } from './viewport'
import { controls } from './controls'
import copy from './content.json'
import { dialogs, page, num } from './page'
import type { State } from './stage'
import { layout } from './layout'
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!
const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector))
if (!$('#app header')) $('#app').innerHTML = page()
$('#app').insertAdjacentHTML('beforeend', dialogs())
function updateHead(index: number) {
  const { title, url, tags, schema } = metadata(index)
  document.title = title
  $<HTMLLinkElement>('link[rel=canonical]').href = url
  for (const [name, value] of Object.entries(tags)) {
    const el = $<HTMLMetaElement>(`meta[name="${name}"],meta[property="${name}"]`)
    if (el) el.content = value
  }
  $('script[type="application/ld+json"]').textContent = JSON.stringify(schema)
}
const { stories } = copy,
  body = document.body,
  canvas = $<HTMLCanvasElement>('canvas')
const menu = $<HTMLDialogElement>('#menu'),
  reader = $<HTMLDialogElement>('#reader'),
  work = $('#work'),
  drag = $('#drag'),
  pin = $('.pin')
let stage: Awaited<ReturnType<typeof viewport>> | undefined
let loading = false,
  failed = false,
  reading = matchMedia('(prefers-reduced-motion: reduce)').matches,
  first = true
try {
  reading = localStorage.edition ? localStorage.edition === 'read' : reading
  first = !localStorage.seen
} catch {}
const s: State = {
  active: 0,
  p: 0,
  opening: 0,
  inspect: false,
  dark: false,
  yaw: 0,
  pitch: 0,
  x: 0,
  y: 0,
  intro: 0,
  drag: 0,
}
const wake = () => stage?.wake()
let audio: AudioContext | undefined,
  enabled = false
if (!window.AudioContext) $('.sound').hidden = true
$('.sound').onclick = async () => {
  try {
    audio ??= new AudioContext()
    enabled = !enabled
    if (enabled) {
      await audio.resume()
      click()
    } else await audio.suspend()
    $('.sound').setAttribute('aria-pressed', String(enabled))
    $('.sound span').textContent = $('.sound').title = enabled ? 'Sound on' : 'Sound off'
  } catch {
    $('.sound').hidden = true
  }
}
function click(type = 0) {
  if (!audio || !enabled) return
  const ctx = audio
  for (const [delay, hz, duration] of [
    [0, 1200, 0.034],
    [type === 1 ? 0.106 : 0.037, type === 2 ? 345 : 510, 0.061],
    ...(type === 1 ? [[0, 3100, 0.15]] : []),
  ]) {
    const count = Math.round(ctx.sampleRate * duration),
      buffer = ctx.createBuffer(1, count, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < count; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-5 * i) / count) * 0.08
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    src.buffer = buffer
    src.connect(filter).connect(ctx.destination)
    src.start(ctx.currentTime + delay)
  }
}
let scene: ReturnType<typeof controls> | undefined
function unmount() {
  scene?.dispose()
  scene = undefined
  if (!stage) return
  stage.pause(true)
  $('#layer').append(stage.canvas)
  stage.show()
  if (!reading) stage.pause(false)
}
function mount(i: number) {
  if (!stage || reading) return
  stage.pause(true)
  if (i >= 4) return
  const root = $('.scene' + i)
  root.querySelector('.mount')!.append(stage.canvas)
  scene = controls(i, root, wake)
  stage.show(scene.view)
  stage.pause(false)
}
function shutter(value: number, duration: number) {
  return gsap.to(s, { opening: value, duration, ease: 'power2.inOut', onUpdate: wake })
}
async function display(i: number) {
  const token = ++sequence
  gsap.killTweensOf(s, 'opening')
  if (!reader.open && story < 0) {
    origin = document.activeElement === body ? work : (document.activeElement as HTMLElement)
    returnIndex = scrollY
    manual = !!stage && !reading && Math.abs(scrollY - size()) < size() * 0.25
  }
  const fromArchive = !reader.open && manual && !reading
  const changed = s.active !== i
  story = i
  updateHead(i)
  select(i, true)
  if (fromArchive) {
    body.classList.add('locking')
    click(1)
    if (changed) await new Promise((r) => setTimeout(r, 240))
    if (token !== sequence) return
    await shutter(1, 0.73)
    if (token !== sequence) return
  }
  if (reader.open) unmount()
  all('article').forEach((el, j) => (el.hidden = i !== j))
  reader.setAttribute('aria-label', stories[i].title)
  if (!reader.open) reader.showModal()
  body.classList.remove('locking')
  reader.scrollTop = 0
  $('#reader .close').focus({ preventScroll: true })
  if (!reading) {
    mount(i)
    $('article:not([hidden])').animate(
      [
        { opacity: 0, transform: 'scale(1.04)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: 'ease-out' },
    )
  }
}
async function hide() {
  const token = ++sequence
  gsap.killTweensOf(s, 'opening')
  story = -1
  updateHead(-1)
  unmount()
  reader.close()
  body.classList.remove('locking')
  window.scrollTo(0, returnIndex)
  if (manual && !reading && s.opening > 0) {
    click(2)
    await shutter(0, 0.55)
  } else {
    s.opening = 0
    wake()
  }
  if (token === sequence) origin?.focus({ preventScroll: true })
}
history.scrollRestoration = 'manual'
function currentRoute() {
  const path = location.pathname
  const storyId = stories.find((_, i) => path === storyPath(i) || path + '/' === storyPath(i))?.id
  return location.hash.slice(1) || storyId || ''
}
function route(id: string, initial = false) {
  const i = stories.findIndex((item) => item.id === id)
  if (menu.open) menu.close()
  if (i !== -1) {
    if (initial) {
      goto('work', false)
      origin = work
    }
    display(i)
  } else if (story !== -1) {
    hide()
  } else if (id || !initial) goto(id, !initial)
}
function navigate(id: string) {
  const i = stories.findIndex((st) => st.id === id)
  if (i >= 0) {
    if (story >= 0) history.replaceState(history.state, '', storyPath(i))
    else history.pushState({ via: true }, '', storyPath(i))
  } else {
    if (story !== -1) {
      manual = false
      hide()
      history.replaceState(null, '', '/#' + id)
    } else if (location.hash !== '#' + id) history.pushState(null, '', '/#' + id)
  }
  route(id)
}
function closeReader() {
  if (history.state?.via) history.back()
  else {
    history.replaceState(null, '', '/#work')
    hide()
  }
}
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('a')
  const hash = a?.getAttribute('href')
  if (!hash || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
  const target = stories.find((_, i) => hash === storyPath(i))
  if (target || hash.startsWith('#') || hash.startsWith('/#')) {
    e.preventDefault()
    navigate(target?.id ?? hash.slice(hash.indexOf('#') + 1))
  }
})
reader.addEventListener('cancel', (e) => {
  e.preventDefault()
  closeReader()
})
all('#reader .close').forEach((b) => (b.onclick = closeReader))
addEventListener('popstate', () => route(currentRoute()))
document.addEventListener('keydown', (e) => {
  if (!reader.open && story >= 0 && e.key === 'Escape') closeReader()
})
const jumpTo = (key: string) =>
  $('#p' + key).scrollIntoView({ behavior: reading ? 'instant' : 'smooth', block: 'start' })
all('[data-target]').forEach((b) => (b.onclick = () => jumpTo(b.dataset.target!)))
const keys = [3, 6, 9, 12]
let phase = 0
function turn(n: number) {
  phase = n
  $('.planPortrait').style.setProperty('--crop', String(1 + n * 0.048))
  $('.phaseCopy').textContent = stories[5].body[keys[n] + 1]
  $('.wheel').style.transform = 'rotate(' + (-122 + n * 81) + 'deg)'
  $('.dial h2').textContent = $('#p6-' + keys[n]).textContent!.replace(/^Days [\d–]+\s+/, '')
  all('[data-day]').forEach((el, i) => el.setAttribute('aria-pressed', String(i === phase)))
}
turn(0)
all('[data-day]').forEach(
  (b, i) =>
    (b.onclick = () => {
      turn(i)
      click()
    }),
)
$('#readPhase').onclick = () => jumpTo('6-' + keys[phase])
const wheel = $('.wheel')
let wheelX = 0,
  turned = false
wheel.onclick = (e) => {
  if (!turned || e.detail === 0) {
    turn((phase + 1) % keys.length)
    click()
  }
}
wheel.onkeydown = (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    turn((phase + (e.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length)
    click()
  }
}
wheel.onpointerdown = (e) => {
  wheel.setPointerCapture(e.pointerId)
  wheelX = e.clientX
  turned = false
}
wheel.onpointermove = (e) => {
  if (!wheel.hasPointerCapture(e.pointerId)) return
  const d = e.clientX - wheelX
  if (Math.abs(d) > 36) {
    turn(gsap.utils.clamp(0, 3, phase + Math.sign(d)))
    wheelX = e.clientX
    turned = true
    click()
  }
}
let story = -1,
  origin: HTMLElement | null = null,
  sequence = 0,
  manual = false,
  returnIndex = 0
const size = () => $('#layer').offsetHeight
const archiveTop = () => (reading ? work.offsetTop : size())
const place = (e: HTMLElement) => e.getBoundingClientRect().top + scrollY
function select(i: number, quiet = false) {
  s.active = (i + 7) % 7
  if (!quiet) {
    click()
    $('.controls small').style.opacity = '0'
  }
  $('.count').textContent = num(s.active) + ' / 07'
  $('#open').setAttribute('aria-label', 'Open story — ' + stories[s.active].title)
  all('.row').forEach((row, j) => {
    row.classList.toggle('active', j === s.active)
    row.querySelector('button')!.setAttribute('aria-pressed', String(j === s.active))
  })
  wake()
}
select(0, true)
const chapter = (i: number) => navigate(stories[(i + 7) % 7].id)
all('[data-select]').forEach((b, i) => (b.onclick = () => select(i)))
$('#prev').onclick = () => select(s.active - 1)
$('#next').onclick = () => select(s.active + 1)
$('#open').onclick = () => chapter(s.active)
function inspect(toggle: boolean) {
  if (toggle === s.inspect) return
  s.inspect = toggle
  s.pitch = 0.06
  s.yaw = -0.22
  s.dark = false
  body.classList.toggle('inspecting', toggle)
  body.classList.remove('night')
  $('#light').textContent = 'After dark'
  if (toggle) {
    window.scrollTo(0, size())
    drag.focus({ preventScroll: true })
  } else $('#inspect').focus({ preventScroll: true })
  wake()
}
$('#inspect').onclick = () => inspect(true)
$('#exit').onclick = () => inspect(false)
$('#flip').onclick = () => {
  s.yaw += Math.PI
  wake()
}
$('#light').onclick = () => {
  s.dark = !s.dark
  body.classList.toggle('night', s.dark)
  $('#light').textContent = s.dark ? 'Studio' : 'After dark'
  wake()
}
let held = false,
  startX = 0,
  startY = 0,
  rotation = 0,
  tilt = 0,
  started = 0
drag.onpointerdown = (e) => {
  held = true
  startX = e.clientX
  startY = e.clientY
  started = performance.now()
  rotation = s.yaw
  tilt = s.pitch
  drag.setPointerCapture(e.pointerId)
}
drag.onpointermove = (e) => {
  const rect = drag.getBoundingClientRect()
  s.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  s.y = ((e.clientY - rect.top) / rect.height) * 2 - 1
  if (held) {
    if (s.inspect) {
      s.yaw = rotation + (e.clientX - startX) * 0.013
      s.pitch = Math.max(-1.38, Math.min(1.38, tilt + (e.clientY - startY) * 0.009))
    } else s.drag = gsap.utils.clamp(-1, 1, (e.clientX - startX) / 130)
  }
  wake()
}
drag.onpointerleave = () => {
  s.x = s.y = 0
  wake()
}
drag.onpointercancel = () => {
  held = false
  s.drag = 0
  wake()
}
drag.onpointerup = (e) => {
  if (!held) return
  held = false
  s.drag = 0
  wake()
  if (s.inspect) return
  const d = e.clientX - startX
  if (Math.abs(d) > Math.min(48, 20 + (performance.now() - started) * 0.1)) {
    select(s.active - Math.sign(d))
    return
  }
  if (Math.hypot(d, e.clientY - startY) > 9) return
  stage?.hit(e.clientX, e.clientY, (i) => {
    if (s.inspect || story >= 0 || reading) return
    if (i === s.active) chapter(i)
    else if (i >= 0) select(i)
  })
}
function introDone() {
  first = false
  gsap.killTweensOf(s, 'intro')
  s.intro = 0
  gsap.killTweensOf('.hero h1 span')
  $('.hero h1').style.clipPath = ''
  gsap.set('.hero h1 span', { clearProps: 'clipPath' })
  wake()
  try {
    localStorage.seen = '1'
  } catch {}
}
for (const key of ['keydown', 'wheel', 'pointerdown', 'scroll'])
  addEventListener(key, introDone, { once: true, passive: true })
// Start the name reveal immediately so a slow 3D import cannot hide text already read.
if (first && !reading && !currentRoute() && !scrollY) {
  gsap.fromTo(
    '.hero h1 span',
    { clipPath: 'inset(0 0 65%)' },
    {
      clipPath: 'inset(-5% -8% -5%)',
      stagger: 0.11,
      duration: 0.8,
      ease: 'power3.out',
      clearProps: 'clipPath',
    },
  )
}
function measure() {
  const w = pin.clientWidth,
    h = size()
  const delta = layout(w, h).mobile ? Math.max(0, work.scrollHeight - h) : 0
  const listHeight = work.offsetHeight
  body.style.setProperty('--extra', reading ? '0px' : delta + 'px')
  body.style.setProperty('--listH', listHeight + 'px')
  sync()
}
const reveal = (el: HTMLElement) => (v: number) => {
  el.style.opacity = String(v)
  el.style.visibility = v ? 'visible' : 'hidden'
}
const setHero = reveal($('.hero')),
  setArchive = reveal(work),
  setQuote = reveal($('.quote'))
function sync() {
  const h = size(),
    p = reading ? 0 : gsap.utils.clamp(0, 1, scrollY / h)
  if (s.inspect && Math.abs(scrollY - h) > 4) inspect(false)
  s.p = p
  const frac = (a: number, b: number) => gsap.utils.clamp(0, 1, (p - a) / (b - a))
  const showLayer = scrollY < h + 30 || (p === 1 && $('#layer').getBoundingClientRect().bottom > 0)
  const a = frac(0, 0.33),
    q = Math.min(frac(0.25, 0.39), 1 - frac(0.565, 0.67)),
    b = frac(0.65, 0.97)
  setHero(1 - a)
  setArchive(reading ? 1 : b)
  setQuote(q)
  $('.hero').inert = p > 0.18
  $('.quote').inert = q < 0.5
  work.inert = !reading && p < 0.76
  $('.hero').style.transform = 'translateY(' + -a * 6 + '%)'
  $('.hero h1').style.transform = 'translateX(' + a * 12 + '%) scaleX(.83)'
  body.classList.toggle('floating', scrollY > 4)
  body.classList.toggle('past', scrollY > h * 0.78 || (reading && scrollY > h * 0.9))
  if (showLayer) wake()
}
addEventListener('scroll', sync, { passive: true })
addEventListener('resize', measure)

// The footer is several screens down. Its scroll trigger can wait until it approaches.
const disks = $('.disks')
let fold: import('gsap/ScrollTrigger').ScrollTrigger | undefined
const footerObserver = new IntersectionObserver(async ([entry]) => {
  if (!entry.isIntersecting || reading) return
  footerObserver.disconnect()
  try {
    const { ScrollTrigger } = await import('gsap/ScrollTrigger')
    gsap.registerPlugin(ScrollTrigger)
    fold = ScrollTrigger.create({
      trigger: '#contact',
      start: 'top bottom',
      end: 'bottom bottom',
      onUpdate: (trigger) => disks.style.setProperty('--fold', String(reading ? 1 : trigger.progress)),
    })
  } catch {
    disks.style.setProperty('--fold', '1')
  }
}, { rootMargin: '150% 0px' })

function fallback() {
  failed = true
  reading = true
  stage?.dispose()
  stage = undefined
  body.classList.remove('live')
  applyMode()
}
async function boot() {
  if (reading || stage || loading || failed) return
  loading = true
  try {
    stage = await viewport(
      canvas,
      s,
      stories.map((story) => story.name ?? ''),
      () => {
        if (first && !reading && scrollY === 0 && !currentRoute()) {
          try {
            localStorage.seen = '1'
          } catch {}
          gsap.fromTo(
            s,
            { intro: 1 },
            { intro: 0, duration: 1.38, ease: 'power2.inOut', onUpdate: wake },
          )
        }
      },
      fallback,
    )
    if (reading) stage.pause(true)
    else if (story >= 0) mount(story)
  } catch (err) {
    console.info('Using reading edition.', err)
    fallback()
  } finally {
    loading = false
  }
}
function applyMode() {
  if (s.inspect) inspect(false)
  const prev = work.getBoundingClientRect().top
  const inList = scrollY >= size() * 0.5 && scrollY < place($('#lead'))
  const lower = scrollY >= place($('#lead'))
  const before = place($('#lead'))
  const anchor = all('article:not([hidden]) .prose > *').find(
    (el) => el.getBoundingClientRect().bottom > 90,
  )
  const offset = anchor?.getBoundingClientRect().top
  body.classList.toggle('reading', reading)
  all('.mode').forEach((b) => {
    b.querySelector('span')!.textContent = reading ? 'Explore in 3D' : 'Read without motion'
    b.setAttribute('aria-label', b.querySelector('span')!.textContent!)
    b.title = b.querySelector('span')!.textContent!
    b.hidden = failed
  })
  if (reading) unmount()
  stage?.pause(reading)
  measure()
  if (reading) footerObserver.disconnect()
  else if (!fold) footerObserver.observe($('#contact'))
  fold?.refresh()
  disks.style.setProperty('--fold', String(reading ? 1 : fold?.progress ?? 0))
  if (lower) scrollBy(0, place($('#lead')) - before)
  else if (inList) scrollTo(0, reading ? size() : size() + Math.max(0, -prev))
  if (story >= 0) returnIndex = scrollY
  if (story >= 0 && !reading && stage) mount(story)
  if (anchor && offset !== undefined && reader.scrollTop > 100)
    reader.scrollTop += anchor.getBoundingClientRect().top - offset
  sync()
  if (!reading) requestAnimationFrame(() => void boot())
}
all('.mode').forEach(
  (b) =>
    (b.onclick = () => {
      introDone()
      reading = !reading
      try {
        localStorage.edition = reading ? 'read' : 'explore'
      } catch {}
      applyMode()
    }),
)
$('#index').onclick = () => menu.showModal()
menu.onclick = (e) => {
  if ((e.target as HTMLElement).closest('a,.close')) menu.close()
}
document.addEventListener('keydown', (e) => {
  if (menu.open) return
  if (reader.open) return
  if (s.inspect) {
    if (e.key === 'Escape') inspect(false)
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      s.yaw += e.key === 'ArrowRight' ? 0.45 : -0.45
      wake()
    }
    if (e.key === 'Tab') {
      const items = [drag, ...all('.inspectUI button')]
      if (e.shiftKey && document.activeElement === drag) {
        e.preventDefault()
        items.at(-1)!.focus()
      } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
        e.preventDefault()
        drag.focus()
      }
    }
  } else if (!reading && work.contains(document.activeElement)) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      select(s.active + (e.key === 'ArrowRight' ? 1 : -1))
    }
    if (e.key === 'Enter' && document.activeElement === drag) chapter(s.active)
  }
})
function goto(id: string, smooth = true) {
  const el = document.getElementById(id) || $('#top')
  const to = id === 'work' ? archiveTop() : place(el)
  scrollTo({ top: to, behavior: smooth && !reading ? 'smooth' : 'instant' })
  if (id === 'work') {
    const ready = () => {
      sync()
      work.focus({ preventScroll: true })
    }
    if (reading || Math.abs(to - scrollY) < 2) ready()
    else addEventListener('scrollend', ready, { once: true })
  }
}
applyMode()
route(currentRoute(), true)
document.fonts.ready.then(measure)
