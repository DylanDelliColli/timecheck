import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { serve } from './server.js'

test('mouse practice and visible recovery at laptop and desktop widths', async (t) => {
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
  await page.waitForFunction(
    () => window.observation?.study.includes('Ruby1'),
    null,
    { timeout: 5000 },
  )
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
  const shot = async (name) => {
    await page.waitForFunction(() => !window.observation.moving)
    return PNG.sync.read(
      await page.screenshot({ path: 'frames/' + name + '.png' }),
    )
  }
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
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height })
      for (const view of ['Overhead', 'Oblique']) {
        await click(view)
        await mouse.move(width - 160, height - 160)
        const image = await shot([label, view, width].join('-'))
        const { axis, lift } = await state()
        assert.equal(lift, partial.lift)
        pair.push({ image, axis })
      }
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
  for (const [i, { image, axis }] of clean.entries()) {
    const { data, width, height } = image
    let changed = 0,
      min = 255,
      max = 0
    for (let y = 80; y < height - 80; y++)
      for (let x = 0; x < width; x++) {
        const k = (y * width + x) * 4
        min = Math.min(min, data[k])
        max = Math.max(max, data[k])
        if (Math.abs(data[k] - marked[i].image.data[k]) > 28) {
          assert.ok(Math.hypot(x - axis[0], y - axis[1]) < 0.12 * height)
          changed++
        }
        assert.ok(Math.abs(data[k] - restored[i].image.data[k]) <= 2)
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

test('prepare, reverse, carry, miss, refit and repeat with the mouse', async (t) => {
  await mkdir('frames', { recursive: true })
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForFunction(
    () => window.observation?.study.includes('Ruby1'),
    null,
    { timeout: 5000 },
  )
  const { mouse } = page
  const read = () => page.evaluate(() => window.observation)
  const fixed = (await read()).fixed
  const check = async (location) => {
    await page.waitForFunction(() => !window.observation.moving)
    const state = await read()
    assert.equal(state.location, location)
    assert.equal(state.count, 1)
    assert.deepEqual(state.fixed, fixed)
    assert.ok(fixed.length)
    return state
  }
  const click = (id) => page.locator('#' + id).click()
  const target = async (key) => mouse.move(...(await read())[key])
  async function handle(key) {
    await target(key)
    await mouse.down()
    await mouse.up()
  }
  async function turn(n, contact = 'good') {
    await target('axis')
    await mouse.down({ button: 'right' })
    assert.equal((await read()).contact, contact)
    await mouse.wheel(0, -100 * n)
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await mouse.up({ button: 'right' })
  }
  async function frame(name) {
    const image = PNG.sync.read(
      await page.screenshot({ path: 'frames/' + name + '.png' }),
    )
    const [x, y] = (await read()).axis.map(Math.round)
    const pixels = []
    for (let j = -30; j <= 30; j++)
      for (let i = -30; i <= 30; i++)
        pixels.push(image.data[4 * ((y + j) * image.width + x + i) + 1])
    assert.ok(Math.max(...pixels) - Math.min(...pixels) > 80)
    assert.ok(
      await page.locator('button:visible').evaluateAll((buttons) =>
        buttons.every((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.left >= 0 &&
            r.top >= 0 &&
            r.right <= innerWidth &&
            r.bottom <= innerHeight &&
            document
              .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
              .closest('button') === b
          )
        }),
      ),
    )
  }
  await click('help')
  assert.ok(await page.locator('#guide').isVisible())
  await page.keyboard.press('Escape')
  await click('stock')
  await target('axis')
  await mouse.down({ button: 'right' })
  assert.equal((await read()).contact, 'poor')
  await check('threaded')
  await frame('stock')
  const thick = (await read()).thickness
  await mouse.up({ button: 'right' })
  await click('dress')
  assert.ok((await read()).thickness < thick)
  await turn(24)
  const halfway = await check('threaded')
  await click('side')
  await click('tweezers')
  await handle('axis')
  assert.equal((await check('threaded')).lift, halfway.lift)
  await click('stock')
  await turn(-1)
  assert.ok((await read()).lift < halfway.lift)
  let previous
  for (const [width, spot] of [
    [1280, 'north'],
    [1680, 'south'],
  ]) {
    await page.setViewportSize({ width, height: (width * 9) / 16 })
    await turn(60)
    await check('loose')
    await click('tweezers')
    await handle('axis')
    await check('held')
    await click('in')
    await click('top')
    await click('out')
    await check('held')
    await target(spot)
    await frame('carry-' + width)
    await handle(spot)
    const parked = await check('resting')
    assert.ok(parked.position[0] < -3)
    assert.notEqual(parked.position[2], previous)
    previous = parked.position[2]
    await mouse.move(width - 100, 510)
    await frame(spot)
    const [hx, hy] = parked.hole.map(Math.round)
    const empty = PNG.sync.read(await page.screenshot())
    const green = (dx) => empty.data[4 * (hy * width + hx + dx) + 1]
    assert.ok(green(58) - green(0) > 25, 'dark bore inside empty seat')
    assert.ok(
      green(-Math.round(width * 0.088)) - green(58) > 50,
      'seat contrasts with deck',
    )
    await click('stock')
    await turn(-48, 'clear')
    assert.deepEqual((await check('resting')).position, parked.position)
    await click('tweezers')
    await handle('axis')
    await click('undo')
    assert.deepEqual((await check('resting')).position, parked.position)
    await handle('axis')
    await click('side')
    await check('held')
    if (width === 1280) {
      // Miss the hole by roughly half a head radius, still on the seating face.
      const [x, y] = (await read()).hole
      await mouse.click(x + 45, y)
      const miss = await check('resting')
      assert.ok(miss.position[0] > 0.4)
      await click('stock')
      await turn(-1, 'clear')
      assert.deepEqual((await check('resting')).position, miss.position)
      await turn(1, 'clear')
      await click('tweezers')
      await handle('axis')
      await check('held')
    }
    await target('hole')
    await frame('return-' + width)
    await handle('hole')
    await check('loose')
    await click('stock')
    await turn(-48)
    assert.deepEqual((await check('threaded')).position, [0, 0, 0])
    await mouse.move(width - 100, 510)
    await frame('flush-' + width)
  }
  await turn(48)
  await click('tweezers')
  await handle('axis')
  await page.keyboard.press('Escape')
  await check('loose')
  await handle('axis')
  await click('reset')
  assert.deepEqual((await check('threaded')).position, [0, 0, 0])
})

test('missing or corrupt study stops practice visibly', async (t) => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage()
  for (const status of [404, 200]) {
    await page.route('**/study.glb', (r) =>
      r.fulfill({ status, body: 'invalid' }),
    )
    await page.goto('http://127.0.0.1:' + server.address().port)
    await page.getByRole('alert').waitFor({ timeout: 5000 })
    assert.match(await page.getByRole('alert').textContent(), /train bridge/i)
    assert.equal(await page.evaluate(() => window.observation), undefined)
    assert.equal(await page.locator('button:visible:enabled').count(), 0)
  }
})

test('stationary second press drops at the visible landing ring', async (t) => {
  const server = await serve()
  t.after(() => server.close())
  const browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(5000)
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForFunction(() => window.observation?.study.includes('Ruby1'))
  const { mouse } = page
  const settled = async () => {
    await page.waitForFunction(() => !window.observation.moving)
    return page.evaluate(() => window.observation)
  }
  const tap = async () => {
    await mouse.down()
    await mouse.up()
    return settled()
  }
  // Sample the right edge of the rendered ring, about 20 px from its centre.
  async function ring(x, y, rgb) {
    const { data, width } = PNG.sync.read(await page.screenshot())
    const i = 4 * (width * y + x + 20)
    const pixel = [...data.subarray(i, i + 3)]
    assert.ok(pixel.every((v, j) => Math.abs(v - rgb[j]) < 5), String(pixel))
  }
  const turquoise = [71, 255, 206]
  const gold = [255, 215, 133]
  await mouse.move(741, 384)
  await mouse.down({ button: 'right' })
  await mouse.wheel(0, -4800)
  await page.waitForFunction(() => window.observation.location === 'loose')
  await mouse.up({ button: 'right' })
  await page.locator('#tweezers').click()
  const loose = await settled()

  async function repeat(origin, x, y, ringY, color) {
    await mouse.move(x, y)
    const held = await tap()
    assert.equal(held.location, 'held')
    const [px, , pz] = origin.position
    assert.deepEqual(held.position, [px, 1.48, pz])
    await ring(Math.round(origin.axis[0]), ringY, color)
    const dropped = await tap()
    assert.equal(dropped.location, origin.location, `pickup at (${x}, ${y})`)
    assert.deepEqual(dropped.position, origin.position)
  }
  for (const view of ['top', 'side']) {
    await page.locator('#' + view).click()
    const y = view === 'top' ? 384 : 313
    for (const x of [741, 786]) await repeat(loose, x, y, 384, turquoise)
  }

  // Switch views with the keyboard so the pointer stays on the raised head.
  await mouse.move(741, 313)
  assert.equal((await tap()).location, 'held')
  await page.locator('#top').press('Enter')
  await ring(741, 384, turquoise)
  assert.deepEqual((await tap()).position, loose.position)
  await mouse.move(741, 384)
  await tap()
  await mouse.move(100, 384)
  await ring(100, 384, [254, 130, 96])
  assert.equal((await tap()).location, 'held')
  await mouse.move(320, 384)
  await ring(320, 384, gold)
  const parked = await tap()
  assert.equal(parked.location, 'resting')
  assert.ok(Math.abs(parked.position[0] + 4) < 0.01)
  for (const view of ['top', 'side']) {
    await page.locator('#' + view).click()
    const [y, ringY] = view === 'top' ? [384, 384] : [366, 463]
    for (const x of [320, 380]) await repeat(parked, x, y, ringY, gold)
  }
  await mouse.move(320, 366)
  await tap()
  await mouse.move(741, 384)
  await ring(741, 384, turquoise)
  assert.deepEqual((await tap()).position, loose.position)
  await page.locator('#undo').click()
  assert.deepEqual((await settled()).position, parked.position)
})
