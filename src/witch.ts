const poses = document.getElementById('laugh-poses')!
const grin = poses.querySelector<HTMLElement>('.grin')!
const fangs = poses.querySelector<HTMLElement>('.fangs')!
const portrait = document.getElementById('portrait')!
const room = document.getElementById('room')!
const rest = [0, 8, 9, 11]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let frame = 0
let entrance: Animation[] = []

function pose(cel: number) {
  if (portrait.dataset.cel === String(cel)) return
  portrait.dataset.cel = String(cel)
  portrait.style.backgroundPosition = ((cel % 4) * 100) / 3 + '% ' + Math.floor(cel / 4) * 50 + '%'
}

function clearPerformance() {
  cancelAnimationFrame(frame)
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

// Stack the drawings so the previous pose stays opaque under the incoming
// one. Fade the whole stack out to restore the exact original painting.
export function laugh() {
  clearPerformance()
  room.dataset.action = 'laugh'
  const duration = 3750
  const fade = motion.matches ? 100 : 220
  const timing = { duration, fill: 'both' as const }
  const reveal = (at: number) => [
    { opacity: 0, offset: at / duration, easing: 'ease-in-out' },
    { opacity: 1, offset: (at + fade) / duration },
  ]
  const sequence = poses.animate(
    [
      ...reveal(0),
      { opacity: 1, offset: (duration - fade) / duration, easing: 'ease-in-out' },
      { opacity: 0, offset: 1 },
    ],
    timing,
  )
  entrance.push(
    sequence,
    grin.animate([...reveal(920), { opacity: 1, offset: 1 }], timing),
    fangs.animate([...reveal(2010), { opacity: 1, offset: 1 }], timing),
  )
  sequence.onfinish = () => setAnger(0)
}

// Fade from whichever drawing was visible when the player chose a card.
export function settleLaugh() {
  if (room.dataset.action !== 'laugh') return
  for (const animation of entrance) {
    animation.onfinish = null
    animation.pause()
  }
  const opacity = getComputedStyle(poses).opacity
  entrance.push(
    poses.animate([{ opacity }, { opacity: '0' }], {
      duration: 180,
      easing: 'ease-out',
      fill: 'both',
    }),
  )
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
