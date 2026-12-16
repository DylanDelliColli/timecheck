import assert from 'node:assert/strict'
import { mkdir, rename } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { serve } from './server.js'

const dir = resolve('frames/capture')
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const server = await serve()
try {
  for (const name of ['cycle', 'recovery']) await record(name)
} finally {
  server.close()
  await browser.close()
}

async function record(name) {
  const viewport = { width: 1280, height: 720 }
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir, size: viewport },
  })
  const page = await context.newPage()
  const { mouse } = page
  const state = () => page.evaluate(() => window.observation)
  const pause = async (ms = 450) => {
    await page.waitForFunction(
      () => window.observation && !window.observation.moving,
    )
    await page.waitForTimeout(ms)
    assert.equal((await state()).count, 1)
  }
  const click = (id) => page.locator('#' + id).click()
  const target = async (key, steps = 1) =>
    mouse.move(...(await state())[key], { steps })
  const inspect = async (label) => {
    await pause()
    await page.screenshot({ path: resolve(dir, label + '.png') })
  }
  async function engage(fit = 'good') {
    await target('axis')
    await mouse.down({ button: 'right' })
    await pause()
    assert.equal((await state()).contact, fit)
  }
  async function turn(steps) {
    await mouse.wheel(0, -100 * steps)
    await pause(160)
  }
  async function lift() {
    await mouse.up({ button: 'right' })
    await pause(250)
  }
  async function handle(key, location) {
    await target(key, location === 'held' ? 1 : 6)
    await pause(220)
    await mouse.down()
    await mouse.up()
    await pause()
    assert.equal((await state()).location, location)
  }
  await page.goto('http://127.0.0.1:' + server.address().port)
  await pause()
  const fixed = (await state()).fixed
  if (name === 'cycle') {
    await click('side')
    await engage()
    for (let i = 0; i < 8; i++) await turn(6)
    await lift()
    assert.equal((await state()).location, 'loose')
    await click('top')
    await click('tweezers')
    await handle('axis', 'held')
    await handle('north', 'resting')
    await mouse.move(480, 430)
    await inspect('parked')
    await handle('axis', 'held')
    await handle('hole', 'loose')
    await click('fine')
    await click('side')
    await engage()
    for (let i = 0; i < 8; i++) await turn(-6)
    await lift()
    await mouse.move(430, 450)
    await inspect('seated')
    assert.deepEqual((await state()).position, [0, 0, 0])
  } else {
    await click('in')
    await engage()
    await turn(5)
    await turn(5)
    await lift()
    const partial = await state()
    await turn(4)
    await engage('poor')
    await turn(1)
    await lift()
    assert.equal((await state()).marks.length, 1)
    await mouse.move(335, 470)
    await inspect('score')
    await click('side')
    await inspect('score-side')
    await click('undo')
    await inspect('restored')
    assert.equal((await state()).lift, partial.lift)
    assert.equal((await state()).marks.length, 0)
    await target('axis')
    await turn(-4)
    await engage()
    for (const n of [6, 6, 6, 6, 6, 6, 2]) await turn(n)
    await lift()
    await mouse.move(335, 470)
    await inspect('retry')
    assert.equal((await state()).location, 'loose')
  }
  assert.deepEqual((await state()).fixed, fixed)
  assert.equal((await state()).marks.length, 0)
  await pause()
  await context.close()
  const path = resolve(dir, name + '.webm')
  await rename(await page.video().path(), path)
  console.log(path)
}
