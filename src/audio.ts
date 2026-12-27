import { Howl, Howler } from 'howler'

const wind = new Howl({ src: ['./sound/wind.mp3'], loop: true, volume: 0.36 })
const fire = new Howl({ src: ['./sound/fire.mp3'], loop: true, volume: 0.65 })
const laugh = new Howl({ src: ['./sound/laugh.mp3'], volume: 0.45 })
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
    laugh.stop()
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

export function changeScene(room: boolean) {
  inside = room
  if (room) {
    wind.stop()
    if (enabled && !document.hidden) laugh.play()
  } else {
    laugh.stop()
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
