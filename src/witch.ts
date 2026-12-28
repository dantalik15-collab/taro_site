import { drawSmile } from './smile.ts'

// Row-major cels in the 4 × 3 atlas. Cel 0 reveals the original painting.
const hood = document.getElementById('hood')!
const shoulders = document.getElementById('shoulders')!
const portrait = document.getElementById('portrait')!
const room = document.getElementById('room')!
const rest = [0, 8, 9, 11]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let frame = 0
let entrance: Animation[] = []
let jaw = 0

function pose(cel: number) {
  if (portrait.dataset.cel === String(cel)) return
  portrait.dataset.cel = String(cel)
  portrait.style.backgroundPosition = ((cel % 4) * 100) / 3 + '% ' + Math.floor(cel / 4) * 50 + '%'
}

function clearPerformance() {
  cancelAnimationFrame(frame)
  drawSmile(0)
  jaw = 0
  for (const animation of entrance) {
    animation.onfinish = null
    animation.cancel()
  }
  entrance = []
  room.dataset.action = 'idle'
}

export function setAnger(level: number) {
  clearPerformance()
  room.dataset.anger = String(level)
  pose(rest[level])
}

// Use one continuous gesture. Let the compositor ease into the lean and back,
// independently of audio buffer timing and individual syllables.
export function laugh() {
  clearPerformance()
  room.dataset.action = 'laugh'
  const duration = 3800
  const lean = (element: HTMLElement, transform: string, peak: number) =>
    element.animate(
      [
        { transform: 'none', easing: 'ease-in-out' },
        { transform: motion.matches ? 'none' : transform, offset: peak, easing: 'ease-in-out' },
        { transform: 'none' },
      ],
      { duration, fill: 'both' },
    )
  const head = lean(hood, 'translateY(-0.7%) rotate(-1.35deg)', 0.46)
  entrance.push(head, lean(shoulders, 'translateY(-0.38%)', 0.52))
  head.onfinish = () => setAnger(0)
  function smile() {
    const t = Number(head.currentTime) / duration
    // A single broad smile, with a slower release as the sound trails off.
    const u = Math.min(1, Math.max(0, Math.min(t / 0.44, (1 - t) / 0.56)))
    jaw = (motion.matches ? 0.45 : 1) * Math.sin((u * Math.PI) / 2) ** 1.1
    drawSmile(jaw)
    frame = requestAnimationFrame(smile)
  }
  smile()
}

// An early card selection should settle the current pose during the first
// half of its flip, before the new expression takes over.
export function settleLaugh() {
  if (room.dataset.action !== 'laugh') return
  const opening = jaw
  const head = getComputedStyle(hood).transform
  const body = getComputedStyle(shoulders).transform
  clearPerformance()
  const timing = { duration: 210, easing: 'ease-out', fill: 'forwards' as const }
  entrance.push(
    hood.animate([{ transform: head }, { transform: 'none' }], timing),
    shoulders.animate([{ transform: body }, { transform: 'none' }], timing),
  )
  function release() {
    const progress = Math.min(1, Number(entrance[0].currentTime) / timing.duration)
    drawSmile(opening * (1 - progress) ** 2)
    if (progress < 1) frame = requestAnimationFrame(release)
  }
  release()
}

export function whisper(clock: () => number) {
  clearPerformance()
  room.dataset.action = 'warning'
  function tick() {
    const t = clock()
    if (t >= 3.88 || room.hidden) {
      setAnger(Number(room.dataset.anger))
      return
    }
    const speaking =
      (t > 0.24 && t < 1.01) || (t > 2.58 && t < 2.74) || (t > 2.81 && t < 3.05) || (t > 3.12 && t < 3.48)
    pose(speaking && !motion.matches ? 10 : 9)
    frame = requestAnimationFrame(tick)
  }
  tick()
}
