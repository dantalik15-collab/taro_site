// A small articulated mouth over the painting. All coordinates are relative to
// the centre of the closed lips (840, 296) in the original 1672 × 941 scene.
const canvas = document.createElement('canvas')
canvas.id = 'smile'
canvas.width = 480
canvas.height = 300
const pen = canvas.getContext('2d')!
pen.setTransform(3, 0, 0, 3, 240, 120)

function colour(...stops: string[]) {
  const paint = pen.createLinearGradient(-50, 0, 50, 0)
  stops.forEach((stop, i) => paint.addColorStop(i / (stops.length - 1), stop))
  return paint
}
const lips = colour('#351309', '#93381c', '#54170d', '#340f08', '#1a0904')
const enamel = colour('#462211', '#ab7040', '#edbe86', '#9b6037', '#371709')
const interior = colour('#180903', '#2a0a05', '#170604', '#120403')

export function drawSmile(open: number) {
  if (open <= 0) {
    canvas.remove()
    return
  }
  if (!canvas.isConnected) document.getElementById('hood')!.append(canvas)
  pen.clearRect(-80, -40, 160, 100)
  pen.save()
  pen.globalAlpha = Math.min(1, open * 6)
  const width = 48 + open * 8
  const corner = -14 - open * 10
  const top = -open * 10
  const bottom = 1 + open * 23
  const left = 'M' + -width + ' ' + corner
  const upper = `Q-37 ${top - 3} 0 ${top} Q37 ${top - 4} ${width} ${corner - 1}`
  const lower = `C37 ${bottom - 15} 26 ${bottom} 0 ${bottom} S-37 ${bottom - 15} ${-width} ${corner}`
  // The lip contours share the corners and move around a fixed upper jaw.
  const outside = new Path2D(`${left} Q-35 ${top - 6} -11 ${top - 11} Q0 ${top - 5} 11 ${top - 11}
      Q35 ${top - 7} ${width} ${corner - 1} C32 ${bottom + 1} 24 ${bottom + 12} 0 ${bottom + 12}
      S-32 ${bottom + 1} ${-width} ${corner}`)
  pen.shadowColor = '#371009a8'
  pen.shadowBlur = 10
  pen.shadowOffsetY = 5
  pen.fillStyle = lips
  pen.fill(outside)
  pen.shadowColor = 'transparent'
  pen.fillStyle = '#e18e5f70'
  for (let x = -18; x < 15; x += 4) pen.fillRect(x, bottom + 3 - (x * x) / 120, 1.6, 2.5)
  const opening = new Path2D(`${left} ${upper} ${lower}Z`)
  pen.fillStyle = interior
  pen.fill(opening)
  pen.clip(opening)
  pen.fillStyle = colour('#210604', '#773122', '#49120c', '#200502')
  pen.fill(new Path2D(`M-32 ${bottom + 3} q24 -25 64 -3Z`))
  pen.fillStyle = enamel
  for (let i = 0; i < 8; i++) {
    const x = i * 10 - 40
    pen.beginPath()
    pen.roundRect(x, -24, 9.9, 25 - (x + 5) ** 2 * 0.009, 4)
    pen.fill()
  }
  const shadow = pen.createLinearGradient(0, top, 0, top + 7)
  shadow.addColorStop(0, '#240900ae')
  shadow.addColorStop(1, '#24090000')
  pen.fillStyle = shadow
  pen.fill(opening)
  pen.strokeStyle = '#1e0704'
  pen.lineWidth = 1.5
  pen.stroke(opening)
  pen.restore()
}
