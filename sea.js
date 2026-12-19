const palette = [
  [60, 96, 174], [98, 140, 237], [147, 202, 255], [212, 246, 255],
  [231, 140, 170], [255, 153, 88], [255, 223, 135], [255, 253, 225]
]

// 一帧只提交一次粒子图。根据到光点中心的距离查表，叠加每个像素的光强。
const falloff = Float32Array.from({ length: 256 }, (_, i) =>
  Math.min(1, 1.64 * Math.exp(-i / 24)) + 0.13 * (1 - Math.sqrt(i / 255)))

function addLight(image, x, y, rx, ry, color, alpha) {
  const { data, width, height } = image
  const left = Math.max(0, Math.ceil(x - rx))
  const right = Math.min(width - 1, Math.floor(x + rx))
  const bottom = Math.min(height - 1, Math.floor(y + ry))
  const dx = 255 / (rx * rx)
  const dy = 255 / (ry * ry)
  for (let row = Math.max(0, Math.ceil(y - ry)); row <= bottom; row++) {
    const vertical = (row - y) ** 2 * dy
    let index = (row * width + left) * 4
    for (let col = left; col <= right; col++, index += 4) {
      const distance = vertical + (col - x) ** 2 * dx
      if (distance > 255) continue
      const amount = falloff[Math.floor(distance)] * alpha
      data[index] += color[0] * amount
      data[index + 1] += color[1] * amount
      data[index + 2] += color[2] * amount
    }
  }
}

export function createSea(ctx, width, height, horizon, radius) {
  const depth = height - horizon
  const layer = document.createElement('canvas')
  const scale = Math.min(1.5, ctx.canvas.width / width)
  layer.width = Math.ceil(width * scale)
  layer.height = Math.ceil(depth * scale)
  const brush = layer.getContext('2d', { alpha: false, willReadFrequently: true })
  const image = brush.createImageData(layer.width, layer.height)
  const blank = new Uint32Array(image.data.buffer)
  const water = ctx.createLinearGradient(0, horizon, 0, height)
  water.addColorStop(0, '#c65e76')
  water.addColorStop(0.075, '#613b72')
  water.addColorStop(0.23, '#232957')
  water.addColorStop(0.65, '#0b1637')
  water.addColorStop(1, '#03091c')

  // 越靠近观察者，粒子的间距和波浪的振幅越大。
  const rows = Math.min(132, Math.round(70 + depth / 8))
  const density = Math.max(1, width / 1500)
  const field = Array.from({ length: rows }, (_, index) => {
    const z = index / rows
    const spacing = (2.6 + 6.5 * z * z) * density
    const points = Array.from({ length: Math.ceil(width / spacing) + 6 }, (_, column) => ({
      x: (column - 3 + Math.random() * 0.68) * spacing,
      noise: Math.random() - 0.5,
      phase: Math.random() * Math.PI * 2
    }))
    return { z, points }
  })

  return (sunX, time) => {
    ctx.fillStyle = water
    ctx.fillRect(0, horizon, width, depth)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, horizon, width, depth)
    ctx.clip()
    ctx.translate(sunX, horizon)
    ctx.scale(radius * 1.3, depth * 1.25)
    const path = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    path.addColorStop(0, '#ffbe56')
    path.addColorStop(0.38, '#ff663c52')
    path.addColorStop(1, '#f1477300')
    ctx.fillStyle = path
    ctx.fillRect(-1, 0, 2, 1)
    ctx.restore()

    blank.fill(0xff000000)
    for (const { z, points } of field) {
      const distance = z * z
      const baseline = horizon + distance * depth * 1.32
      const amplitude = depth * distance * 0.16
      const frequency = 10 / (Math.max(width, height) * (0.36 + distance))
      const drift = Math.sin(z * 32 - time * 0.8) * distance
      const center = sunX + drift * radius * 0.38
      const spread = radius * (0.45 + distance * 0.86)
      for (const point of points) {
        const u = point.x * frequency
        const wave = Math.sin(u + z * 29 - time * 0.83)
          + 0.54 * Math.sin(1.67 * u - z * 42 + time * 1.15)
          + 0.24 * Math.sin(3.1 * u + z * 67 + time * 0.57)
        const y = baseline + wave * amplitude + point.noise * (1 + distance * 6)
        if (y < horizon || y > height + 8) continue
        const x = point.x + distance * 5 * Math.cos(u - time + 17 * z)
        const twinkle = Math.sin(point.phase + time * 1.9)
        const offset = (x - center) / spread
        const light = Math.exp(-offset * offset) * (0.9 + 0.48 * twinkle)
        const crest = Math.max(0, -wave * 0.61)
        const energy = 0.21 + crest * 0.63 + 0.23 * twinkle + point.noise * 0.3
        const bright = Math.max(0.05, energy + light * 0.74)
        const warm = light > 0.24 + point.noise * 0.3
        const color = warm ? 4 + Math.min(3, Math.floor(bright * 2.55))
          : Math.min(3, Math.floor(bright * 2.8))
        const size = (3 + distance * 5.4) * (0.58 + bright * 0.7)
        const length = size * (1.1 + light * 0.65)
        addLight(image, x * scale, (y - horizon) * scale, length * scale / 2,
          size * scale / 2, palette[color], Math.min(1, bright * 0.86))
      }
    }
    brush.putImageData(image, 0, 0)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(layer, 0, horizon, width, depth)
    ctx.globalCompositeOperation = 'source-over'
  }
}
