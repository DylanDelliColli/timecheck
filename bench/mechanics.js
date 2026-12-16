// Millimetres, Y up, positive rotation loosens when viewed from above.
export const dimensions = {
  radius: 0.9,
  head: 0.32,
  floor: 0.15,
  slot: 0.22,
  pitch: 0.32,
  travel: 0.64,
  surface: 0,
  hole: 0.38,
  fixed: [2.55, -0.8],
  footprint: [
    [-1.42, 0],
    [-1.1, -1.06],
    [0.1, -1.42],
    [1.35, -1.64],
    [2.7, -2.05],
    [3.78, -1.18],
    [3.5, 0.1],
    [2, 0.65],
    [0.38, 1.44],
    [-0.95, 1.18],
  ],
  shaft: 0.98,
  tray: { x: -4, radius: 1.65, floor: -1.06 },
  returnRadius: 0.24,
  stockThickness: 0.3,
  tip: { width: 1.46, thickness: 0.14 },
}
const d = dimensions
const step = Math.PI / 12
const limit = Math.round((d.travel / d.pitch) * 24)

export function fit(x, z, error, tip) {
  const offset = Math.hypot(x, z)
  if (offset > d.radius) return 'clear'
  const span =
    tip.width * Math.abs(Math.sin(error)) +
    tip.thickness * Math.abs(Math.cos(error))
  return offset <= 0.1 &&
    span <= d.slot &&
    tip.width >= 1.3 * d.radius &&
    tip.width <= 1.9 * d.radius &&
    tip.thickness >= d.slot * 0.5
    ? 'good'
    : 'poor'
}

export class Bench {
  constructor() {
    this.reset()
  }
  reset() {
    this.history = []
    this.steps = 0
    this.rotation = 0
    this.marks = []
    this.tool = 'fine'
    this.fine = { ...d.tip }
    this.stock = { ...d.tip, thickness: d.stockThickness }
    this.held = false
    this.rest = null
    this.release()
    this.aim(-1.25, 0.95)
  }
  get tip() {
    return this.tool === 'stock' ? this.stock : this.fine
  }
  select(tool) {
    this.cancel()
    this.tool = tool
  }
  dress() {
    if (this.tool === 'stock') {
      this.release()
      this.stock.thickness = d.tip.thickness
    }
  }
  get location() {
    if (this.held) return 'held'
    if (this.rest) return 'resting'
    return this.steps === limit ? 'loose' : 'threaded'
  }
  get position() {
    if (this.held)
      return { x: this.x, y: d.surface + d.head + d.shaft + 0.18, z: this.z }
    return this.rest ?? { x: 0, y: d.surface + this.lift, z: 0 }
  }
  get destination() {
    const { x, z } = this
    const r = Math.hypot(x, z)
    if (r <= d.returnRadius) return 'hole'
    if (r <= 0.65) return 'bridge'
    if (Math.hypot(x - d.tray.x, z) <= d.tray.radius - d.radius) return 'tray'
    return null
  }
  handle() {
    if (this.tool !== 'tweezers') return
    if (!this.held) {
      const { x, z } = this.position
      if (Math.hypot(this.x - x, this.z - z) > d.radius) return
      if (this.steps !== limit) return 'resist'
      this.aim(x, z)
      this.held = true
    } else if (this.destination) {
      this.save()
      this.held = false
      const base = this.destination === 'tray' ? d.tray.floor : d.surface
      this.rest =
        this.destination === 'hole'
          ? null
          : { x: this.x, y: base + d.shaft, z: this.z }
    }
  }
  cancel() {
    this.release()
    this.held = false
  }
  get angle() {
    return this.steps * step
  }
  get lift() {
    return (this.steps * d.pitch) / 24
  }
  aim(x, z) {
    if (this.contact === 'clear') Object.assign(this, { x, z })
  }
  press() {
    if (this.rest || this.tool === 'tweezers') return
    this.contact = fit(this.x, this.z, this.rotation - this.angle, this.tip)
    if (this.contact === 'good') {
      this.x = this.z = 0
      this.rotation =
        this.angle +
        Math.round((this.rotation - this.angle) / Math.PI) * Math.PI
    }
  }
  release() {
    this.contact = 'clear'
    this.saved = false
  }
  save() {
    this.history.push({
      rest: this.rest,
      steps: this.steps,
      marks: [...this.marks],
    })
    this.saved = true
  }
  undo() {
    if (this.held) return this.cancel()
    this.release()
    Object.assign(this, this.history.pop())
  }
  turn(n) {
    if (this.tool === 'tweezers' || !n) return
    if (this.contact === 'clear') {
      this.rotation += n * step
    } else if (this.contact === 'poor') {
      this.save()
      // Score a land on the side of the miss, in screw coordinates.
      const c = Math.cos(this.angle),
        s = Math.sin(this.angle)
      const side = Math.sign(this.x * s + this.z * c) || Math.sign(n)
      const along = Math.sign(this.x * c - this.z * s) || Math.sign(n)
      this.marks.push({ side, along })
      this.release()
      this.aim(
        d.radius * (along * c + side * s),
        d.radius * (side * c - along * s),
      )
    } else {
      const next = Math.max(0, Math.min(limit, this.steps + n))
      if (next !== this.steps && !this.saved) this.save()
      this.rotation =
        next * step +
        Math.round((this.rotation - this.angle) / Math.PI) * Math.PI
      this.steps = next
    }
  }
}
