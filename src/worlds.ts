import * as T from 'three'
import { gsap } from 'gsap'
import { box, paint, studio } from './model'
export interface Experience {
  render: (renderer: T.WebGLRenderer, w: number, h: number) => void
  dispose: () => void
}
const mat = (color: number, metalness = 0.28, roughness = 0.39) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
const luminous = (color: number) => new T.MeshBasicMaterial({ color })
const tau = Math.PI * 2
export function environment(i: number, root: HTMLElement, wake: () => void): Experience {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.05, 95),
    g = new T.Group(),
    env = studio()
  scene.add(g)
  scene.environment = env
  scene.environmentIntensity = 0.62
  const tint = [0x422710, 0x175859, 0x9b4d25, 0x272538][i]
  scene.background = new T.Color(tint)
  scene.fog = new T.FogExp2(tint, [0.024, 0.094, 0.034, 0.038][i])
  const key = new T.DirectionalLight([0xffd9a2, 0xadffff, 0xffdb98, 0xf2efff][i], 2.95)
  key.position.set(-6, 7, 3)
  const edge = new T.DirectionalLight([0xff760f, 0x77fff5, 0xff9022, 0x9cafff][i], 4.6)
  edge.position.set(4, 2, -5)
  scene.add(key, edge, new T.HemisphereLight(0xfffaff, 0xd1d3d7, 0.44))
  const gold = mat(0xc39254, 0.75),
    dark = mat(0x171719, 0.49),
    ivory = mat(0xffedc7),
    silver = mat(0xb5bec2, 0.7)
  const lamp = luminous(0xffc378),
    teal = luminous(0xcaffff),
    black = mat(0x090708),
    glass = mat(0x172127, 0.83, 0.15)
  const shell = new T.Group(),
    core = new T.Group()
  g.add(shell, core)
  const resources = new Set<T.BufferGeometry>()
  function mesh(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    resources.add(geo)
    const model = new T.Mesh(geo, m)
    model.position.set(x, y, z)
    parent.add(model)
    return model
  }
  function textPlate(str: string, w: number, h: number, color: string) {
    const texture = paint(1024, 128, (c) => {
      c.fillStyle = color
      c.textAlign = 'center'
      c.font = 'bold 78px Arial'
      c.fillText(str, 512, 92, 955)
    })
    return new T.MeshBasicMaterial({ map: texture, transparent: true, side: T.DoubleSide })
  }
  function point(x: number, y: number, z: number, color: number, power: number) {
    const light = new T.PointLight(color, power)
    light.position.set(x, y, z)
    scene.add(light)
  }
  function glow(x: number, y: number, z: number, r: number, color: number) {
    const map = paint(128, 128, (c) => {
      const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, '#fff')
      grad.addColorStop(0.23, '#ffffff44')
      grad.addColorStop(1, '#fff0')
      c.fillStyle = grad
      c.fillRect(0, 0, 128, 128)
    })
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    sprite.position.set(x, y, z)
    sprite.scale.set(r, r, 1)
    g.add(sprite)
  }
  const abort = new AbortController()
  function on(el: EventTarget, event: string, fn: (e: any) => void) {
    el.addEventListener(event, fn, { signal: abort.signal })
  }
  const range = root.querySelector('input')
  // Keep moving the camera and receipt only while a transition is active.
  const motion = { progress: 0 }
  const transition = (progress: number, tick = wake) => {
    gsap.to(motion, { progress, duration: 0.46, ease: 'power2.inOut', overwrite: true, onUpdate: tick })
  }
  let amount = Number(range?.value ?? 0) / 100,
    side = 0,
    up = 0
  let arrange = (ratio: number) => {}
  if (i === 0) {
    const fin = mat(0x57524a, 0.73, 0.22),
      panel = mat(0x101418, 0.54, 0.18)
    box(g, mat(0x100d0c, 0.41, 0.68), 80, 0.08, 80, 0, -0.11, 0)
    for (let j = 0; j < 7; j++)
      box(g, j === 1 ? gold : dark, 14 - j * 0.43, 0.1, 6.5 - j * 0.5, 0, j * 0.09, 0, 0.018)
    box(g, panel, 11, 0.22, 3.65, 0, 0.68, 0)
    box(g, dark, 10.6, 3.4, 0.2, 0, 2.42, -1.33)
    for (const y of [3.97, 4.11, 4.25])
      box(g, y === 4.11 ? gold : dark, 11.45, 0.125, 3.23, 0, y, 0, 0.02)
    for (let j = -11; j <= 11; j++) {
      const x = j * 0.46
      box(shell, glass, 0.44, 2.99, 2.4, x, 2.28, -0.07)
      box(shell, j % 3 ? fin : gold, 0.079, 3.05, 0.47, x - 0.21, 2.29, 1.26, 0.012).rotation.y = 0.44
      box(shell, j % 4 === 0 ? lamp : gold, 0.012, 2.85, 0.012, x - 0.1, 2.25, 1.335)
    }
    for (let j = 0; j < 9; j++) box(shell, fin, 10.6, 0.019, 0.019, 0, 0.96 + j * 0.334, 1.161)
    box(shell, dark, 11.15, 0.64, 3.12, 0, 3.65, 0.07, 0.03)
    box(shell, lamp, 11.2, 0.022, 3.22, 0, 3.33, 0.07)
    mesh(
      shell,
      new T.PlaneGeometry(5.6, 0.49),
      textPlate('E X C H A N G E', 5, 0.5, '#ffdd99'),
      0,
      3.65,
      1.638,
    )
    box(shell, black, 1.86, 1.43, 0.56, 0, 1.47, 1.34)
    box(shell, gold, 2, 0.09, 0.88, 0, 2.19, 1.39)
    for (const x of [-0.55, 0, 0.55]) box(shell, glass, 0.51, 1.29, 0.2, x, 1.4, 1.59)
    const cog = new T.TorusGeometry(0.4, 0.065, 8, 44)
    const cap = new T.CylinderGeometry(0.26, 0.26, 0.12, 28)
    for (let j = 0; j < 10; j++) {
      const x = -4.77 + j * 1.054
      box(core, gold, 0.04, 3.12, 0.09, x - 0.52, 2.35, 1.35)
      for (let k = 0; k < 3; k++) {
        const y = 1.32 + k * 1.037
        box(core, fin, 1, 0.069, 2.53, x, y - 0.5, 0.03)
        mesh(core, cog, k % 2 ? gold : silver, x, y, 1.03)
        mesh(core, cap, fin, x, y, 1.035).rotation.x = Math.PI / 2
        for (let l = 0; l < 8; l++) {
          const a = (l * tau) / 8
          box(
            core,
            gold,
            0.072,
            0.095,
            0.107,
            x + 0.454 * Math.sin(a),
            y + 0.454 * Math.cos(a),
            1.04,
          ).rotation.z = -a
        }
        box(core, j % 2 ? lamp : gold, 0.035, 0.315, 0.09, x, y, 1.15).rotation.z = 0.5 * j + k
      }
    }
    for (let j = 0; j < 8; j++) box(core, lamp, 10.25, 0.015, 0.01, 0, 1 + j * 0.379, 0.2)
    point(-3, 3, 3, 0xff952c, 10)
    point(5, 2, 2, 0xff7512, 19)
    glow(-3, 3.3, 1.77, 2.8, 0xff7615)
    const pane = root.querySelector<HTMLElement>('.split')!
    on(range!, 'input', () => {
      amount = +range!.value / 100
      pane.style.left = amount * 100 + '%'
      wake()
    })
    arrange = (ratio) => {
      const d = Math.max(10, 19.8 / ratio)
      camera.position.set(d * 0.23, 4.66, d)
      camera.lookAt(0, 2, 0)
    }
  } else if (i === 1) {
    const wall = mat(0x3e7779, 0.2),
      tile = mat(0x375859, 0.6, 0.16),
      trim = mat(0x174045, 0.38)
    box(g, tile, 7, 0.1, 52, 0, -0.06, -16)
    box(g, trim, 7, 0.1, 52, 0, 4.2, -16)
    for (let j = 0; j < 11; j++) {
      const z = 5 - j * 3.8
      for (const sign of [-1, 1]) {
        box(g, wall, 0.18, 4.2, 3.82, sign * 3.15, 2.1, z)
        box(g, trim, 0.37, 3.3, 1.64, sign * 3, 1.67, z)
        box(g, glass, 0.04, 1.23, 0.99, sign * 2.8, 2.23, z)
        box(g, silver, 0.12, 0.11, 3.77, sign * 2.79, 1.02, z)
        box(g, trim, 0.38, 4.19, 0.46, sign * 2.69, 2.1, z - 1.69)
        box(g, teal, 0.025, 3.68, 0.055, sign * 2.46, 2.16, z - 1.45)
        box(g, trim, 0.05, 0.01, 3.8, sign * 1.6, 0.003, z)
        box(g, teal, 1.61, 0.02, 0.05, sign * 1.67, 0.003, z - 1.58)
      }
      box(g, trim, 5.38, 0.52, 0.38, 0, 3.91, z - 1.69)
      box(g, teal, 4.76, 0.058, 0.053, 0, 3.61, z - 1.48)
      box(g, teal, 0.79, 0.02, 1.68, 0, 4.13, z)
      box(g, trim, 6, 0.014, 0.036, 0, 0, z)
    }
    for (let j = 0; j < 5; j++) glow(0, 3.54, -j * 3.8 - 1, 2.4, 0x549790)
    point(0, 3, 1, 0x47ffff, 13)
    const demo = root.querySelector('button')!
    motion.progress = amount = Number(demo.getAttribute('aria-pressed') === 'true')
    on(demo, 'click', () => {
      amount = 1 - amount
      demo.setAttribute('aria-pressed', String(!!amount))
      root.querySelector('strong')!.textContent = amount ? 'WhatsApp' : 'In-app chat'
      demo.firstChild!.textContent = amount ? 'During the demo ' : 'After the demo '
      transition(amount)
    })
    on(root, 'pointermove', (e) => {
      const rect = root.getBoundingClientRect()
      side = e.clientX / rect.width - 0.5
      up = (e.clientY - rect.top) / rect.height - 0.5
      wake()
    })
    arrange = () => {
      camera.position.set(side * 2, 1.68 - up * 0.8, 5 - side * 2 - motion.progress * 4)
      camera.lookAt(motion.progress * 2.8, 1.88, -8)
    }
  } else if (i === 2) {
    const sand = mat(0xd3813a, 0.05, 0.87)
    const dune = (x: number, z: number) =>
      0.8 +
      Math.cos(x * 0.79 + Math.sin(z * 0.79) * 1.9) * 0.57 +
      Math.sin(z * 1.37 + x * 0.39) * 0.45 +
      Math.cos(x * 0.6 - z * 0.8) * 0.32
    const land = new T.PlaneGeometry(38, 24, 255, 156)
    land.rotateX(-Math.PI / 2)
    const pos = land.attributes.position
    for (let j = 0; j < pos.count; j++) pos.setY(j, dune(pos.getX(j), pos.getZ(j)))
    land.computeVertexNormals()
    sand.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float height;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nheight=position.y;',
        )
      shader.fragmentShader =
        'varying float height;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat band=fract(height*10.0);diffuseColor.rgb*=.52+.48*smoothstep(.0,.17,band)+.27*smoothstep(.87,1.,band);',
        )
    }
    mesh(g, land, sand, 0, 0, 0)
    const points = Array.from({ length: 199 }, (_, j) => {
      const x = j / 18 - 5.5,
        z = Math.sin(x * 1.31) * 0.92 - 1.3
      return new T.Vector3(x, dune(x, z) + 0.064, z)
    })
    const path = new T.CatmullRomCurve3(points)
    mesh(g, new T.TubeGeometry(path, 220, 0.026, 6, false), luminous(0xfff3c2), 0, 0, 0)
    const van = new T.Group()
    box(van, ivory, 0.57, 0.16, 0.28, 0, 0.132, 0, 0.045)
    box(van, glass, 0.37, 0.137, 0.26, -0.035, 0.25, 0, 0.035)
    box(van, ivory, 0.37, 0.037, 0.272, -0.035, 0.323, 0, 0.016)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        mesh(
          van,
          new T.CylinderGeometry(0.087, 0.087, 0.048, 16),
          black,
          a * 0.165,
          0.053,
          b * 0.139,
        ).rotation.x = Math.PI / 2
      }
    g.add(van)
    const move = () => {
      amount = +range!.value / 100
      van.position.copy(path.getPoint(amount))
      const f = path.getTangent(amount)
      van.rotation.set(0, -Math.atan2(f.z, f.x), Math.asin(f.y), 'YXZ')
      root.querySelector('output')!.textContent =
        amount < 0.5 ? 'AED 3 million+ in annual bookings' : 'Four paying businesses within six months'
      wake()
    }
    move()
    on(range!, 'input', move)
    arrange = (ratio) => {
      const dist = ratio < 1.4 ? 7 : 10
      const x = van.position.x * (ratio < 1.6 ? 0.91 : 0.25)
      if (ratio < 1.65) {
        const { x: vx, y: vy, z: vz } = van.position
        camera.position.set(vx, vy + dist * 0.62, vz + dist * 0.81)
        camera.lookAt(vx, vy - 0.94, vz)
      } else {
        camera.position.set(x, dist * 0.74, dist * 0.72)
        camera.lookAt(x, 0.75, -0.1)
      }
    }
  } else {
    const terminal = new T.Group()
    g.add(terminal)
    const base = mat(0x37393e, 0.5, 0.27)
    box(g, dark, 65, 0.1, 65, 0, -0.31, 0)
    box(terminal, base, 2.85, 1.27, 4.1, 0, 0.47, 0, 0.27)
    box(terminal, black, 2.71, 0.51, 3.96, 0, 1.04, 0, 0.19)
    box(terminal, glass, 2.31, 0.16, 1.34, 0, 1.25, -0.91, 0.068)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++)
        box(
          terminal,
          k !== 3 ? base : mat([0x993820, 0xe18b24, 0x2b9079, 0x2b9079][j]),
          0.45,
          0.13,
          0.296,
          k * 0.56 - 0.84,
          1.33,
          j * 0.417 + 0.06,
          0.055,
        )
    box(terminal, black, 2.08, 0.34, 0.093, 0, 0.87, 2.04, 0.044)
    box(terminal, silver, 2.14, 0.048, 0.11, 0, 1.07, 2.047, 0.018)
    box(terminal, teal, 0.13, 0.055, 0.015, -1.19, 0.92, 2.041)
    const paper = new T.Group()
    terminal.add(paper)
    paper.position.set(0, 0.9, 2.045)
    box(paper, ivory, 1.81, 0.028, 2.36, 0, 0, 1.18)
    for (let j = 0; j < 26; j++)
      box(paper, black, 0.011 + (j % 4) * 0.011, 0.003, 0.26, -0.671 + j * 0.053, 0.017, 2.06)
    for (let j = 0; j < 4; j++) box(paper, base, 1.33 - j * 0.12, 0.002, 0.027, 0, 0.017, 1.43 + j * 0.1)
    const receiptLines: T.Mesh[] = []
    for (const [j, str] of [
      'R E S P O N S E   T I M E',
      'Several hours',
      'Under 30 minutes',
    ].entries()) {
      const line = mesh(
        paper,
        new T.PlaneGeometry(1.7, 0.24),
        textPlate(str, 1.5, 0.2, '#17171c'),
        0,
        0.021,
        0.33 + j * 0.37,
      )
      line.rotation.x = -Math.PI / 2
      receiptLines.push(line)
    }
    point(1, 4, 1, 0xa5c5ff, 7)
    const pull = root.querySelector('button')!
    let start: number | undefined
    const roll = () => {
      paper.scale.z = 0.32 + motion.progress * 0.99
      paper.rotation.x = 0.11 + motion.progress * 0.14
      receiptLines[2].visible = motion.progress > 0.48
      wake()
    }
    const update = () => {
      root.querySelector('strong')!.textContent = amount ? 'Under 30 minutes' : 'Several hours'
      pull.firstChild!.textContent = amount ? 'Reset receipt ' : 'Pull receipt '
      transition(amount, roll)
    }
    amount = 0
    roll()
    root.querySelector('strong')!.textContent = 'Several hours'
    pull.firstChild!.textContent = 'Pull receipt '
    on(pull, 'click', () => {
      amount = 1 - amount
      update()
    })
    on(root, 'pointerdown', (e) => {
      if (e.target.closest('button')) return
      root.setPointerCapture(e.pointerId)
      start = e.clientY
    })
    on(root, 'pointercancel', () => {
      start = undefined
    })
    on(root, 'pointerup', (e) => {
      if (start !== undefined && Math.abs(e.clientY - start) > 20) {
        amount = +(e.clientY > start)
        update()
      }
      start = undefined
    })
    arrange = (ratio) => {
      const compact = ratio <= 1.45
      terminal.position.x = compact ? -0.14 : 1.72
      terminal.rotation.y = compact ? 0.37 : -0.42
      terminal.scale.setScalar(compact ? 0.72 : 1)
      camera.position.set(1, 6.1, 9.9)
      camera.lookAt(0, compact ? -0.92 : 0.87, 1.23)
    }
  }
  return {
    render(renderer, w, h) {
      const ratio = w / h
      camera.aspect = ratio
      camera.updateProjectionMatrix()
      arrange(ratio)
      if (i === 0) {
        const cut = Math.round(w * amount)
        renderer.setScissorTest(true)
        shell.visible = true
        core.visible = false
        renderer.setScissor(0, 0, cut, h)
        renderer.render(scene, camera)
        shell.visible = false
        core.visible = true
        renderer.setScissor(cut, 0, w - cut, h)
        renderer.render(scene, camera)
        renderer.setScissorTest(false)
      } else renderer.render(scene, camera)
    },
    dispose() {
      gsap.killTweensOf(motion)
      abort.abort()
      resources.forEach((res) => res.dispose())
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
          obj.material.map?.dispose()
          obj.material.dispose()
        }
      })
      env.dispose()
      scene.clear()
    },
  }
}
