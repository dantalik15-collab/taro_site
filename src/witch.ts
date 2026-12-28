// Cel numbers are row-major in the 4 × 3 atlas. The first cel reveals the
// original artwork. Cues below are measured in seconds on the decoded MP3.
const hood = document.getElementById('hood')!
const shoulders = document.getElementById('shoulders')!
const portrait = document.getElementById('portrait')!
const room = document.getElementById('room')!
const rest = [0, 8, 9, 11]
type Cue = [time: number, cel: number]
const laugh: Cue[] = [
  [0, 0],
  [0.09, 2],
  [0.18, 3],
  [0.26, 4],
  [0.34, 5],
  [0.48, 3],
  [0.58, 2],
  [0.67, 3],
  [0.73, 5],
  [0.84, 3],
  [0.92, 7],
  [1, 3],
  [1.07, 4],
  [1.16, 3],
  [1.23, 2],
  [1.31, 3],
  [1.38, 5],
  [1.51, 7],
  [1.6, 3],
  [1.66, 6],
  [1.76, 5],
  [1.82, 7],
  [1.89, 3],
  [1.95, 4],
  [2.06, 2],
  [2.16, 3],
  [2.23, 5],
  [2.32, 7],
  [2.44, 3],
  [2.5, 4],
  [2.6, 2],
  [2.72, 7],
  [2.79, 3],
  [2.86, 5],
  [2.96, 6],
  [3.17, 5],
  [3.33, 4],
  [3.46, 3],
  [3.57, 2],
  [3.78, 0],
]
const peaks = [0.37, 0.77, 1.09, 1.42, 1.68, 1.95, 2.23, 2.51, 3.06]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let frame = 0
let blink = 0

function pose(cel: number) {
  if (portrait.dataset.cel === String(cel)) return
  portrait.dataset.cel = String(cel)
  portrait.style.backgroundPosition = ((cel % 4) * 100) / 3 + '% ' + Math.floor(cel / 4) * 50 + '%'
}

function clearPerformance() {
  cancelAnimationFrame(frame)
  window.clearTimeout(blink)
  hood.style.transform = ''
  shoulders.style.transform = ''
  room.dataset.action = 'idle'
}

export function setAnger(level: number) {
  clearPerformance()
  room.dataset.anger = String(level)
  pose(rest[level])
  if (level === 0 && !room.hidden && !motion.matches) scheduleBlink()
}

function scheduleBlink() {
  blink = window.setTimeout(
    () => {
      pose(1)
      blink = window.setTimeout(() => {
        pose(0)
        scheduleBlink()
      }, 120)
    },
    2900 + Math.random() * 2800,
  )
}

export function perform(action: 'laugh' | 'warning', clock: () => number) {
  clearPerformance()
  room.dataset.action = action
  function tick() {
    const t = clock()
    const laughing = action === 'laugh'
    if (t >= (laughing ? 3.8 : 3.88) || room.hidden) {
      setAnger(Number(room.dataset.anger))
      return
    }
    if (laughing) {
      let cel = 0
      for (const [time, number] of laugh) {
        if (t < time) break
        cel = number
      }
      pose(motion.matches ? (t < 3.5 ? 2 : 0) : cel)
      if (!motion.matches) {
        // Shoulders follow the head a little later on each exhalation.
        const impulse = (time: number) =>
          peaks.reduce((sum, peak) => sum + Math.exp(-(((time - peak) / (peak > 3 ? 0.26 : 0.092)) ** 2)), 0)
        const lift = impulse(t)
        hood.style.transform = `translateY(${-1.15 * lift}%) rotate(${1.15 * Math.sin(5 * t) * lift}deg)`
        shoulders.style.transform = `translateY(${-0.76 * impulse(t - 0.045)}%)`
      }
    } else {
      const speaking =
        (t > 0.24 && t < 1.01) || (t > 2.58 && t < 2.74) || (t > 2.81 && t < 3.05) || (t > 3.12 && t < 3.48)
      pose(speaking && !motion.matches ? 10 : 9)
    }
    frame = requestAnimationFrame(tick)
  }
  tick()
}
