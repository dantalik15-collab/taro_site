import { Howl, Howler } from 'howler'
import { laugh as animateLaugh, whisper } from './witch.ts'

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
export function warn() {
  if (!inside) return
  stopVoice()
  const id = enabled && !document.hidden ? warning.play() : undefined
  if (id !== undefined) fire.volume(0.38)
  let origin = performance.now()
  whisper(() => {
    const now = performance.now()
    if (id !== undefined && warning.playing(id) && warning.state() === 'loaded') {
      const t = warning.seek(id)
      if (typeof t === 'number' && t > 0) origin = now - t * 1000
    }
    return (now - origin) / 1000
  })
}

export function changeScene(room: boolean) {
  inside = room
  if (room) {
    wind.stop()
    if (enabled && !document.hidden) laugh.play()
    animateLaugh()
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
