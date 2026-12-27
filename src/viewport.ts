import type { State, Request, Reply, Setup } from './stage'
import type { View } from './controls'

type Render = ReturnType<typeof import('./stage').createStage>
type Input = Exclude<Request, { type: 'init' }>

async function connect(canvas: HTMLCanvasElement, setup: Setup, receive: (reply: Reply) => void) {
  if (
    typeof Worker !== 'undefined' &&
    canvas.transferControlToOffscreen &&
    typeof OffscreenCanvas !== 'undefined'
  ) {
    let worker: Worker | undefined
    try {
      const thread = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' })
      worker = thread
      const surface = canvas.transferControlToOffscreen()
      await new Promise<void>((resolve, reject) => {
        thread.onerror = reject
        thread.onmessage = (event: MessageEvent<Reply>) => {
          if (event.data.type === 'ready') resolve()
          else reject(new Error('Offscreen WebGL unavailable'))
        }
        const init: Request = { type: 'init', canvas: surface, setup }
        thread.postMessage(init, [surface])
      })
      thread.onmessage = (event: MessageEvent<Reply>) => receive(event.data)
      thread.onerror = () => receive({ type: 'lost' })
      return {
        canvas,
        send: (input: Input) => thread.postMessage(input),
        dispose: () => thread.terminate(),
      }
    } catch (error) {
      worker?.terminate()
      // Transferring is permanent. Retry with an unclaimed canvas in this document.
      const replacement = canvas.cloneNode(false) as HTMLCanvasElement
      canvas.replaceWith(replacement)
      canvas = replacement
      console.info('Using in-page rendering.', error)
    }
  }

  const [mod] = await Promise.all([
    import('./stage'),
    document.fonts.load('600 68px Caveat'),
    document.fonts.load('12px "IBM Plex Mono"'),
    document.fonts.ready,
  ])
  const renderer: Render = mod.createStage(canvas, setup)
  const lost = () => receive({ type: 'lost' })
  canvas.addEventListener('webglcontextlost', lost)
  return {
    canvas,
    send(input: Input) {
      switch (input.type) {
        case 'draw':
          receive(renderer.draw(input.frame))
          break
        case 'hit':
          receive({ type: 'hit', index: renderer.hit(input.x, input.y), id: input.id })
          break
        case 'release':
          renderer.release()
      }
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      renderer.dispose()
    },
  }
}

export async function viewport(
  element: HTMLCanvasElement,
  state: State,
  names: string[],
  firstFrame: () => void,
  lost: () => void,
) {
  let paused = false,
    visible = true,
    pending = false,
    requested = false,
    frame = 0
  let width = 0,
    height = 0,
    scene: View | undefined
  let first = true,
    hitId = 0,
    onHit: ((index: number) => void) | undefined
  let revision = 0,
    drawing = 0
  const ratio = Math.min(devicePixelRatio, navigator.hardwareConcurrency <= 4 ? 1.1 : 1.7)
  const { canvas, send, dispose } = await connect(element, { ratio, names }, (reply) => {
    if (reply.type === 'lost') return lost()
    if (reply.type === 'hit') {
      if (reply.id === hitId && !paused) onHit?.(reply.index)
      return
    }
    if (reply.type !== 'drawn') return
    pending = false
    if (!paused && drawing === revision) {
      canvas.classList.remove('reframing')
      canvas.style.transformOrigin = reply.origin
      canvas.style.transform = reply.transform
      canvas.style.opacity = reply.opacity
      if (first) {
        first = false
        document.body.classList.add('live')
        firstFrame()
      }
    }
    if (reply.again || requested) wake()
  })

  // Keep at most one frame in flight. Fast input replaces old poses instead of queuing them.
  function wake() {
    requested = true
    if (!frame && !pending && !paused && visible && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function measure() {
    if (width && height && width > height !== canvas.clientWidth > canvas.clientHeight) {
      // Don't stretch a portrait frame across the screen during a device rotation.
      ++revision
      canvas.classList.add('reframing')
    }
    width = canvas.clientWidth
    height = canvas.clientHeight
    wake()
  }
  function draw(time: number) {
    frame = 0
    if (paused || !visible || document.hidden || !width || !height) return
    pending = true
    requested = false
    drawing = revision
    // Copy only scalar values. GSAP adds its own circular metadata to animated objects.
    const { active, p, opening, inspect, dark, yaw, pitch, x, y, intro, drag } = state
    const view = scene && { index: scene.index, amount: scene.amount, side: scene.side, up: scene.up }
    try {
      send({
        type: 'draw',
        frame: {
          time,
          width,
          height,
          view,
          state: { active, p, opening, inspect, dark, yaw, pitch, x, y, intro, drag },
        },
      })
    } catch {
      lost()
    }
  }
  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  })
  observer.observe(canvas)
  document.addEventListener('visibilitychange', wake)
  measure()
  return {
    canvas,
    wake,
    pause(value: boolean) {
      paused = value
      if (!value) measure()
    },
    hit(x: number, y: number, callback: (index: number) => void) {
      const b = canvas.getBoundingClientRect()
      onHit = callback
      send({
        type: 'hit',
        x: ((x - b.left) / b.width) * 2 - 1,
        y: 1 - ((y - b.top) / b.height) * 2,
        id: ++hitId,
      })
    },
    show(next?: View) {
      ++revision
      ++hitId
      if (scene) send({ type: 'release' })
      scene = next
      canvas.style.transform = ''
      canvas.style.opacity = '0'
      measure()
    },
    dispose() {
      paused = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
      dispose()
    },
  }
}
