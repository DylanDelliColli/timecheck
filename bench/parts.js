import { GLTFLoader } from './node_modules/three/examples/jsm/loaders/GLTFLoader.js'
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
  light.shadow.camera.far = 16
  light.shadow.bias = -0.0006
  light.shadow.normalBias = 0.012
  light.shadow.radius = 7
  scene.add(light)
  const mat = mesh(
    scene,
    new T.PlaneGeometry(40, 40),
    metal(0x103832, 0, 1),
    -1.22,
  )
  mat.rotation.x = -Math.PI / 2
  const felt = document.createElement('canvas')
  felt.width = felt.height = 1024
  const brush = felt.getContext('2d')
  const pixels = brush.createImageData(1024, 1024)
  let seed = 31
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    pixels.data.fill(205 + (seed >>> 27), i, i + 3)
    pixels.data[i + 3] = 255
  }
  brush.putImageData(pixels, 0, 0)
  const falloff = brush.createRadialGradient(512, 512, 75, 512, 512, 512)
  falloff.addColorStop(0, '#0000')
  falloff.addColorStop(1, '#0009')
  brush.fillStyle = falloff
  brush.fillRect(0, 0, 1024, 1024)
  mat.material.map = new T.CanvasTexture(felt)
  mat.material.map.repeat.setScalar(2.5)
  mat.material.map.offset.setScalar(-0.75)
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
// Planar UVs keep the grain registered to the machined part as it turns.
export function finish(study) {
  const steel = brushed(0xf2f5fa, 2.15)
  const nickel = brushed(0xe0d7c5, 6)
  nickel.map.offset.x -= 1.2 / 6
  study.traverse((node) => {
    if (!node.isMesh) return
    const name = node.material.name
    if (name !== 'Bright steel' && name !== 'Satin nickel') return
    const p = node.geometry.attributes.position
    const uv = new T.BufferAttribute(new Float32Array(2 * p.count), 2)
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, p.getX(i) * 1000, -p.getZ(i) * 1000)
    node.geometry.setAttribute('uv', uv)
    node.material = name === 'Bright steel' ? steel : nickel
  })
}

const recess = metal(0x222e3b)

export async function assembly(bytes) {
  const { scene } = await new GLTFLoader().parseAsync(bytes, '')
  // The study has rigid groups. Convert translations and mesh sizes once,
  // leaving group pivots (and any later child marks) in bench millimetres.
  scene.traverse((node) => {
    node.position.multiplyScalar(1000)
    if (node.isMesh) {
      node.scale.multiplyScalar(1000)
      node.castShadow = node.receiveShadow = true
    }
  })
  function part(name) {
    const nodes = scene.getObjectsByProperty('name', name)
    if (nodes.length !== 1 || !nodes[0].getObjectByProperty('isMesh', true))
      throw new Error('Missing or duplicate study part ' + name)
    return nodes[0]
  }
  return {
    scene,
    working: part('WorkingScrew'),
    fixed: part('FixedScrew'),
    bridge: part('Bridge'),
  }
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
  Object.assign(ghost, { transparent: true, opacity: 0.29, depthWrite: false })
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

// Turned metal rims with a rolled highlight on both edges.
function rim(parent, r, y, h, w, material) {
  const profile = [
    [r - w, 0],
    [r, 0],
    [r, h - 0.035],
    [r - 0.026, h],
    [r - w + 0.025, h],
    [r - w, h - 0.035],
    [r - w, 0],
  ]
  mesh(
    parent,
    new T.LatheGeometry(
      profile.map(([x, z]) => new T.Vector2(x, z)),
      128,
    ),
    material,
    y,
  )
}

export function furniture(scene) {
  const brass = metal(0xcfaa69, 0.73, 0.32)
  const gunmetal = brushed(0x465e68, 6)
  const holder = new T.Group()
  holder.position.set(1.15, 0, -0.26)
  scene.add(holder)
  disc(holder, 2.95, -1.21, -1.04, metal(0x0d1116, 0, 1))
  const plate = new T.Shape()
  plate.absarc(0, 0, 2.93, 0, 2 * Math.PI, false)
  for (const [x, z] of [[0, 0], d.fixed]) {
    const bore = new T.Path()
    bore.absarc(
      x - holder.position.x,
      holder.position.z - z,
      d.hole + 0.03,
      0,
      2 * Math.PI,
      true,
    )
    plate.holes.push(bore)
  }
  extrude(holder, plate, 0.19, -1.04, gunmetal)
  rim(holder, 3, -1.21, 0.46, 0.15, brass)
  rim(holder, 2.76, -0.87, 0.06, 0.07, recess)
  for (const side of [-1, 1]) {
    const jaw = new T.Shape()
    jaw.moveTo(-0.72, -0.21)
    jaw.lineTo(0.72, -0.21)
    jaw.lineTo(0.72, 0.18)
    jaw.lineTo(-0.72, 0.18)
    jaw.closePath()
    const block = extrude(holder, jaw, 0.65, -0.86, gunmetal, 0.05)
    block.position.z = side * 2.23
    for (const x of [-0.48, 0.48]) {
      disc(holder, 0.12, -0.22, -0.18, brass).position.set(x, -0.2, side * 2.23)
    }
    for (let i = -3; i <= 3; i++) {
      mesh(
        holder,
        new T.BoxGeometry(0.032, 0.012, 0.28),
        recess,
        -0.206,
      ).position.set(i * 0.075, -0.206, side * 2.23)
    }
  }
  const tray = new T.Group()
  tray.position.x = d.tray.x
  scene.add(tray)
  const lining = metal(0x709999, 0, 1)
  const pad = document.createElement('canvas')
  pad.width = pad.height = 256
  const ctx = pad.getContext('2d')
  const shade = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  shade.addColorStop(0, '#fff')
  shade.addColorStop(0.8, '#ccc')
  shade.addColorStop(1, '#555')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 256, 256)
  lining.map = new T.CanvasTexture(pad)
  disc(tray, d.tray.radius, -1.215, d.tray.floor, lining)
  rim(tray, d.tray.radius + 0.14, -1.21, 0.51, 0.14, brass)
  rim(tray, d.tray.radius, d.tray.floor, 0.06, 0.055, gunmetal)
}

export function tweezers() {
  const group = new T.Group()
  for (const side of [-1, 1]) {
    const arm = new T.Group()
    group.add(arm)
    const shape = new T.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(0.07, 0.02)
    shape.lineTo(0.36, 1.05)
    shape.lineTo(-0.54, 8)
    shape.lineTo(-0.91, 8)
    shape.lineTo(0.08, 1.05)
    shape.closePath()
    const finish = brushed(0x91a7b8, 5)
    finish.roughness = 0.56
    const tine = extrude(arm, shape, 0.16, -0.08, finish, 0.018)
    tine.rotation.y = Math.PI
    for (let i = 0; i < 10; i++)
      mesh(
        arm,
        new T.BoxGeometry(0.28, 0.012, 0.036),
        recess,
        0.081,
      ).position.set(
        -0.22 + (2.15 + i * 0.11 - 1.05) * 0.136,
        0.081,
        2.15 + i * 0.11,
      )
    arm.scale.x = -side
    arm.rotation.x = -0.37
  }
  group.rotation.y = 0.32
  return group
}
