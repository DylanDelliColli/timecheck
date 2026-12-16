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
    this.tip = { ...d.tip }
    this.release()
    this.aim(-1.25, 0.95)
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
    this.history.push({ steps: this.steps, marks: [...this.marks] })
    this.saved = true
  }
  undo() {
    this.release()
    Object.assign(this, this.history.pop())
  }
  turn(n) {
    if (!n) return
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
