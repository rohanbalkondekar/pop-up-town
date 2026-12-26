import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server = await createServer({ server: { host: '127.0.0.1', port: 5198 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu'] })
  for (const phone of [false, true]) {
    const format = phone ? 'phone' : 'desktop'
    const dir = 'shots/' + format
    fs.mkdirSync(dir, { recursive: true })
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: phone,
      isMobile: phone,
      deviceScaleFactor: phone ? 2 : 1,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 280))
    })
    await page.goto(server.resolvedUrls.local[0] + '?debug', { waitUntil: 'networkidle' })
    const state = () => page.evaluate(() => book.state)
    const advance = (s) => page.evaluate((s) => book.advance(s), s)
    await page.waitForFunction(() => window.book)
    await page.evaluate(() => book.pause(true))
    await page.locator('#audio').click()
    assert.equal(await page.locator('#audio').getAttribute('aria-label'), 'Unmute')
    await page.locator('#audio').click()
    await page.locator('#restart').click()
    await page.mouse.move(2, 2)
    await page.keyboard.press('r')
    const screen = async (name) => {
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
      await page.screenshot({ path: dir + '/' + name + '.png', scale: 'css' })
    }
    await advance(0.28)
    await screen('01-opening')
    await advance(0.92)
    await screen('02-cover')
    await advance(0.74)
    await screen('03-unfold-1')
    await advance(0.26)
    await screen('04-unfold-2')
    await advance(0.27)
    await screen('05-unfold-3')
    await advance(0.86)
    await screen('06-town')
    let run = 3.33
    for (const [level, total] of [6, 6, 7].entries()) {
      let count = 0,
        elapsed = 0
      assert.equal((await state()).level, level)
      for (let i = 0; i < 520; i++) {
        const s = await state()
        if (s.phase !== 'fly') break
        if (s.count > count) {
          count = s.count
          if (count === 3) await screen(['07-delivery', '14-verse', '19-hands'][level])
        }
        assert(
          s.x > 0 && s.y > 0 && s.x < (phone ? 390 : 1440) && s.y < (phone ? 844 : 900),
          JSON.stringify(s),
        )
        if (phone) await page.touchscreen.tap(s.x, s.y)
        else await page.mouse.move(s.x, s.y)
        await advance(0.34)
        elapsed += 0.34
      }
      const s = await state()
      console.log(format, level, s.count, s.bumps, elapsed.toFixed(2))
      assert.equal(s.count, total, JSON.stringify(s))
      run += elapsed + 2.8
      await advance(1.58)
      await screen(['08-lit', '15-tree-lit', '20-clocks-lit'][level])
      await advance(1.22)
      if (level === 2) break
      if (!level) {
        await advance(0.34)
        await screen('09-fold')
        await advance(0.79)
        await screen('10-turn-1')
        await advance(0.36)
        await screen('11-turn-2')
        await advance(0.35)
        await screen('12-turn-3')
        await advance(2.54)
        await screen('13-tree')
      } else {
        await advance(1.36)
        await screen('16-turn')
        await advance(1.67)
        await screen('17-unfold')
        await advance(1.5)
        await screen('18-clocks')
      }
      run += 4.4
    }
    await advance(1.92)
    await screen('21-closing')
    await advance(1.45)
    await screen('22-ending')
    assert.equal((await state()).phase, 'end')
    await page.locator('#again').click()
    assert.equal((await state()).level, 0)
    assert.equal((await state()).phase, 'opening')
    await advance(3.5)
    await page.keyboard.down('ArrowLeft')
    await advance(0.65)
    await page.keyboard.up('ArrowLeft')
    assert((await state()).px < 0.2)
    await page.keyboard.press('h')
    assert(await page.locator('main').isHidden())
    await page.keyboard.press('3')
    assert.equal((await state()).level, 2)
    assert.deepEqual(errors, [])
    console.log(format, 'total', run + 3.37)
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
