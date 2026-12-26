import assert from 'node:assert/strict'

// Include the initial camera dive. Advance the normal physics loop in Chrome
// one frame at a time so reaction lag is independent of the host's frame rate.
export async function checkFlow(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.goto(url + '?debug', { waitUntil: 'networkidle' })
  await page.evaluate(() => book.pause(true))
  const scores = { delayed: [], center: [], idle: [], accurate: [] }
  for (const [mode, runs] of [
    ['delayed', 4],
    ['center', 1],
    ['idle', 1],
    ['accurate', 1],
  ]) {
    for (let trial = 1; trial <= runs; trial++) {
      let total = 0
      for (const level of [1, 2, 3]) {
        const run = await page.evaluate(
          ({ level, mode, trial }) => {
            book.jump(level)
            let seed = (trial === 1 ? 173 : trial * 5753) + level
            const error = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 31 - 1
            const canvas = document.querySelector('canvas')
            const move = (clientX, clientY) =>
              canvas.dispatchEvent(
                new PointerEvent('pointermove', { pointerType: 'mouse', clientX, clientY }),
              )
            if (mode === 'center') move(innerWidth / 2, innerHeight / 2)
            let s = book.state,
              sample = s,
              leafFrames = 0,
              longestLeaf = 0
            const times = []
            for (let i = 0; i < 80 * 60 && s.phase === 'fly'; i++) {
              if (i % 24 === 0) sample = s
              if (mode === 'delayed' && i % 24 === 18)
                move(sample.x + 45 * error(), sample.y + 35 * error())
              if (mode === 'accurate' && i % 8 === 0) move(s.x, s.y)
              const before = s.d
              book.advance(1 / 60)
              s = book.state
              if (s.count > times.length) times.push((i + 1) / 60)
              if (s.time > 2.2 && s.d <= before) throw Error('Plane stopped at ' + s.d)
              if (s.rim > 1) throw Error('Ring outside view at ' + s.d)
              if (s.time > 2.2 && (s.wall || s.player || s.planeNdc > 1))
                throw Error('Lost clearance at ' + s.d)
              leafFrames = s.reading ? leafFrames + 1 : 0
              longestLeaf = Math.max(longestLeaf, leafFrames)
            }
            return {
              stars: s.stars,
              times,
              phase: s.phase,
              bumps: s.bumps,
              leaf: longestLeaf / 60,
              emptyHintHidden: document.querySelector('#hint:empty')?.getClientRects().length === 0,
            }
          },
          { mode, level, trial },
        )
        total += run.stars
        console.log(
          mode,
          level,
          run.stars,
          'stars',
          run.times.map((t) => t.toFixed(2)).join(' '),
          run.bumps,
          'contacts',
        )
        assert.equal(run.phase, 'lit')
        assert.equal(run.times.length, level === 3 ? 7 : 6)
        assert(run.times.at(-1) < 80)
        assert(run.emptyHintHidden)
        if (level === 2) assert(run.leaf > 1 && run.leaf <= 1.5)
        if (mode === 'delayed') {
          assert(run.times[0] <= 5)
          assert(run.times.every((t, i) => !i || t - run.times[i - 1] <= 9))
          assert(run.times.at(-1) >= 35 && run.times.at(-1) <= 55)
        }
      }
      scores[mode].push(total)
    }
  }
  console.log('Stars out of 24', scores)
  const average = scores.delayed.reduce((sum, v) => sum + v, 0) / scores.delayed.length
  assert(average >= 5 && average <= 11)
  assert(scores.accurate[0] >= 21)
  assert(scores.center[0] <= 1 && scores.idle[0] <= 1)
  // A rotating hand can skim a gate, but the assisted route must stay open.
  const sweep = await page.evaluate(() => {
    book.jump(3)
    // Check the whole corridor after the foreground leaves have unfolded.
    book.advance(2.8)
    const states = new Set()
    for (let i = 0; i < 54; i++) {
      book.advance(0.1)
      const { near, blocked } = book.inspect(0.079)
      if (near.length) throw Error('Blocked clock route at ' + near[0])
      states.add(blocked.length > 0)
    }
    return states.size
  })
  assert.equal(sweep, 2, 'Clock hands should cross and clear a gate')
  await page.close()
}
