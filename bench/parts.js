import * as T from './node_modules/three/build/three.module.js'
import { dimensions as d } from './mechanics.js'

function metal(color, metalness = 0.6, roughness = 0.43) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
function mesh(parent, geometry, material, y = 0) {
  const item = new T.Mesh(geometry, material)
  item.position.y = y
  item.castShadow = item.receiveShadow = true
  parent.add(item)
  return item
}
function disc(parent, radius, bottom, top, material) {
  return mesh(
    parent,
    new T.CylinderGeometry(radius, radius, top - bottom, 96),
    material,
    (top + bottom) / 2,
  )
}
function extrude(parent, shape, height, base, material, bevel = 0.018) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: height - 2 * bevel,
    curveSegments: 48,
    bevelSegments: 4,
    bevelThickness: bevel,
    bevelSize: bevel,
  })
  geometry.rotateX(-Math.PI / 2)
  return mesh(parent, geometry, material, base + bevel)
}

// A broad light tent and two strip lights give the bevels readable reflections.
export function studio(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 256)
  for (const [stop, color] of [
    [0, '#ffffff'],
    [0.36, '#bfd1df'],
    [0.52, '#354344'],
    [1, '#778781'],
  ])
    sky.addColorStop(stop, color)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 512, 256)
  ctx.fillStyle = 'white'
  for (const x of [40, 310]) ctx.fillRect(x, 35, 65, 110)
  const env = new T.CanvasTexture(canvas)
  env.mapping = T.EquirectangularReflectionMapping
  env.colorSpace = T.SRGBColorSpace
  scene.environment = env
  const light = new T.DirectionalLight(0xfff4df, 2.1)
  light.position.set(-3, 6, -4)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  light.shadow.normalBias = 0.008
  light.shadow.radius = 7
  scene.add(light)
  const mat = mesh(
    scene,
    new T.PlaneGeometry(40, 40),
    metal(0x103832, 0, 1),
    -1.22,
  )
  mat.rotation.x = -Math.PI / 2
}

// Extrusion cap UVs are local millimetres. Vary the finish along the brush
// direction so even a flat face under orthographic projection catches light.
function brushed(color, scale) {
  const mat = metal(color, 0.68, 0.35)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 512, 140)
  for (const [stop, tone] of [
    [0, '#888'],
    [0.33, '#aaa'],
    [0.5, '#fff'],
    [0.82, '#929292'],
    [1, '#777'],
  ])
    grad.addColorStop(stop, tone)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)
  for (let y = 0; y < 512; y++) {
    ctx.fillStyle = 'rgba(38,48,58,' + (0.07 + 0.07 * Math.sin(934 * y)) + ')'
    ctx.fillRect(0, y, 512, 1)
  }
  mat.map = new T.CanvasTexture(canvas)
  mat.map.offset.set(0.5, 0.5)
  mat.map.repeat.set(1 / scale, 1 / scale)
  return mat
}
const steel = brushed(0xe0e6ed, 2.2)
const recess = metal(0x222e3b)
function screw() {
  const screw = new T.Group()
  disc(screw, d.hole * 0.8, -0.98, 0, steel)
  for (let i = 0; i < 6; i++)
    disc(screw, d.hole * 0.93, -0.96 + i * 0.16, -0.9 + i * 0.16, steel)
  disc(screw, d.radius, 0, d.floor, recess)
  const r = d.radius - 0.024
  const a = Math.asin((d.slot / 2 + 0.024) / r)
  for (const angle of [0, Math.PI]) {
    const land = new T.Shape()
    land.absarc(0, 0, r, a, Math.PI - a, false)
    land.closePath()
    extrude(screw, land, d.head - d.floor, d.floor, steel, 0.024).rotation.y =
      angle
  }
  return screw
}

export function assembly(scene) {
  const shape = new T.Shape()
  const curve = new T.CatmullRomCurve3(
    d.footprint.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
  )
  shape.setFromPoints(curve.getPoints(140).map((p) => new T.Vector2(p.x, -p.z)))
  for (const [x, z] of [[0, 0], d.fixed]) {
    const hole = new T.Path()
    hole.absarc(x, -z, d.hole + 0.04, 0, 2 * Math.PI, true)
    shape.holes.push(hole)
    disc(
      scene,
      d.radius + 0.065,
      d.surface,
      d.surface + 0.002,
      recess,
    ).position.set(x, d.surface + 0.001, z)
  }
  extrude(scene, shape, 0.85, d.surface - 0.85, brushed(0xa4a8ab, 7), 0.065)
  const fixed = screw()
  fixed.position.set(d.fixed[0], d.surface, d.fixed[1])
  fixed.rotation.y = -0.58
  const working = screw()
  scene.add(fixed, working)
  return working
}

export function scratch({ side, along }) {
  const group = new T.Group()
  // Tapered score with a raised bright lip, contained inside the flat land.
  for (const [offset, color] of [
    [0.014, 0xfff8db],
    [0, 0x392b24],
  ]) {
    const path = new T.Shape()
    path.moveTo(
      (0.13 + offset) * along * d.radius,
      -side * (d.slot / 2 + 0.025),
    )
    for (const [x, z] of [
      [0.13, 0.15],
      [0.32, 0.25],
      [0.52, 0.46],
      [0.56, 0.55],
      [0.34, 0.35],
      [0.14, 0.21],
    ])
      path.lineTo(
        (x + offset) * along * d.radius,
        -side * (d.slot / 2 + 0.025 + (z - 0.15) * d.radius),
      )
    const geo = new T.ShapeGeometry(path)
    geo.rotateX(-Math.PI / 2)
    mesh(
      group,
      geo,
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
      d.head + (offset ? 0.002 : 0.004),
    )
  }
  return group
}

export function driver(tip) {
  const group = new T.Group()
  const edge = metal(0xd98a34, 0.34, 0.32)
  const bar = mesh(
    group,
    new T.BoxGeometry(tip.width, 0.085, tip.thickness),
    edge,
    0.0425,
  )
  const outline = new T.LineSegments(
    new T.EdgesGeometry(bar.geometry),
    new T.LineBasicMaterial({ color: 0x492b1b }),
  )
  bar.add(outline)
  const ghost = metal(0xf3d299, 0.3)
  Object.assign(ghost, { transparent: true, opacity: 0.46, depthWrite: false })
  const wedge = new T.BoxGeometry(tip.width, 0.86, tip.thickness)
  const vertices = wedge.attributes.position
  for (let i = 0; i < vertices.count; i++)
    if (vertices.getY(i) > 0) {
      vertices.setX(i, vertices.getX(i) * 0.66)
      vertices.setZ(i, vertices.getZ(i) * 3)
    }
  wedge.computeVertexNormals()
  mesh(group, wedge, ghost, 0.515).castShadow = false
  return group
}
