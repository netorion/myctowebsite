import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import copy from './content.json'

export function paint(w: number, h: number, fn: (c: OffscreenCanvasRenderingContext2D) => void) {
  const surface = new OffscreenCanvas(w, h)
  const c = surface.getContext('2d')!
  fn(c)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function studio(night = false) {
  const tex = paint(768, 384, (c) => {
    c.fillStyle = night ? '#14121f' : '#555560'
    c.fillRect(0, 0, 768, 384)
    for (const [x, y, w, h] of [
      [12, 80, 132, 105],
      [190, 74, 8, 220],
      [404, 15, 320, 52],
      [538, 111, 34, 195],
      [647, 100, 98, 94],
      [0, 355, 768, 26],
    ]) {
      c.fillStyle = night ? (x > 500 ? '#ff8340' : '#9aa9ff') : '#fffdf8'
      c.fillRect(x, y, w, h)
    }
  })
  tex.mapping = T.EquirectangularReflectionMapping
  return tex
}
const material = (color: number, metalness = 0.08, roughness = 0.38, map?: T.Texture) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...(map ? { map } : {}) })
const boxes = new Map<string, T.BufferGeometry>()
export function box(
  g: T.Object3D,
  m: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0,
) {
  const id = [w, h, d, r].join(',')
  let geo = boxes.get(id)
  if (!geo) {
    geo = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)
    boxes.set(id, geo)
  }
  const mesh = new T.Mesh(geo, m)
  g.add(mesh)
  mesh.position.set(x, y, z)
  return mesh
}
function grain(c: OffscreenCanvasRenderingContext2D, strength: number) {
  const { width: w, height: h } = c.canvas,
    data = c.getImageData(0, 0, w, h)
  for (let i = 0; i < data.data.length; i += 4) {
    const v = (Math.random() - 0.5) * strength
    for (let k = i; k < i + 3; k++) data.data[k] += v
  }
  c.putImageData(data, 0, 0)
}
function shell(fire: boolean) {
  return paint(768, 800, (c) => {
    const grad = c.createLinearGradient(0, 0, 755, 600)
    ;(fire
      ? ['#ffa448', '#ff5212', '#ff4107', '#ec3405', '#ff7010']
      : ['#48474a', '#26272a', '#1a1b1d', '#353537', '#252527']
    ).forEach((color, i) => grad.addColorStop(i / 4, color))
    c.fillStyle = grad
    c.fillRect(0, 0, 768, 800)
    c.translate(384, 400)
    if (fire) {
      c.fillStyle = '#6210049a'
      c.beginPath()
      c.arc(0, 0, 351, 0, 7)
      c.fill()
      for (let i = 0; i < 100; i++) {
        c.strokeStyle = i % 3 ? '#ffb45929' : '#76150244'
        c.beginPath()
        c.arc(0, 0, 355 - i * 2.9, 0, 7)
        c.stroke()
      }
      for (let i = 0; i < 28; i++) {
        c.rotate(Math.PI / 14)
        c.fillStyle = '#ff94092b'
        c.fillRect(-2, -375, 5, 44)
      }
    }
    c.lineWidth = 4
    for (const s of [-1, 1]) {
      c.strokeStyle = fire ? '#ffcf7799' : '#545557'
      c.strokeRect(s * 378, -394, -s * 756, 788)
      for (const y of [-346, -89, 288]) {
        c.beginPath()
        c.arc(s * 340, y, 12, 0, 7)
        c.stroke()
        c.fillStyle = fire ? '#b5310588' : '#161616'
        c.fill()
      }
      for (let i = 0; i < 12; i++) c.fillRect(s * 371, -268 + i * 10, -31 * s, 4)
    }
    c.fillStyle = fire ? '#ffecba' : '#bcbcc0'
    c.font = 'bold italic 38px Arial'
    c.fillText('HD', -361, -305)
    c.font = 'bold 23px Arial'
    c.fillText('▲', 311, -313)
    c.font = '14px monospace'
    c.fillText('1.44MB', 287, -289)
    grain(c, fire ? 20 : 14)
  })
}
const colors = ['#cd6026', '#167a75', '#c38739', '#2e57a5', '#753533', '#414349', '#ff4a11']
function label(i: number) {
  return paint(900, 472, (c) => {
    c.fillStyle = '#f5efdd'
    c.fillRect(0, 0, 900, 472)
    c.fillStyle = colors[i]
    c.fillRect(0, 0, 900, 44)
    c.fillStyle = '#19191a'
    c.font = 'bold 26px "IBM Plex Mono"'
    c.fillText('VICTOR SYLVA   /   ARCHIVE', 38, 101)
    c.fillText('3.5″ HD', 733, 101)
    c.fillRect(38, 126, 824, 3)
    c.font = 'bold 58px Inter Variable, Arial'
    c.fillText(
      copy.stories[i].name || ['Leadership', 'First 90 days', 'My first website'][i - 4],
      35,
      213,
      815,
    )
    c.fillRect(38, 255, 824, 2)
    c.fillStyle = colors[i]
    for (let j = 0; j < 10; j++) {
      const x = 42 + j * 46
      if (i === 6) {
        c.beginPath()
        c.moveTo(x, 399)
        c.lineTo(x + 60, 310)
        c.lineTo(x + 93, 310)
        c.lineTo(x + 33, 399)
        c.fill()
      } else if (i % 2) {
        c.beginPath()
        c.arc(x + 44, 350, 18 + Math.sin(i * j) * 11, 0, 7)
        c.fill()
      } else c.fillRect(x, 400, 34, -38 - 60 * Math.abs(Math.cos(j * (0.22 + i))))
    }
    c.fillStyle = '#222'
    c.font = '600 165px Caveat'
    c.rotate(-0.085)
    c.fillText('0' + (i + 1), 636, 474)
    grain(c, 20)
  })
}
const plate = () => {
  const shape = new T.Shape()
  shape.moveTo(-0.58, -0.345)
  shape.lineTo(0.58, -0.345)
  shape.lineTo(0.58, 0.345)
  shape.lineTo(-0.58, 0.345)
  shape.closePath()
  const hole = new T.Path()
  hole.moveTo(0.14, -0.28)
  hole.lineTo(0.14, 0.275)
  hole.lineTo(0.433, 0.275)
  hole.lineTo(0.433, -0.28)
  hole.closePath()
  shape.holes.push(hole)
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.009,
    bevelThickness: 0.005,
    bevelSize: 0.006,
    bevelSegments: 2,
  })
  const { uv, position } = geo.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 1.18, 0.5 + position.getY(i) / 0.71)
  return geo
}
function casing() {
  const s = new T.Shape()
  s.moveTo(-0.98, -1.025)
  s.lineTo(0.98, -1.025)
  s.lineTo(0.98, 0.87)
  s.lineTo(0.83, 1.025)
  s.lineTo(-0.98, 1.025)
  s.closePath()
  for (const x of [-0.887, 0.887]) {
    const h = new T.Path()
    h.moveTo(x - 0.044, -0.924)
    h.lineTo(x - 0.044, -0.819)
    h.lineTo(x + 0.044, -0.819)
    h.lineTo(x + 0.044, -0.924)
    h.closePath()
    s.holes.push(h)
  }
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.057,
    bevelSize: 0.017,
    bevelThickness: 0.016,
    bevelSegments: 4,
  })
  const { uv, position } = geo.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      0.5 + ((position.getZ(i) < 0 ? -1 : 1) * position.getX(i)) / 2,
      0.5 + position.getY(i) / 2.09,
    )
  return geo
}
export function makeDisks() {
  const metalMap = paint(512, 512, (c) => {
    const grad = c.createLinearGradient(0, 10, 501, 98)
    ;['#74767b', '#fefefe', '#eaebef', '#646667', '#ffffff', '#77797d'].forEach((s, i) =>
      grad.addColorStop(i * 0.2, s),
    )
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y++) {
      c.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.12 + ')'
      c.fillRect(0, y, 512, 1)
    }
    grain(c, 18)
  })
  const steel = material(0xf9f8f6, 0.77, 0.315, metalMap),
    ink = material(0x0b0b0d),
    medium = material(0x1e1817, 0.58, 0.23)
  const black = material(0xffffff, 0.13, 0.41, shell(false)),
    orange = material(0xffffff, 0.12, 0.28, shell(true))
  orange.emissiveMap = orange.map
  orange.emissive.setHex(0xff480e)
  orange.emissiveIntensity = 0.38
  const edge = new T.MeshPhysicalMaterial({
    color: 0xff5609,
    emissive: 0xf43500,
    emissiveIntensity: 0.7,
    clearcoat: 1,
    roughness: 0.19,
    transparent: true,
    opacity: 0.89,
  })
  const caseGeo = casing(),
    shutterGeo = plate()
  const circle = new T.CircleGeometry(1, 64)
  const track = material(0x942003, 0.12, 0.4)
  const glow = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    map: paint(256, 8, (c) => {
      const grad = c.createLinearGradient(0, 0, 256, 0)
      grad.addColorStop(0, '#fff0')
      grad.addColorStop(0.5, 'white')
      grad.addColorStop(1, '#fff0')
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 8)
    }),
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  return copy.stories.map((_, i) => {
    const g = new T.Group(),
      fire = i === 6
    g.name = String(i)
    const body = new T.Mesh(caseGeo, [fire ? orange : black, fire ? edge : black])
    body.position.z = -0.029
    g.add(body)
    const dark = fire ? track : ink
    box(g, dark, 1.51, 0.731, 0.008, 0, 0.673, 0.046, 0.004)
    box(g, medium, 0.314, 0.586, 0.009, 0.12, 0.666, 0.05)
    const slide = new T.Group()
    slide.position.set(-0.17, 0.675, 0.056)
    g.add(slide)
    const front = new T.Mesh(shutterGeo, steel)
    slide.add(front)
    box(slide, steel, 1.16, 0.023, 0.131, 0, 0.358, -0.061, 0.006)
    const shine = box(slide, glow, 0.13, 0.68, 0.002, -0.3, 0, 0.017)
    box(g, dark, 1.621, 0.88, 0.012, 0, -0.584, 0.046, 0.005)
    const paper = material(0xffffff, 0, 0.79, label(i))
    box(g, paper, 1.58, 0.83, 0.011, 0, -0.59, 0.054, 0.005)
    box(g, dark, 0.104, 0.061, 0.078, -0.887, -0.849, 0)
    const tab = box(g, fire ? ink : material(0xff5226), 0.37, 0.17, 0.016, 0, -1.09, 0.013, 0.008)
    box(tab, material(0xffefd6), 0.16, 0.015, 0.002, 0, -0.022, 0.01)
    const reverse = new T.Group()
    reverse.rotation.y = Math.PI
    g.add(reverse)
    const ring = (size: number, z: number, m: T.Material) => {
      const mesh = new T.Mesh(circle, m)
      mesh.position.z = z
      mesh.scale.setScalar(size)
      reverse.add(mesh)
    }
    ring(0.34, 0.047, ink)
    ring(0.314, 0.049, steel)
    ring(0.234, 0.05, medium)
    ring(0.227, 0.051, steel)
    box(reverse, ink, 0.105, 0.105, 0.01, 0, 0, 0.053, 0.004)
    box(reverse, ink, 0.13, 0.07, 0.01, 0.11, -0.145, 0.053, 0.004).rotation.z = 0.51
    box(reverse, steel, 1.15, 0.63, 0.02, 0.17, 0.71, 0.05, 0.01)
    box(reverse, ink, 0.29, 0.49, 0.01, -0.11, 0.71, 0.064)
    const note = paint(512, 96, (c) => {
      c.fillStyle = '#f1eada'
      c.fillRect(0, 0, 512, 96)
      c.fillStyle = '#141419'
      c.font = '600 68px Caveat'
      c.fillText(fire ? 'My first website' : 'Victor Sylva   /   0' + (i + 1), 31, 67, 450)
    })
    box(reverse, material(0xffffff, 0, 0.81, note), 1.24, 0.233, 0.011, 0, -0.78, 0.049)
    return { g, slide, tab, shine, glow }
  })
}
