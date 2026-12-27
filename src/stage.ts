import * as T from 'three'
import { makeDisks, studio } from './model'
import type { Experience } from './worlds'
import { layout } from './layout'

export type State = {
  active: number
  p: number
  opening: number
  inspect: boolean
  dark: boolean
  yaw: number
  pitch: number
  x: number
  y: number
  intro: number
  drag: number
}
export function createStage(canvas: HTMLCanvasElement, s: State, lost: () => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const weak = navigator.hardwareConcurrency <= 4
  renderer.setPixelRatio(Math.min(devicePixelRatio, weak ? 1.1 : 1.7))
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 50, 18000)
  const envs = [studio(), studio(true)]
  scene.environment = envs[0]
  const key = new T.DirectionalLight(0xfff7eb, 2.2),
    rim = new T.DirectionalLight(0xffefe3, 3.1),
    bounce = new T.PointLight(0xff4209, 10)
  key.position.set(-4, 6, 5)
  rim.position.set(3, 1, -2)
  scene.add(key, rim, bounce, new T.HemisphereLight(0xfffaff, 0xbfbfbf, 0.41))
  const disks = makeDisks()
  disks.forEach((d) => scene.add(d.g))
  const ray = new T.Raycaster()
  let world: Experience | undefined,
    w = 0,
    h = 0,
    dirty = true,
    old = -1,
    focus = -1,
    last = 0,
    running = false,
    onscreen = true,
    asleep = false,
    frame = 0,
    night = false
  const mix = T.MathUtils.lerp,
    step = T.MathUtils.smoothstep
  const poses = disks.map(() => Array(7).fill(0))
  function measure() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.position.z = Math.max(w, h) * 1.62
    cam.fov = (360 / Math.PI) * Math.atan((h * 0.5) / cam.position.z)
    cam.updateProjectionMatrix()
    dirty = true
    wake()
  }
  function draw(t: number) {
    running = false
    if (asleep || !onscreen || document.hidden || !w || !h) return
    if (world) {
      world.render(renderer, w, h)
      return
    }
    const dt = Math.min(0.07, (t - last) * 0.001)
    last = t
    const { mobile, x, y, size } = layout(w, h)
    const fade = step(s.p, 0.086, 0.385),
      fan = step(s.p, 0.586, 0.994),
      a = s.active
    const ready = s.p > 0.96
    const selecting = old !== a
    if (selecting || s.inspect !== night) {
      focus = t
      old = a
      night = s.inspect
    }
    const animate = !dirty && ready && s.opening === 0
    const smooth = animate ? 1 - Math.exp(-13 * dt) : 1
    const zoom = step(s.opening, 0.22, 1)
    const scale = 1 + zoom ** 3 * 14
    const dim = s.dark && s.inspect
    scene.environment = envs[+dim]
    scene.environmentIntensity = dim ? 0.52 : 1.22
    key.color.set(dim ? 0x929dff : 0xfff7ee)
    key.intensity = dim ? 1.4 : 2.05
    rim.color.set(dim ? 0xff490b : 0xfff1e3)
    rim.intensity = dim ? 6 : 3.3
    const aw = mobile
      ? Math.min(w * 0.5, h * 0.222, 254)
      : Math.min(w * 0.267, h * (h <= 540 ? 0.372 : 0.436))
    const ax = mobile ? w * 0.5 : w * 0.258,
      ay = mobile ? 70 + Math.min(h * 0.237, 225) : h * 0.48
    const large = Math.min(w * 0.71, h * 0.61)
    let moving = false
    for (let i = 0; i < 7; i++) {
      const { g, tab, slide, shine, glow } = disks[i]
      const j = (i - a + 7) % 7
      const offset = j > 3 ? j - 7 : j
      const n = 6 - i
      const mid = mobile ? Math.min(w * 0.52, h * 0.265) : Math.min(w * 0.254, h * 0.445)
      const travel = (n - 2.8) / 3
      const hero = [
        x + size * (n ? 0.42 + 0.092 * n : 0),
        y - size * n * 0.055,
        size * (n ? 0.885 - 0.045 * n : 1),
        0.16,
        n ? -1.08 - n * 0.048 : -0.39 - Math.sin(s.intro * Math.PI) * 0.24,
        0.22 - n * 0.035,
        -n * size * 0.42,
      ]
      const curve = [
        w * (mobile ? 0.51 : 0.79) + mid * travel * (mobile ? 0.73 : 0.53),
        h * (mobile ? 0.718 : 0.51) + mid * Math.sin(travel * 2) * 0.34,
        mid * (1 - 0.095 * n),
        -0.14 * travel,
        -0.53 - n * 0.184,
        -0.12 + travel * 0.3,
        -mid * n * 0.43,
      ]
      const pull =
        j === 0 && animate ? Math.max(0, Math.sin(Math.min(1, (t - focus) / 410) * Math.PI)) * 0.051 : 0
      const stack = [
        ax + aw * (offset * 0.174 + s.drag * 0.25),
        ay + aw * Math.abs(offset) * 0.055,
        aw * (j ? 0.92 - Math.abs(offset) * 0.075 : 1 + pull),
        0.09 - s.y * 0.095,
        j ? offset * -0.38 : -0.19 + s.x * 0.15 + s.drag * 0.32,
        j ? offset * -0.085 : 0.068 - s.x * 0.042,
        -Math.abs(offset) * aw * 0.75,
      ]
      const inspect = [w / 2, h / 2, large, s.pitch, s.yaw, 0, 0]
      const pose = poses[i]
      for (let k = 0; k < 7; k++) {
        const target = s.inspect
          ? j
            ? k === 1
              ? h * 1.8
              : stack[k]
            : inspect[k]
          : mix(mix(hero[k], curve[k], fade), stack[k], fan)
        const delta = target - pose[k]
        if (Math.abs(delta) > (k >= 3 && k <= 5 ? 0.001 : 0.14)) moving = true
        pose[k] = mix(pose[k], target, smooth)
      }
      const [px, py, width, rx, ry, rz, z] = pose
      g.visible = py < h * 1.65 && (j === 0 || zoom < 0.6)
      if (!g.visible) continue
      const dist = 1 - z / cam.position.z
      g.position.set((px - w * 0.5) * dist, (h * 0.5 - py) * dist, z)
      g.scale.setScalar(width * 0.5 * dist)
      g.rotation.set(rx, ry, rz, 'ZXY')
      slide.position.x = -0.17 - (j === 0 ? step(s.opening, 0, 0.42) * 0.45 : 0)
      shine.visible = i === 6 && s.intro > 0.02
      shine.position.x = -0.57 + (1 - s.intro) * 0.64
      glow.opacity = Math.sin(s.intro * Math.PI) * 0.65
      tab.visible = ready && !j && !s.inspect
    }
    const hero = disks[6].g
    bounce.position.copy(hero.position).add(new T.Vector3(size * 0.53, size * 0.1, -size * 0.08))
    bounce.intensity = size * size * 0.19
    if (zoom) {
      const slot = disks[a].g.localToWorld(new T.Vector3(0.12, 0.66, 0.058)).project(cam)
      canvas.style.transformOrigin = (slot.x + 1) * 50 + '% ' + (1 - slot.y) * 50 + '%'
      canvas.style.transform =
        'translate(' +
        -slot.x * w * zoom * 0.5 +
        'px,' +
        slot.y * h * zoom * 0.5 +
        'px) scale(' +
        scale +
        ')'
      canvas.style.opacity = String(1 - step(zoom, 0.72, 1))
    } else {
      canvas.style.transform = ''
      canvas.style.opacity = ''
    }
    renderer.render(scene, cam)
    document.body.classList.add('live')
    dirty = false
    if (animate && (moving || t - focus < 450)) wake()
  }
  function wake() {
    if (!running && !asleep && onscreen && !document.hidden) {
      running = true
      frame = requestAnimationFrame(draw)
    }
  }
  const resize = new ResizeObserver(measure)
  resize.observe(canvas)
  const observer = new IntersectionObserver(([e]) => {
    onscreen = e.isIntersecting
    wake()
  })
  observer.observe(canvas)
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextlost', lost)
  measure()
  return {
    wake,
    measure,
    pause(v: boolean) {
      asleep = v
      if (!v) measure()
    },
    hit(x: number, y: number) {
      const b = canvas.getBoundingClientRect()
      ray.setFromCamera(
        new T.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2),
        cam,
      )
      const item = ray.intersectObjects(
        disks.map((d) => d.g),
        true,
      )[0]
      if (!item) return -1
      let obj = item.object
      while (obj.parent && obj.parent !== scene) obj = obj.parent
      return Number(obj.name)
    },
    show(next?: Experience) {
      world?.dispose()
      world = next
      renderer.setScissorTest(false)
      renderer.setClearColor(0, 0)
      canvas.style.transform = ''
      canvas.style.opacity = ''
      measure()
    },
    dispose() {
      asleep = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
      canvas.removeEventListener('webglcontextlost', lost)
      world?.dispose()
      renderer.dispose()
    },
  }
}
