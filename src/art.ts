// Keep literal paths so the offline build can embed each texture once.
const profiles = {
  1080: {
    forest: './art/forest-1080.webp',
    room: './art/room-1080.webp',
    witch: './art/witch-1080.webp',
  },
  1440: {
    forest: './art/forest-1440.webp',
    room: './art/room-1440.webp',
    witch: './art/witch-1440.webp',
  },
}

export function setupArt() {
  const wood = document.getElementById('wood')!
  const room = document.getElementById('room')!
  const portrait = document.getElementById('portrait')!
  const vertical = matchMedia('(max-aspect-ratio: 9/10)')
  const phone = matchMedia('(pointer: coarse) and (max-height: 570px)')
  let requested = ''
  let displayed = ''
  let qhdAvailable = true

  async function update() {
    // Account for OS scaling, browser zoom and rounding to whole CSS pixels.
    const large = innerWidth * devicePixelRatio > 1921 || innerHeight * devicePixelRatio > 1081
    const height = qhdAvailable && large && !vertical.matches && !phone.matches ? 1440 : 1080
    const key = vertical.matches ? 'vertical' : String(height)
    if (key === requested) return
    requested = key
    if (key === displayed) return
    const art = profiles[height]
    const forest = vertical.matches ? './art/winter.webp' : art.forest
    const apply = () => {
      displayed = key
      wood.style.backgroundImage = `url("${forest}")`
      room.style.backgroundImage = `url("${art.room}")`
      portrait.style.backgroundImage = `url("${art.witch}")`
    }

    // Paint the first scene immediately. When switching displays keep the
    // previous set on screen until the new room and face are both ready.
    if (!displayed) apply()
    try {
      await Promise.all(
        [forest, art.room, art.witch].map((src) => {
          const image = new Image()
          image.src = src
          return image.decode()
        }),
      )
      if (requested === key && displayed !== key) apply()
    } catch {
      if (requested !== key) return
      requested = ''
      if (height === 1440) {
        qhdAvailable = false
        update()
      }
    }
  }

  function watchDensity() {
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', watchDensity, {
      once: true,
    })
    update()
  }
  watchDensity()
  window.addEventListener('resize', update)
  document.addEventListener('fullscreenchange', update)
}
