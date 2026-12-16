import test from 'node:test'
import assert from 'node:assert/strict'
import { Bench, dimensions as d, fit } from './mechanics.js'

test('half-turn symmetry, angle, offset, edge length and thickness', () => {
  const check = (angle, x = 0, tip = {}) =>
    fit(x, 0, angle, { ...d.tip, ...tip })
  assert.equal(check(Math.PI + 0.01), 'good')
  assert.equal(check(0.2), 'poor')
  assert.equal(check(0, 0.3), 'poor')
  for (const tip of [
    { width: 2 },
    { width: 0.4 },
    { thickness: 0.4 },
    { thickness: 0.03 },
  ])
    assert.equal(check(0, 0, tip), 'poor')
  assert.equal(check(0, 3), 'clear')
})

test('miss and free spin cannot engage or damage', () => {
  const b = new Bench()
  b.aim(3, 0)
  b.press()
  b.aim(0, 0)
  b.turn(2)
  assert.equal(b.contact, 'clear')
  assert.equal(b.angle, 0)
  assert.equal(b.marks.length, 0)
})

function engaged() {
  const b = new Bench()
  b.aim(0, 0)
  b.press()
  return b
}

test('reversible turns, release, resume, stops and undo by engagement', () => {
  const b = engaged()
  b.turn(3)
  const { angle, lift } = b
  assert.ok(angle > 0 && lift > 0)
  b.release()
  assert.equal(b.lift, lift)
  b.press()
  b.turn(-1)
  assert.ok(b.angle < angle && b.lift < lift)
  b.turn(500)
  assert.equal(b.lift, d.travel)
  assert.equal(b.angle, b.rotation)
  b.turn(-500)
  assert.equal(b.angle, 0)
  assert.equal(b.lift, 0)
  b.undo()
  assert.equal(b.angle, angle)
  assert.equal(b.contact, 'clear')
})

test('slip persists, repeats deterministically and undoes without losing progress', () => {
  const b = engaged()
  b.turn(3)
  b.release()
  const { angle } = b
  b.turn(2)
  function slip() {
    b.aim(0, 0)
    const error = b.rotation
    b.press()
    assert.equal(b.contact, 'poor')
    assert.equal(b.rotation, error)
    b.turn(1)
    assert.equal(b.contact, 'clear')
    assert.equal(b.angle, angle)
    assert.equal(b.marks.length, 1)
    return structuredClone(b.marks)
  }
  const marks = slip()
  b.turn(1)
  assert.deepEqual(b.marks, marks)
  assert.equal(b.angle, angle)
  b.undo()
  assert.equal(b.angle, angle)
  assert.equal(b.marks.length, 0)
  b.turn(-1)
  assert.deepEqual(slip(), marks)
  b.reset()
  b.undo()
  assert.deepEqual(b, new Bench())
})

test('repeated poor presses, old marks, locked aim and no empty undo', () => {
  const b = engaged()
  b.turn(2)
  b.release()
  const angle = b.angle
  b.aim(0.35, 0.2)
  b.press()
  b.aim(0, 0)
  assert.equal(b.x, 0.35)
  b.turn(-1)
  const first = structuredClone(b.marks)
  b.aim(-0.35, -0.2)
  b.press()
  b.turn(1)
  assert.equal(b.marks.length, 2)
  b.undo()
  assert.deepEqual(b.marks, first)
  b.aim(0, 0)
  b.press()
  b.release()
  b.undo()
  assert.equal(b.angle, angle)
  assert.deepEqual(b.marks, [])
})

test('dressed dimensions determine actual engagement', () => {
  const b = new Bench()
  b.tip.thickness = d.slot + 0.01
  b.aim(0, 0)
  b.press()
  b.turn(1)
  assert.equal(b.angle, 0)
  assert.equal(b.marks.length, 1)
  b.undo()
  b.tip.thickness = d.tip.thickness
  b.aim(0, 0)
  b.press()
  b.turn(1)
  assert.ok(b.angle > 0)
})

test('stock blade must be dressed, selection cancels contact and preserves dressing', () => {
  const b = engaged()
  b.select('stock')
  assert.equal(b.contact, 'clear')
  b.press()
  assert.equal(b.contact, 'poor')
  const before = b.tip.thickness
  b.dress()
  assert.equal(b.contact, 'clear')
  b.select('fine')
  b.select('stock')
  assert.ok(b.tip.thickness < before)
  b.press()
  assert.equal(b.contact, 'good')
  b.reset()
  b.select('stock')
  assert.equal(b.tip.thickness, before)
})

test('captive resistance, pickup cancellation, placement and undo preserve one screw', () => {
  const b = engaged()
  b.turn(24)
  b.select('tweezers')
  b.handle()
  assert.equal(b.location, 'threaded')
  assert.equal(b.lift, d.travel / 2)
  b.select('fine')
  b.press()
  b.turn(24)
  b.select('tweezers')
  b.handle()
  b.aim(-4, 0)
  assert.equal(b.location, 'held')
  assert.equal(b.position.x, -4)
  b.undo()
  assert.equal(b.location, 'loose')
  assert.equal(b.position.x, 0)
  b.aim(0, 0)
  b.handle()
  b.aim(-4, 0.45)
  b.handle()
  const parked = b.position
  assert.equal(parked.z, 0.45)
  b.handle()
  b.aim(0, 0)
  b.select('fine')
  assert.deepEqual(b.position, parked)
  b.undo()
  assert.equal(b.location, 'loose')
  b.select('tweezers')
  b.handle()
  b.reset()
  b.undo()
  assert.deepEqual(b, new Bench())
})

test('only a bounded return threads, even a close miss cannot tighten', () => {
  const b = engaged()
  b.turn(48)
  for (const x of [d.returnRadius + 0.01, d.returnRadius - 0.01]) {
    b.select('tweezers')
    b.handle()
    b.aim(8, 8)
    b.handle()
    assert.equal(b.location, 'held')
    b.aim(x, 0)
    b.handle()
    b.select('fine')
    b.aim(b.position.x, 0)
    b.press()
    b.turn(-48)
    assert.equal(b.lift, x > d.returnRadius ? d.travel : 0)
  }
})

test('changing camera and zoom while carrying preserves aim, cancel returns to pickup', async () => {
  const { Inspection } = await import('./camera.js')
  const camera = new Inspection()
  const b = engaged()
  b.turn(48)
  b.select('tweezers')
  b.handle()
  b.aim(-4, 0.35)
  const before = b.position
  for (const oblique of [true, false]) {
    for (const zoom of [-2, 0, 1]) {
      camera.frame(1280, 720, oblique, zoom)
      const pixel = camera.project(-4, d.tray.floor, 0.35)
      const { x, z } = camera.intersect(...pixel, b)
      assert.ok(Math.abs(x + 4) < 1e-6 && Math.abs(z - 0.35) < 1e-6)
      assert.deepEqual(b.position, before)
    }
  }
  b.cancel()
  assert.equal(b.location, 'loose')
  assert.equal(b.position.x, 0)
  b.select('fine')
  b.aim(0, 0)
  b.press()
  b.cancel()
  b.turn(-1)
  assert.equal(b.lift, d.travel)
})

test('edge pickup centres the preview until movement chooses a new landing', () => {
  const b = engaged()
  b.turn(48)
  b.select('tweezers')
  function place(x, z, destination, y) {
    assert.equal(b.location, 'held')
    assert.equal(b.destination, destination)
    assert.deepEqual(b.position, { x, y: 1.48, z })
    b.handle()
    assert.equal(b.location, destination === 'hole' ? 'loose' : 'resting')
    assert.deepEqual(b.position, { x, y, z })
  }
  b.aim(0.45, 0)
  b.handle()
  place(0, 0, 'hole', d.travel)
  b.handle()
  b.aim(-4, 0.3)
  place(-4, 0.3, 'tray', d.tray.floor + d.shaft)
  b.aim(-3.4, 0.3)
  b.handle()
  place(-4, 0.3, 'tray', d.tray.floor + d.shaft)
  b.handle()
  b.aim(0.45, 0)
  place(0.45, 0, 'bridge', d.surface + d.shaft)
})
