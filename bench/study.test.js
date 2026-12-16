import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3, Box3 } from 'three'
import { Bench, dimensions as d } from './mechanics.js'
import { assembly, driver, scratch } from './parts.js'

const asset = (name) =>
  readFile(new URL('public/models/study.' + name, import.meta.url))
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.0001, a + ' ≠ ' + b)
function surface(object, x, z) {
  object.updateMatrixWorld(true)
  return new Raycaster(
    new Vector3(x, 3, z),
    new Vector3(0, -1, 0),
  ).intersectObject(object)[0]?.point.y
}

test('exported seat, cutting edge and slot agree throughout reversible motion', async () => {
  const metadata = JSON.parse(await asset('json'))
  assert.deepEqual(metadata.dimensions, d)
  const { working, fixed, bridge } = await assembly(
    new Uint8Array(await asset('glb')).buffer,
  )
  near(fixed.position.x, d.fixed[0])
  near(fixed.position.z, d.fixed[1])
  near(surface(bridge, 0.7, 0), d.surface)
  assert.equal(surface(bridge, 0, 0), undefined)
  near(surface(working, 0, 0), d.floor)
  near(surface(working, 0, 0.4), d.head)
  const b = new Bench()
  b.aim(0, 0)
  b.press()
  assert.equal(b.contact, 'good')
  const edge = driver(b.tip).children[0]
  const box = new Box3().setFromObject(edge)
  near(box.max.x * 2, metadata.measured.edgeWidth)
  near(box.max.z * 2, metadata.measured.edgeThickness)
  near(box.min.y, 0)
  for (const sign of [-1, 1]) {
    near(surface(working, sign * box.max.x, sign * box.max.z), d.floor)
    near(surface(working, 0, (sign * d.stockThickness) / 2), d.head)
  }
  for (const steps of [7, 41, -48]) {
    b.turn(steps)
    working.rotation.y = b.angle
    working.position.y = b.lift
    near(surface(working, 0, 0), d.floor + b.lift)
    near(
      surface(working, 0.4 * Math.sin(b.angle), 0.4 * Math.cos(b.angle)),
      d.head + b.lift,
    )
  }
  near(surface(working, 0, 0), d.floor)
})

test('all scratch vertices sit just above flat steel in each quadrant', async () => {
  const { working } = await assembly(new Uint8Array(await asset('glb')).buffer)
  for (const side of [-1, 1])
    for (const along of [-1, 1]) {
      const mark = scratch({ side, along })
      for (const face of mark.children) {
        const p = face.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          const v = face.localToWorld(new Vector3().fromBufferAttribute(p, i))
          const y = surface(working, v.x, v.z)
          near(y, d.head)
          assert.ok(v.y > y && v.y - y < 0.005)
        }
      }
    }
})
