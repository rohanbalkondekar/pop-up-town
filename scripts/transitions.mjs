import assert from 'node:assert/strict'

export async function checkTransitions(browser, url) {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    await page.goto(url + '?debug', { waitUntil: 'networkidle' })
    const results = await page.evaluate(async () => {
      book.pause(true)
      // Sample WebGL immediately after its animation callback, before the buffer
      // is cleared. Reading just the canvas excludes the bright HTML controls.
      const src = document.querySelector('canvas')
      const thumb = document.createElement('canvas')
      thumb.width = Math.round(innerWidth / 8)
      thumb.height = Math.round(innerHeight / 8)
      const ctx = thumb.getContext('2d', { willReadFrequently: true })
      const results = []
      for (let level = 1; level <= 3; level++) {
        book.jump(level)
        for (const phase of ['fly', 'lit']) {
          if (phase === 'lit') {
            for (let i = 0; i < 4800 && book.state.phase === 'fly'; i++) book.advance(1 / 60)
          }
          if (book.state.phase !== phase) throw Error('Missing transition ' + phase)
          let worst = 0,
            frame = 0
          const frames = phase === 'fly' ? 138 : 190
          for (let i = 0; i < frames; i++) {
            book.advance(1 / 60)
            await new Promise(requestAnimationFrame)
            ctx.drawImage(src, 0, 0, thumb.width, thumb.height)
            const { data } = ctx.getImageData(0, 0, thumb.width, thumb.height)
            let black = 0
            for (let j = 0; j < data.length; j += 4) {
              if (0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2] < 32) black++
            }
            const fraction = black / (data.length / 4)
            if (fraction > worst) {
              worst = fraction
              frame = i
            }
          }
          results.push({ level, phase, frames, worst, frame })
        }
      }
      return results
    })
    for (const r of results)
      assert(r.worst < 0.85, 'Black frame ' + width + ' ' + JSON.stringify(r))
    console.log(
      width,
      'transition frames checked',
      results.reduce((sum, r) => sum + r.frames, 0),
    )
    await page.close()
  }
}
