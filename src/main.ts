import '@fontsource/cormorant-garamond/cyrillic-600.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/alegreya-sans/cyrillic-400.css'
import '@fontsource/alegreya-sans/latin-400.css'
import './style.css'
import { gsap } from 'gsap'
import { setupArt } from './art.ts'
import { deal, detail, positions, reading, type Card } from './reading.ts'
import { setAnger, settleLaugh } from './witch.ts'
import { changeScene, toggleSound, stopVoice, warn } from './audio.ts'

const el = (id: string) => document.getElementById(id)!
const modal = document.querySelector('dialog')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const table = el('table')
const shown = new Set<number>()
let cards: Card[] = []
let warningTimer = 0
let busy = false
let inside = false

setupArt()
import('./effects.ts')
  .then((m) => m.atmosphere(el('particles'), () => inside, motion))
  .catch(() => document.body.classList.add('still'))
if (import.meta.env.MODE !== 'offline')
  for (const name of ['deck', 'laugh']) new Image().src = './art/' + name + '.webp'

function illustration(id: number) {
  return `<span aria-hidden="true" class="tile" style="background-position:${(id % 6) * 20}% ${(Math.floor(id / 6) * 100) / 3}%"></span>`
}

function popup(title: string, label: string, body: string, action: string, next?: () => void) {
  el('content').innerHTML = `<div class="label">${label}</div><h2 id="modal-title">${title}</h2>${body}`
  el('continue').textContent = action
  el('continue').onclick = () => {
    modal.close()
    next?.()
  }
  modal.showModal()
  modal.scrollTop = 0
}

el('close').onclick = () => modal.close()
el('help').onclick = () =>
  popup(
    'Как играть',
    'Таро ведьмы',
    '<p>Нажми на избушку, чтобы войти. На столе тебя ждут три карты. Открывай их по одной в любом порядке.</p>' +
      `<p><b>${positions[0]}</b> — что привело к ситуации.<br><b>${positions[1]}</b> — что происходит сейчас.<br><b>${positions[2]}</b> — как могут развиться события.</p>` +
      '<p>После третьей карты ведьма свяжет их значения в один рассказ. Любую открытую карту можно перечитать.</p>',
    'Понятно',
  )

function summary() {
  if (shown.size !== 3) return
  const story = reading(cards)
  const icons = cards
    .map((card, i) => `<div>${illustration(card.id)}<small>${positions[i]}</small>${card.name}</div>`)
    .join('')
  popup(
    story.title,
    'Итог расклада',
    `<div class="trio">${icons}</div><p>${story.text}</p><p class="outlook">${story.outlook}</p>`,
    'Новый расклад',
    start,
  )
}

function explain(i: number) {
  const card = cards[i]
  const complete = shown.size === 3
  popup(
    card.name,
    positions[i],
    `${illustration(card.id)}<p class="meaning">${card.meaning}</p><p class="interpretation">${detail(card, i)}</p>`,
    complete ? 'Итог расклада' : 'К картам',
    complete ? summary : undefined,
  )
}

function warnOnce() {
  if (!inside || shown.size !== 2) return
  warn()
  el('invitation').textContent = 'Стой… подумай…'
  warningTimer = window.setTimeout(() => {
    if (inside && shown.size === 2) el('invitation').textContent = 'Осталась одна карта'
  }, 3950)
}

function reveal(i: number, button: HTMLButtonElement) {
  if (busy || modal.open) return
  if (shown.has(i)) return explain(i)
  busy = true
  if (shown.size === 0) {
    stopVoice()
    settleLaugh()
  }
  const card = cards[i]
  const face = button.querySelector('span')!
  const duration = motion.matches ? 0 : 0.26
  gsap
    .timeline()
    .to(face, { scaleX: 0, duration, ease: 'power2.in' })
    .call(() => {
      face.className = 'face open'
      face.innerHTML = illustration(card.id) + '<strong>' + card.name + '</strong>'
      button.setAttribute('aria-label', positions[i] + ' — ' + card.name)
      shown.add(i)
      setAnger(shown.size)
    })
    .to(face, { scaleX: 1, duration, ease: 'power2.out' })
    .to({}, { duration: motion.matches ? 0 : 0.42 })
    .call(() => {
      busy = false
      el('invitation').textContent = [
        '',
        'Открой ещё одну карту',
        'Осталась одна карта',
        'Три карты открыты',
      ][shown.size]
      el('result').hidden = shown.size !== 3
      button.focus({ preventScroll: true })
      if (shown.size === 2) modal.addEventListener('close', warnOnce, { once: true })
      explain(i)
    })
}

function resetWitch() {
  window.clearTimeout(warningTimer)
  modal.removeEventListener('close', warnOnce)
  stopVoice()
  setAnger(0)
}

function start() {
  resetWitch()
  shown.clear()
  cards = deal()
  table.replaceChildren()
  el('result').hidden = true
  el('invitation').textContent = 'Открой три карты по одной'
  positions.forEach((name, i) => {
    const button = document.createElement('button')
    button.className = 'card'
    button.setAttribute('aria-label', 'Открыть карту — ' + name)
    button.innerHTML =
      '<span class="face back">' + illustration(22) + '</span><span class="caption">' + name + '</span>'
    button.onclick = () => reveal(i, button)
    table.append(button)
  })
  table.querySelector('button')!.focus({ preventScroll: true })
}

function travel(room: boolean) {
  if (busy || inside === room) return
  busy = true
  const speed = motion.matches ? 0 : room ? 1.65 : 0.5
  const tl = gsap.timeline()
  tl.to(room ? '#forest' : '#inside', { opacity: 0, duration: speed * 0.18 })
    .to('#wood', { scale: room && !motion.matches ? 3.2 : 1, duration: speed, ease: 'power2.inOut' }, 0)
    .to('#fade', { opacity: 1, duration: speed * 0.48 }, speed * 0.52)
    .call(() => {
      inside = room
      for (const id of ['forest', 'wood', 'help']) el(id).hidden = room
      for (const id of ['inside', 'room', 'leave']) el(id).hidden = !room
      gsap.set(room ? '#inside' : '#forest', { opacity: 1 })
      if (room) start()
      else {
        resetWitch()
        el('enter').focus({ preventScroll: true })
      }
      changeScene(room)
    })
    .to('#fade', { opacity: 0, duration: speed * 0.27 })
    .call(() => {
      busy = false
    })
}
el('enter').onclick = el('hut').onclick = () => travel(true)
el('leave').onclick = () => travel(false)
el('result').onclick = summary
el('audio').onclick = () => {
  const on = toggleSound()
  el('audio').classList.toggle('off', !on)
  el('audio').setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук')
}
el('screen').hidden = !document.fullscreenEnabled
el('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    el('screen').hidden = true
  }
}
document.onfullscreenchange = () =>
  el('screen').setAttribute(
    'aria-label',
    document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран',
  )
