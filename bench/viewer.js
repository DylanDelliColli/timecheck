import { Inspection, landingHeight } from './camera.js'
import * as T from './node_modules/three/build/three.module.js'
import { Bench, dimensions as d } from './mechanics.js'
import {
  studio,
  assembly,
  finish,
  driver,
  scratch,
  furniture,
  tweezers,
} from './parts.js'

const canvas = document.querySelector('canvas')
async function load() {
  const response = await fetch('public/models/study.glb')
  if (!response.ok) throw new Error('Study HTTP ' + response.status)
  const model = await assembly(await response.arrayBuffer())
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  return { ...model, renderer }
}
const {
  scene: model,
  working: work,
  fixed,
  renderer,
} = await load().catch((error) => {
  document.querySelector('[role=alert]').hidden = false
  throw error
})
finish(model)
const study = model.children.map((node) => node.name)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
scene.add(model)
studio(scene)
furniture(scene)
const forceps = tweezers()
scene.add(forceps)
const b = new Bench()
const blade = driver(b.tip)
// With the blade raised the cutting edge appears above its point of contact.
const sight = new T.Mesh(
  new T.RingGeometry(0.032, 0.048, 32),
  new T.MeshBasicMaterial({ color: 0xffc16a }),
)
sight.rotation.x = -Math.PI / 2
scene.add(blade, sight)
const camera = new Inspection()
let oblique = false,
  zoom = 0
const button = (id) => document.getElementById(id)
function frame() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  camera.frame(innerWidth, innerHeight, oblique, zoom)
  button('top').ariaPressed = String(!oblique)
  button('side').ariaPressed = String(oblique)
  draw()
}
const height = () => b.position.y + d.head
const scars = new T.Group()
work.add(scars)
const landing = new T.Mesh(
  new T.RingGeometry(0.17, 0.21, 48),
  new T.MeshBasicMaterial({ depthTest: false, transparent: true }),
)
landing.rotation.x = -Math.PI / 2
landing.renderOrder = 10
scene.add(landing)
let motion = null,
  pending = false
function animate(kind) {
  motion = {
    kind,
    start: performance.now(),
    y: work.position.y,
    edge: blade.position.y,
  }
  draw()
}
function draw() {
  const t = motion ? Math.min(1, (performance.now() - motion.start) / 170) : 1
  const ease = t * t * (3 - 2 * t)
  const pulse = Math.sin(Math.PI * t)
  if (t === 1) motion = null
  else if (!pending) {
    pending = true
    requestAnimationFrame(() => {
      pending = false
      draw()
    })
  }
  const { x, y, z } = b.position
  const moving = motion?.kind === 'move'
  work.position.set(x, moving ? T.MathUtils.lerp(motion.y, y, ease) : y, z)
  work.rotation.y = b.angle
  while (scars.children.length > b.marks.length) {
    const mark = scars.children.at(-1)
    mark.children.forEach((m) => {
      m.geometry.dispose()
      m.material.dispose()
    })
    scars.remove(mark)
  }
  for (const mark of b.marks.slice(scars.children.length))
    scars.add(scratch(mark))
  const gripping = b.tool === 'tweezers'
  blade.visible = !gripping
  forceps.visible = gripping
  const resistance = motion?.kind === 'resist' ? pulse : 0
  const closed = b.held || moving || resistance
  forceps.children.forEach(
    (arm, i) =>
      (arm.position.x = (i ? 1 : -1) * (d.radius + (closed ? 0.01 : 0.18))),
  )
  forceps.position.set(
    b.x,
    work.position.y + d.head * 0.55 + (closed ? 0 : 0.24) + resistance * 0.13,
    b.z,
  )
  landing.visible = b.held
  landing.position.set(b.x, landingHeight(b.x) + 0.01, b.z)
  landing.material.color.set(
    b.destination === 'hole' ? 0x47ffce : b.destination ? 0xffd785 : 0xfe8260,
  )
  const drop = { good: d.floor - d.head, poor: 0.003, clear: 0.38 }
  const edge = height() + drop[b.contact]
  blade.position.set(
    b.x,
    motion?.kind === 'contact'
      ? T.MathUtils.lerp(motion.edge, edge, ease)
      : edge,
    b.z,
  )
  blade.scale.z = b.tip.thickness / d.tip.thickness
  sight.visible = oblique && b.contact === 'clear' && !gripping
  sight.position.set(b.x, height() + 0.006, b.z)
  blade.rotation.y = b.rotation
  blade.children[0].material.color.set(
    { clear: 0xd98a34, good: 0x36b5a6, poor: 0xe45927 }[b.contact],
  )
  for (const id of ['fine', 'stock', 'tweezers'])
    button(id).ariaPressed = String(id === b.tool)
  const dressed = b.stock.thickness === d.tip.thickness
  button('stock').classList.toggle('dressed', dressed)
  button('dress').disabled = dressed || b.tool !== 'stock'
  button('dress').textContent = dressed ? 'Dressed' : 'Dress stock'
  renderer.render(scene, camera)
}
Object.defineProperty(window, 'observation', {
  get() {
    const { x, y, z } = work.position
    return {
      study: [...study],
      angle: b.angle,
      thickness: blade.children[0].geometry.parameters.depth * blade.scale.z,
      lift: b.lift,
      rotation: b.rotation,
      contact: b.contact,
      marks: structuredClone(b.marks),
      axis: camera.project(x, y + d.head, z),
      hole: camera.project(0, d.surface, 0),
      north: camera.project(d.tray.x, d.tray.floor, -0.55),
      south: camera.project(d.tray.x, d.tray.floor, 0.55),
      location: b.location,
      moving: !!motion,
      position: work.position.toArray(),
      fixed: fixed.matrixWorld.toArray(),
      count: scene.getObjectsByProperty('name', 'WorkingScrew').length,
    }
  },
})

let pointer = null,
  remainder = 0,
  mode
function release() {
  const wasDown = b.contact !== 'clear'
  b.release()
  remainder = 0
  if (pointer !== null && canvas.hasPointerCapture(pointer))
    canvas.releasePointerCapture(pointer)
  pointer = null
  if (wasDown) animate('contact')
  else draw()
}
function aim(event) {
  const point = camera.intersect(event.clientX, event.clientY, b)
  b.aim(point.x, point.z)
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointermove = (e) => {
  // Wheel events do not reliably carry mouse button state in Chromium.
  if (pointer !== null && !(e.buttons & 2)) release()
  if (pointer === null) {
    aim(e)
    draw()
  }
}
canvas.onpointerdown = (e) => {
  if (b.tool === 'tweezers') {
    if (e.button !== 0) return
    const held = b.held
    // Only movement changes a held screw’s aim. Drop where the ring is.
    if (!held) aim(e)
    const action = b.handle()
    if (held !== b.held) animate('move')
    else if (action) animate(action)
    else draw()
    return
  }
  if (e.button !== 2) return
  e.preventDefault()
  canvas.focus()
  // Keep the previous world aim when the work rises under a stationary pointer.
  b.press()
  remainder = 0
  pointer = e.pointerId
  canvas.setPointerCapture(pointer)
  animate('contact')
}
canvas.onpointerup = canvas.onlostpointercapture = release
canvas.addEventListener('blur', release)
function cancel() {
  release()
  b.cancel()
  motion = null
  draw()
}
window.addEventListener('blur', cancel)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cancel()
})
canvas.onpointercancel = cancel
for (const id of ['fine', 'stock', 'tweezers'])
  button(id).onclick = () => {
    release()
    b.select(id)
    motion = null
    draw()
  }
button('dress').onclick = () => {
  release()
  b.dress()
  draw()
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (mode !== e.deltaMode) remainder = 0
    mode = e.deltaMode
    remainder -= e.deltaY / [100, 3, 1][mode]
    const steps = Math.trunc(remainder)
    remainder -= steps
    b.turn(steps)
    if (pointer !== null && b.contact === 'clear') release()
    else draw()
  },
  { passive: false },
)
button('undo').onclick = () => {
  release()
  motion = null
  b.undo()
  draw()
}
button('reset').onclick = () => {
  release()
  motion = null
  b.reset()
  draw()
}
button('top').onclick = () => {
  oblique = false
  frame()
}
button('side').onclick = () => {
  oblique = true
  frame()
}
button('in').onclick = () => {
  zoom = Math.min(3, zoom + 1)
  frame()
}
button('out').onclick = () => {
  zoom = Math.max(-2, zoom - 1)
  frame()
}
window.addEventListener('resize', frame)
frame()
document.body.classList.add('ready')
