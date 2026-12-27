import * as T from 'three'
import { makeDisks, studio } from './model'
import { environment, type Experience } from './worlds'
import type { View } from './controls'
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
export type Setup = { ratio: number; names: string[] }
export type Frame = { state: State; view?: View; width: number; height: number; time: number }
export type Request =
  | { type: 'init'; canvas: OffscreenCanvas; setup: Setup }
  | { type: 'draw'; frame: Frame }
  | { type: 'hit'; x: number; y: number; id: number }
  | { type: 'release' }
export type Reply =
  | { type: 'ready' }
  | { type: 'lost' }
  | { type: 'hit'; index: number; id: number }
  | { type: 'drawn'; again: boolean; transform: string; origin: string; opacity: string }

export function createStage(canvas: HTMLCanvasElement | OffscreenCanvas, setup: Setup) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.setPixelRatio(setup.ratio)
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 50, 18000)
  const day = studio()
  let nightMap: T.Texture | undefined
  scene.environment = day
  const key = new T.DirectionalLight(0xfff7eb, 2.2),
    rim = new T.DirectionalLight(0xffefe3, 3.1),
    bounce = new T.PointLight(0xff4209, 10)
  key.position.set(-4, 6, 5)
  rim.position.set(3, 1, -2)
  scene.add(key, rim, bounce, new T.HemisphereLight(0xfffaff, 0xbfbfbf, 0.41))
  let models: ReturnType<typeof makeDisks> | undefined
  const ray = new T.Raycaster()
  let world: Experience | undefined,
    w = 0,
    h = 0,
    dirty = true,
    old = -1,
    focus = -1,
    last = 0,
    worldIndex = -1,
    night = false
  const mix = T.MathUtils.lerp,
    step = T.MathUtils.smoothstep
  const poses = setup.names.map(() => Array(7).fill(0))
  function measure(width: number, height: number) {
    w = width
    h = height
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.position.z = Math.max(w, h) * 1.62
    cam.fov = (360 / Math.PI) * Math.atan((h * 0.5) / cam.position.z)
    cam.updateProjectionMatrix()
    dirty = true
  }
  function release() {
    world?.dispose()
    world = undefined
    worldIndex = -1
    dirty = true
    renderer.setScissorTest(false)
    renderer.setClearColor(0, 0)
  }
  function draw({ state: s, view, width, height, time: t }: Frame): Reply {
    const result: Reply = { type: 'drawn', again: false, transform: '', origin: '', opacity: '' }
    if (width !== w || height !== h) measure(width, height)
    if ((view?.index ?? -1) !== worldIndex) {
      release()
      if (view) {
        world = environment(view.index, day)
        worldIndex = view.index
      }
    }
    if (world && view) {
      world.render(renderer, w, h, view)
      return result
    }
    if (!models) {
      models = makeDisks(setup.names)
      models.forEach((d) => scene.add(d.g))
    }
    const disks = models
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
    scene.environment = dim ? (nightMap ??= studio(true)) : day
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
      result.origin = (slot.x + 1) * 50 + '% ' + (1 - slot.y) * 50 + '%'
      result.transform =
        'translate(' +
        -slot.x * w * zoom * 0.5 +
        'px,' +
        slot.y * h * zoom * 0.5 +
        'px) scale(' +
        scale +
        ')'
      result.opacity = String(1 - step(zoom, 0.72, 1))
    }
    renderer.render(scene, cam)
    dirty = false
    result.again = animate && (moving || t - focus < 450)
    return result
  }
  return {
    draw,
    release,
    hit(x: number, y: number) {
      if (!models || world) return -1
      ray.setFromCamera(new T.Vector2(x, y), cam)
      const item = ray.intersectObjects(
        models.map((d) => d.g),
        true,
      )[0]
      if (!item) return -1
      let obj = item.object
      while (obj.parent && obj.parent !== scene) obj = obj.parent
      return Number(obj.name)
    },
    dispose() {
      release()
      day.dispose()
      nightMap?.dispose()
      renderer.dispose()
    },
  }
}
