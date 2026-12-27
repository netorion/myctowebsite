import { gsap } from 'gsap'

export type View = { index: number; amount: number; side: number; up: number }

// DOM events and accessible text stay in the document, even when WebGL draws in a worker.
export function controls(index: number, root: HTMLElement, wake: () => void) {
  const abort = new AbortController()
  const options = { signal: abort.signal }
  const view: View = { index, amount: 0, side: 0, up: 0 }
  const transition = (amount: number) => {
    gsap.to(view, { amount, duration: 0.46, ease: 'power2.inOut', overwrite: true, onUpdate: wake })
  }
  if (index === 0 || index === 2) {
    const range = root.querySelector('input')!
    const update = () => {
      view.amount = +range.value / 100
      if (index === 0) root.querySelector<HTMLElement>('.split')!.style.left = range.value + '%'
      else
        root.querySelector('output')!.textContent =
          view.amount < 0.5
            ? 'AED 3 million+ in annual bookings'
            : 'Four paying businesses within six months'
      wake()
    }
    range.addEventListener('input', update, options)
    update()
  } else if (index === 1) {
    const demo = root.querySelector('button')!
    view.amount = Number(demo.getAttribute('aria-pressed') === 'true')
    demo.addEventListener(
      'click',
      () => {
        const active = demo.getAttribute('aria-pressed') !== 'true'
        demo.setAttribute('aria-pressed', String(active))
        root.querySelector('strong')!.textContent = active ? 'WhatsApp' : 'In-app chat'
        demo.firstChild!.textContent = active ? 'During the demo ' : 'After the demo '
        transition(Number(active))
      },
      options,
    )
    root.addEventListener(
      'pointermove',
      (event) => {
        const rect = root.getBoundingClientRect()
        view.side = (event.clientX - rect.left) / rect.width - 0.5
        view.up = (event.clientY - rect.top) / rect.height - 0.5
        wake()
      },
      options,
    )
  } else {
    const pull = root.querySelector('button')!
    let start: number | undefined
    let open = false
    const update = (next: boolean) => {
      open = next
      root.querySelector('strong')!.textContent = open ? 'Under 30 minutes' : 'Several hours'
      pull.firstChild!.textContent = open ? 'Reset receipt ' : 'Pull receipt '
      if (view.amount !== Number(open)) transition(Number(open))
    }
    update(false)
    pull.addEventListener('click', () => update(!open), options)
    root.addEventListener(
      'pointerdown',
      (event) => {
        if ((event.target as Element).closest('button')) return
        root.setPointerCapture(event.pointerId)
        start = event.clientY
      },
      options,
    )
    root.addEventListener(
      'pointercancel',
      () => {
        start = undefined
      },
      options,
    )
    root.addEventListener(
      'pointerup',
      (event) => {
        if (start !== undefined && Math.abs(event.clientY - start) > 20) update(event.clientY > start)
        start = undefined
      },
      options,
    )
  }
  return {
    view,
    dispose() {
      gsap.killTweensOf(view)
      abort.abort()
    },
  }
}
