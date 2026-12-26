import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { checkTransitions } from './transitions.mjs'
import { checkFlow } from './flow.mjs'
const server = await createServer({ server: { host: '127.0.0.1', port: 5198 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
  await checkTransitions(browser, server.resolvedUrls.local[0])
  await checkFlow(browser, server.resolvedUrls.local[0])
  for (const mode of ['desktop', 'phone', 'keyboard', 'reduced']) {
    const phone = mode === 'phone',
      reduced = mode === 'reduced',
      capture = phone || mode === 'desktop'
    const dir = 'shots/' + mode
    if (capture) fs.mkdirSync(dir, { recursive: true })
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: phone,
      isMobile: phone,
      deviceScaleFactor: phone ? 2 : 1,
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300))
    })
    await page.goto(server.resolvedUrls.local[0] + '?debug', { waitUntil: 'networkidle' })
    await page.waitForFunction(() => window.book)
    await page.evaluate(() => book.pause(true))
    if (capture) {
      const steer = phone ? 'Drag anywhere to steer' : 'Move the mouse to steer'
      const hint = () => page.locator('#hint').textContent()
      await page.evaluate(() => {
        book.jump(1)
        book.advance(3.7)
      })
      assert.equal(await hint(), steer)
      await page.keyboard.down('ArrowLeft')
      await page.evaluate(() => book.advance(0.5))
      assert.equal(await hint(), steer)
      await page.evaluate(() => book.advance(0.6))
      await page.keyboard.up('ArrowLeft')
      assert.equal(await hint(), 'Fly through the ring to deliver a letter')
      await page.evaluate(() => book.advance(7.7))
      assert.equal(await hint(), '')
      await page.evaluate(() => book.advance(0.4))
      assert.equal(await hint(), steer)
      await page.keyboard.down('ArrowRight')
      await page.evaluate(() => book.advance(1.1))
      await page.keyboard.up('ArrowRight')
      assert.equal(await hint(), '')
    }
    await page.locator('#audio').click()
    assert.equal(await page.locator('#audio').getAttribute('aria-label'), 'Unmute')
    await page.locator('#audio').click()
    await page.locator('#restart').click()
    await page.mouse.move(2, 2)
    assert.equal(
      await page.locator('#restart').evaluate((e) => getComputedStyle(e).outlineStyle),
      'none',
    )
    let run = 0,
      stars = 0
    const state = () => page.evaluate(() => book.state)
    async function advance(seconds) {
      run += seconds
      await page.evaluate((t) => book.advance(t), seconds)
    }
    async function frame(name) {
      if (!capture) return
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      await page.screenshot({ path: dir + '/' + name + '.png', scale: 'css' })
    }
    if (!capture) {
      // Dispatch key transitions and integrate time inside Chrome to avoid thousands of round trips.
      const result = await page.evaluate((reduced) => {
        const keys = new Set()
        let delivered = [],
          elapsed = 0,
          last = -1
        for (let i = 0; i < 3200; i++) {
          const s = book.state
          if (s.phase === 'end') return { delivered, elapsed, phase: s.phase }
          if (s.phase === 'lit' && last !== s.level) {
            last = s.level
            delivered.push(s.count)
          }
          const [x, y] = reduced ? [s.gx - s.px, s.gy - s.py] : s.delta
          const dead = reduced ? 0.1 : 0.05
          for (const [key, want] of [
            ['ArrowLeft', x < -dead],
            ['ArrowRight', x > dead],
            ['ArrowUp', y > dead],
            ['ArrowDown', y < -dead],
          ]) {
            const down = s.phase === 'fly' && want
            if (keys.has(key) === down) continue
            if (down) keys.add(key)
            else keys.delete(key)
            window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: key }))
          }
          book.advance(0.12)
          elapsed += 0.12
        }
        return { delivered, elapsed, ...book.state }
      }, reduced)
      console.log(mode, result)
      assert.deepEqual(result.delivered, [6, 6, 7])
      assert.equal(result.phase, 'end')
      assert.deepEqual(errors, [])
      await page.close()
      continue
    }
    for (const [t, name] of [
      [0.28, '01-opening'],
      [0.92, '02-cover'],
      [0.74, '03-unfold-1'],
      [0.26, '04-unfold-2'],
      [0.27, '05-unfold-3'],
      [0.72, '06-town'],
    ]) {
      await advance(t)
      await frame(name)
    }
    for (const [level, total] of [6, 6, 7].entries()) {
      const name = ['town', 'tree', 'clocks'][level]
      assert.equal((await state()).level, level)
      await advance(1.42)
      await frame(name + '-dive')
      await advance(0.88)
      await frame(name + '-chase')
      const inspect = await page.evaluate(() => book.inspect())
      console.log(
        mode,
        name,
        'length',
        inspect.length.toFixed(2),
        'tight spots',
        inspect.near.length,
        'occupied gates',
        inspect.blocked,
      )
      let frames = 0,
        delivered = false,
        lastGate = -1
      for (let i = 0; i < 560; i++) {
        const s = await state()
        if (s.phase !== 'fly') break
        assert(!s.wall, 'Camera on surface at ' + JSON.stringify(s))
        assert(
          s.x > 0 && s.y > 0 && s.x < (phone ? 390 : 1440) && s.y < (phone ? 844 : 900),
          JSON.stringify(s),
        )
        if (lastGate !== s.gate || i % 4 === 0) {
          if (phone) await page.touchscreen.tap(s.x, s.y)
          else await page.mouse.move(s.x, s.y)
          lastGate = s.gate
        }
        if (!delivered && s.count >= 1) {
          delivered = true
          await advance(level === 1 ? 0.61 : 0.17)
          await frame(['07-delivery', '14-verse', '19-hands'][level])
        }
        if (!frames && s.d >= [0.47, 21.48, 0.23][level]) {
          for (let j = 1; j <= 12; j++) {
            await advance(1 / 60)
            await frame(name + '-flight-' + String(j).padStart(2, '0'))
            frames++
          }
          assert((await state()).d > s.d + 0.05, 'Sequence must capture forward flight')
        }
        await advance(0.29)
      }
      const end = await state()
      stars += end.stars
      console.log(mode, name, end.count, 'deliveries', end.bumps, 'contacts', end.stars, 'stars')
      assert.equal(end.count, total, JSON.stringify(end))
      assert.equal(end.phase, 'lit')
      assert.deepEqual(
        end.recipients.sort(),
        Array.from({ length: total }, (_, i) => i),
      )
      assert.equal(frames, 12)
      await advance(3.88 - end.time)
      await frame(['08-lit', '15-tree-lit', '20-clocks-lit'][level])
      await advance(0.8)
      if (level === 2) break
      if (!level) {
        for (const [t, n] of [
          [0.42, '09-fold'],
          [0.92, '10-turn-1'],
          [0.5, '11-turn-2'],
          [0.29, '12-turn-3'],
          [1.98, '13-tree'],
        ]) {
          await advance(t)
          await frame(n)
        }
      } else {
        await advance(1.56)
        await frame('16-turn')
        await advance(1.64)
        await frame('17-unfold')
        await advance(0.95)
        await frame('18-clocks')
      }
    }
    await advance(2.04)
    await frame('21-closing')
    await advance(1.24)
    await frame('22-ending')
    assert.equal((await state()).phase, 'end')
    assert.equal(await page.locator('#result').innerText(), '★ ' + stars + ' / 24')
    assert(stars >= 17)
    console.log(mode, run.toFixed(2), 'seconds')
    await page.locator('#again').click()
    assert.equal((await state()).phase, 'opening')
    assert.equal((await state()).total, 0)
    await page.keyboard.press('h')
    assert(await page.locator('main').isHidden())
    await page.keyboard.press('3')
    assert.equal((await state()).level, 2)
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
