import { gsap } from 'gsap'
import { createSky } from './sky.js'
import { createSea } from './sea.js'

const canvas = document.querySelector('canvas')
const context = canvas.getContext('2d', { alpha: false })
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const sun = { position: 0.5 }
const glide = gsap.quickTo(sun, 'position', { duration: 0.52, ease: 'power3.out' })
const clamp = gsap.utils.clamp(0, 1)
let target = 0.5
let scene
let time = 0

function draw() {
  const { width, radius, sky, sea } = scene
  const x = gsap.utils.clamp(radius * 1.06, width - radius * 1.06, width * sun.position)
  sky(x, time)
  sea(x, time)
}

function resize() {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height) return
  const scale = Math.min(devicePixelRatio, 2, Math.sqrt(3600000 / (width * height)))
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  context.setTransform(scale, 0, 0, scale, 0, 0)
  const horizon = Math.round(height * 0.557)
  const radius = Math.min(height * 0.158, width * 0.22)
  const sky = createSky(context, width, horizon, radius, scale)
  const sea = createSea(context, width, height, horizon, radius)
  scene = { width, radius, sky, sea }
  draw()
}

function move(position) {
  target = clamp(position)
  if (reducedMotion.matches) {
    sun.position = target
    draw()
  } else {
    glide(target)
  }
}

canvas.addEventListener('pointermove', event => {
  if (event.isPrimary) move(event.clientX / scene.width)
})
canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary) return
  canvas.setPointerCapture(event.pointerId)
  move(event.clientX / scene.width)
})
canvas.addEventListener('wheel', event => {
  if (event.ctrlKey) return
  const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0)
  if (delta) move(target + delta / scene.width)
})
window.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') move(target + 0.05)
  if (event.key === 'ArrowLeft') move(target - 0.05)
  if (event.key === 'Home') move(0.5)
})

function animate(_, elapsed) {
  time += Math.min(elapsed, 50) / 1000
  draw()
}

function syncMotion() {
  gsap.ticker.remove(animate)
  if (reducedMotion.matches || document.hidden) {
    glide.tween.pause()
    sun.position = target
    draw()
  } else {
    gsap.ticker.add(animate)
  }
}

resize()
new ResizeObserver(resize).observe(canvas)
reducedMotion.addEventListener('change', syncMotion)
document.addEventListener('visibilitychange', syncMotion)
syncMotion()
