import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { serve } from './server.js'

test('mouse practice and visible recovery at laptop width', async (t) => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  })
  t.after(() => browser.close())
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => assert.fail(e.message))
  await page.goto('http://127.0.0.1:' + server.address().port)
  const state = () => page.evaluate(() => window.observation)
  const { mouse } = page
  const aim = async () => mouse.move(...(await state()).axis)
  const down = () => mouse.down({ button: 'right' })
  const up = () => mouse.up({ button: 'right' })
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).click()
  async function spin(n) {
    await mouse.wheel(0, -100 * n)
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
  }
  await mkdir('frames', { recursive: true })
  const shot = async (name) =>
    PNG.sync.read(await page.screenshot({ path: 'frames/' + name + '.png' }))
  await aim()
  await spin(1)
  assert.ok((await state()).rotation > 0)
  assert.equal((await state()).angle, 0)
  await spin(-1)
  await down()
  assert.equal((await state()).contact, 'good')
  await shot('contact')
  await spin(4)
  await up()
  const partial = await state()
  assert.ok(partial.lift > 0)
  await down()
  await spin(-1)
  assert.ok((await state()).angle < partial.angle)
  await spin(1)
  await up()
  await spin(3)
  const error = (await state()).rotation
  async function frames(label) {
    const pair = []
    for (const view of ['Overhead', 'Oblique']) {
      await click(view)
      await mouse.move(1120, 590)
      pair.push(await shot(label + '-' + view))
      assert.equal((await state()).lift, partial.lift)
    }
    return pair
  }
  const clean = await frames('clean')
  await aim()
  await down()
  assert.equal((await state()).contact, 'poor')
  assert.equal((await state()).rotation, error)
  await shot('poor')
  await spin(1)
  const slipped = await state()
  assert.equal(slipped.contact, 'clear')
  assert.equal(slipped.marks.length, 1)
  assert.equal(slipped.angle, partial.angle)
  await shot('slip')
  await spin(1)
  await up()
  assert.equal((await state()).angle, partial.angle)
  await spin(-1)
  const marked = await frames('marked')
  await click('Zoom in')
  assert.equal((await state()).angle, partial.angle)
  await click('Zoom out')
  await click('Undo')
  assert.equal((await state()).marks.length, 0)
  const restored = await frames('restored')
  for (const i of [0, 1]) {
    const { data, width } = clean[i]
    let changed = 0,
      min = 255,
      max = 0
    for (let y = 140; y < 590; y++)
      for (let x = 250; x < 790; x++) {
        const k = (y * width + x) * 4
        min = Math.min(min, data[k])
        max = Math.max(max, data[k])
        if (Math.abs(data[k] - marked[i].data[k]) > 28) {
          assert.ok(Math.hypot(x - partial.axis[0], y - partial.axis[1]) < 200)
          changed++
        }
        assert.ok(Math.abs(data[k] - restored[i].data[k]) <= 2)
      }
    console.log({ i, min, max, changed })
    assert.ok(max - min > 100 && changed > 160)
  }
  await aim()
  await spin(-3)
  await down()
  assert.equal((await state()).contact, 'good')
  await mouse.move(400, 400)
  assert.equal((await state()).contact, 'good')
  await page.keyboard.press('Tab')
  assert.equal(
    await page
      .locator('canvas')
      .evaluate((el) => el === document.activeElement),
    false,
  )
  assert.equal((await state()).contact, 'clear')
  await spin(1)
  assert.equal((await state()).angle, partial.angle)
  await up()
  await aim()
  await spin(-1)
  await down()
  await spin(100)
  const loose = await state()
  assert.ok(loose.lift > partial.lift)
  await spin(1)
  assert.equal((await state()).angle, loose.angle)
  await up()
  await shot('loose')
  // Resume without moving the mouse despite the new height in oblique view.
  await down()
  await spin(-100)
  await spin(-1)
  await up()
  assert.equal((await state()).angle, 0)
  await mouse.move(150, 360)
  await down()
  await spin(1)
  await up()
  assert.equal((await state()).marks.length, 0)
  await click('Reset')
  assert.equal((await state()).rotation, 0)
  assert.equal((await state()).lift, 0)
  assert.equal((await state()).angle, 0)
})
