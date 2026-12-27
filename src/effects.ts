import { Application, Sprite, Texture } from 'pixi.js'

export async function atmosphere(host: HTMLElement, indoors: () => boolean, motion: MediaQueryList) {
  const app = new Application()
  await app.init({
    resizeTo: window,
    backgroundAlpha: 0,
    preference: 'webgl',
    resolution: Math.min(1.5, devicePixelRatio),
    autoDensity: true,
  })
  host.append(app.canvas)
  const brush = document.createElement('canvas')
  brush.width = brush.height = 32
  const ctx = brush.getContext('2d')!
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  gradient.addColorStop(0, '#fff')
  gradient.addColorStop(0.35, '#ffffffcc')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 32, 32)
  const flake = Texture.from(brush)
  const dots = Array.from({ length: 460 }, () => {
    const sprite = new Sprite(flake)
    sprite.anchor.set(0.5)
    app.stage.addChild(sprite)
    return {
      sprite,
      x: Math.random(),
      y: Math.random(),
      depth: Math.random() ** 2,
      phase: Math.random() * 6.28,
    }
  })
  let t = 0
  app.ticker.maxFPS = 60
  app.ticker.add(({ deltaMS }) => {
    const dt = Math.min(deltaMS, 50) / 1000
    t += dt
    const inside = indoors()
    const { width, height } = app.screen
    const count = Math.min(460, Math.max(130, (width * height) / 3000)) * (inside ? 0.19 : 1)
    dots.forEach((p, i) => {
      const { sprite, depth, phase } = p
      sprite.visible = i < count
      if (!sprite.visible) return
      p.x = (1 + p.x + (dt * (Math.cos(t + phase) * 13 + (inside ? 0 : 11 + depth * 20))) / width) % 1
      p.y = (1 + p.y + (dt * (inside ? -8 - depth * 19 : 26 + depth * 90)) / height) % 1
      sprite.position.set(p.x * (width + 20) - 10, p.y * (height + 20) - 10)
      sprite.width = sprite.height = 2.2 + depth * (inside ? 5 : 8)
      sprite.tint = inside ? 0xffc364 : 0xe7f4ff
      sprite.alpha = (0.46 + 0.25 * Math.sin(t * 1.8 + phase)) * (inside ? 0.83 : 1)
    })
  })
  function sync() {
    host.hidden = motion.matches
    if (motion.matches || document.hidden) app.stop()
    else app.start()
  }
  motion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  sync()
}
