const clips = ['rustle', 'fold', 'bell', 'page', 'close', 'wind', 'tick'] as const
type Clip = (typeof clips)[number]
const buffers = new Map<Clip, AudioBuffer>()
const ctx = new AudioContext()
const master = ctx.createGain()
master.connect(ctx.destination)
let muted = false,
  ambient: AudioBufferSourceNode | undefined
export const wake = () => {
  if (ctx.state === 'suspended') void ctx.resume()
}
export function preload() {
  for (const clip of clips)
    fetch('./sound/' + clip + '.mp3')
      .then((r) => r.arrayBuffer())
      .then((a) => ctx.decodeAudioData(a))
      .then((b) => buffers.set(clip, b))
      .catch(() => {})
}
export function toggle() {
  wake()
  muted = !muted
  master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.025)
  document
    .querySelector('#wave')!
    .setAttribute('d', muted ? 'M16 10l5 5m0-5l-5 5' : 'M16 9q3 3 0 6m3-9q6 6 0 12')
  document.querySelector('#audio')!.setAttribute('aria-label', muted ? 'Unmute' : 'Mute')
}
export function hush() {
  ambient?.stop()
  ambient = undefined
}
export function cue(name: Clip, volume = 1, rate = 1) {
  const buffer = buffers.get(name)
  if (!buffer || ctx.state !== 'running' || muted) return
  const src = ctx.createBufferSource(),
    gain = ctx.createGain()
  src.buffer = buffer
  src.playbackRate.value = rate
  gain.gain.value = volume
  src.connect(gain)
  gain.connect(master)
  src.start()
  if (name === 'tick' || name === 'wind') {
    hush()
    ambient = src
  }
}
