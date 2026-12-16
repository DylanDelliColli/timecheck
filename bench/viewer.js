import * as T from './node_modules/three/build/three.module.js'
import { Bench, dimensions as d } from './mechanics.js'
import { studio, assembly, driver, scratch } from './parts.js'

const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
studio(scene)
const work = assembly(scene)
const b = new Bench()
const blade = driver(b.tip)
// With the blade raised the cutting edge appears above its point of contact.
const sight = new T.Mesh(
  new T.RingGeometry(0.032, 0.048, 32),
  new T.MeshBasicMaterial({ color: 0xffc16a }),
)
sight.rotation.x = -Math.PI / 2
scene.add(blade, sight)
const camera = new T.OrthographicCamera()
let oblique = false,
  zoom = 0
const button = (id) => document.getElementById(id)
function frame() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  const halfHeight =
    Math.max(2.55, (3.9 * innerHeight) / innerWidth) / 1.22 ** zoom
  const halfWidth = (halfHeight * innerWidth) / innerHeight
  Object.assign(camera, {
    left: -halfWidth,
    right: halfWidth,
    top: halfHeight,
    bottom: -halfHeight,
  })
  camera.position.set(0.85, 10, oblique ? 10 : 0)
  camera.up.set(0, 0, -1)
  camera.lookAt(0.85, 0, 0)
  camera.updateProjectionMatrix()
  button('top').ariaPressed = String(!oblique)
  button('side').ariaPressed = String(oblique)
  draw()
}
const height = () => d.surface + b.lift + d.head
const scars = new T.Group()
work.add(scars)
function draw() {
  work.position.y = d.surface + b.lift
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
  const drop = { good: d.floor - d.head, poor: 0.003, clear: 0.38 }
  blade.position.set(b.x, height() + drop[b.contact], b.z)
  sight.visible = oblique && b.contact === 'clear'
  sight.position.set(b.x, height() + 0.006, b.z)
  blade.rotation.y = b.rotation
  blade.children[0].material.color.set(
    { clear: 0xd98a34, good: 0x36b5a6, poor: 0xe45927 }[b.contact],
  )
  renderer.render(scene, camera)
}
Object.defineProperty(window, 'observation', {
  get() {
    const p = new T.Vector3(0, height(), 0).project(camera)
    return {
      angle: b.angle,
      lift: b.lift,
      rotation: b.rotation,
      contact: b.contact,
      marks: structuredClone(b.marks),
      axis: [((1 + p.x) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2],
    }
  },
})

let pointer = null,
  remainder = 0,
  mode
function release() {
  b.release()
  remainder = 0
  if (pointer !== null && canvas.hasPointerCapture(pointer))
    canvas.releasePointerCapture(pointer)
  pointer = null
  draw()
}
function aim(event) {
  const ray = new T.Raycaster()
  ray.setFromCamera(
    {
      x: (2 * event.clientX) / innerWidth - 1,
      y: 1 - (2 * event.clientY) / innerHeight,
    },
    camera,
  )
  const point = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), -height()),
    new T.Vector3(),
  )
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
  if (e.button !== 2) return
  e.preventDefault()
  canvas.focus()
  // Keep the previous world aim when the work rises under a stationary pointer.
  b.press()
  remainder = 0
  pointer = e.pointerId
  canvas.setPointerCapture(pointer)
  draw()
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    release
canvas.addEventListener('blur', release)
window.addEventListener('blur', release)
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
  b.undo()
  draw()
}
button('reset').onclick = () => {
  release()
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
