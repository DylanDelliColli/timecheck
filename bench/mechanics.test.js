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
