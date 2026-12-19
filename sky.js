const circle = Math.PI * 2

function glow(ctx, x, y, radius, stops) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
  for (const [offset, color] of stops) light.addColorStop(offset, color)
  ctx.fillStyle = light
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// 天空的颗粒、薄雾和星光只在尺寸变化时生成。
function paintSky(width, height, scale) {
  const sky = document.createElement('canvas')
  sky.width = Math.ceil(width * scale)
  sky.height = Math.ceil(height * scale)
  const ctx = sky.getContext('2d')
  const dusk = ctx.createLinearGradient(0, 0, 0, sky.height)
  dusk.addColorStop(0, '#080e25')
  dusk.addColorStop(0.35, '#263665')
  dusk.addColorStop(0.62, '#786190')
  dusk.addColorStop(0.82, '#dc7e81')
  dusk.addColorStop(0.96, '#ffab75')
  dusk.addColorStop(1, '#ffd199')
  ctx.fillStyle = dusk
  ctx.fillRect(0, 0, sky.width, sky.height)

  const pixels = ctx.getImageData(0, 0, sky.width, sky.height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 9
    for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] += noise
  }
  ctx.putImageData(pixels, 0, 0)
  ctx.scale(scale, scale)
  for (let i = 0; i < width * height / 1050; i++) {
    const x = Math.random() * width
    const y = Math.random() * height * 0.84
    const size = 0.24 + Math.random() ** 6 * 0.96
    ctx.globalAlpha = (1 - y / height) * (0.2 + Math.random() * 0.7)
    if (size > 1) glow(ctx, x, y, 6, [[0, '#aedcff88'], [1, '#b3cfff00']])
    ctx.fillStyle = '#fff4e1'
    ctx.beginPath()
    ctx.arc(x, y, size, 0, circle)
    ctx.fill()
  }
  return sky
}

export function createSky(ctx, width, horizon, radius, scale) {
  const sky = paintSky(width, horizon, scale)
  const motes = Array.from({ length: 520 }, () => ({
    angle: Math.random() * circle,
    distance: 0.97 + Math.random() ** 2 * 0.95,
    phase: Math.random() * circle,
    size: 0.3 + Math.random() ** 4 * 1.35
  }))

  return (x, time) => {
    ctx.drawImage(sky, 0, 0, width, horizon + 1)
    const y = horizon - radius * (0.87 + 0.3 * ((x / width - 0.5) * 2) ** 2)
    glow(ctx, x, y, radius * 3.8, [
      [0, '#ffac4e'], [0.26, '#ff7d3edb'], [0.55, '#ff6b422e'], [1, '#ff745600']
    ])
    glow(ctx, x, y, radius * 1.55, [
      [0, '#ffffc5'], [0.64, '#ffcf69cc'], [0.74, '#ffad4038'], [1, '#ffa34500']
    ])
    const sun = ctx.createLinearGradient(x, y - radius, x, y + radius)
    sun.addColorStop(0, '#a8f4ff')
    sun.addColorStop(0.37, '#ffe8a1')
    sun.addColorStop(0.74, '#ff994e')
    sun.addColorStop(1, '#ff543a')
    ctx.fillStyle = sun
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, circle)
    ctx.fill()

    ctx.fillStyle = '#ffefae'
    for (const mote of motes) {
      const angle = mote.angle + time * 0.04
      const distance = radius * (mote.distance + 0.04 * Math.sin(mote.phase + time))
      ctx.globalAlpha = (2 - mote.distance) * (0.54 + 0.43 * Math.sin(time * 1.6 + mote.phase))
      ctx.beginPath()
      ctx.arc(x + distance * Math.cos(angle), y + distance * Math.sin(angle), mote.size, 0, circle)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}
