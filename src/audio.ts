import { Howl, Howler } from 'howler'
import { perform } from './witch.ts'

const wind = new Howl({ src: ['./sound/wind.mp3'], loop: true, volume: 0.36 })
const fire = new Howl({ src: ['./sound/fire.mp3'], loop: true, volume: 0.65 })
const laugh = new Howl({ src: ['./sound/laugh.mp3'], volume: 0.45 })
const warning = new Howl({
  src: ['./sound/warning.mp3'],
  volume: 0.34,
  onend: () => fire.volume(0.65),
  onplayerror: () => fire.volume(0.65),
  onloaderror: () => fire.volume(0.65),
})
let started = false
let enabled = true
let inside = false

function sync() {
  if (!started) return
  const ambience = inside ? fire : wind
  if (enabled && !document.hidden) {
    if (!ambience.playing()) ambience.play()
  } else {
    ambience.pause()
    stopVoice()
  }
}
document.addEventListener('visibilitychange', sync)
document.addEventListener(
  'click',
  () => {
    started = true
    sync()
  },
  { once: true, capture: true },
)

export function stopVoice() {
  laugh.stop()
  warning.stop()
  fire.volume(0.65)
}

// Drive the cels from playback position. After mute or if audio can't start,
// keep the silent animation running from its last known position.
function cue(action: 'laugh' | 'warning', sound: Howl) {
  stopVoice()
  const id = enabled && !document.hidden ? sound.play() : undefined
  if (action === 'warning' && id !== undefined) fire.volume(0.38)
  let origin = performance.now()
  perform(action, () => {
    const now = performance.now()
    if (id !== undefined && sound.playing(id) && sound.state() === 'loaded') {
      const t = sound.seek(id)
      if (typeof t === 'number' && t > 0) origin = now - t * 1000
    }
    return (now - origin) / 1000
  })
}

export function warn() {
  if (inside) cue('warning', warning)
}

export function changeScene(room: boolean) {
  inside = room
  if (room) {
    wind.stop()
    cue('laugh', laugh)
  } else {
    stopVoice()
    fire.stop()
  }
  sync()
}
export function toggleSound() {
  enabled = !enabled
  Howler.mute(!enabled)
  sync()
  return enabled
}
