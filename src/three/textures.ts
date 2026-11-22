import * as THREE from 'three'

/** Tileable micro-relief for moulded/extruded rubber (height noise → normal map). */
export function makeRubberNormal(size = 256): THREE.CanvasTexture {
  const h = new Float32Array(size * size)
  // two octaves of wrapped value noise
  const octave = (cell: number, amp: number) => {
    const g = Math.ceil(size / cell)
    const grid = Array.from({ length: g * g }, () => Math.random())
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const gx = x / cell, gy = y / cell
        const x0 = Math.floor(gx), y0 = Math.floor(gy)
        const fx = gx - x0, fy = gy - y0
        const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
        const at = (i: number, j: number) => grid[(j % g) * g + (i % g)]
        const v = at(x0, y0) * (1 - sx) * (1 - sy) + at(x0 + 1, y0) * sx * (1 - sy) + at(x0, y0 + 1) * (1 - sx) * sy + at(x0 + 1, y0 + 1) * sx * sy
        h[y * size + x] += v * amp
      }
  }
  octave(4, 0.6)
  octave(16, 0.4)

  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const H = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]
  const strength = 2.2
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const i = (y * size + x) * 4
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255
      img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

/**
 * Cover print. u runs along the hose, v around it, so the text band is centred on
 * v = 0.25 which faces +Z (the default camera side). Canvas is ~square-pixel for
 * a 7 × 3.9 unit surface so the type is not stretched.
 */
export function makeMarkingTexture(text: string, aniso = 8): THREE.CanvasTexture {
  const W = 2048, H = 1024
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#17191d'
  ctx.fillRect(0, 0, W, H)
  const y = (1 - 0.25) * H
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(214,220,228,0.92)'
  let size = 64
  ctx.font = `600 ${size}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`
  const target = 880
  size = Math.min(80, (size * target) / ctx.measureText(text).width)
  ctx.font = `600 ${size}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`
  // v runs downward on the +Z face, so draw the text vertically mirrored to read upright on the hose
  ctx.save()
  ctx.translate(0, y)
  ctx.scale(1, -1)
  ;[90, 1130].forEach((x) => ctx.fillText(text, x, 0))
  ctx.restore()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = aniso
  return tex
}

/**
 * Moulded-in part marking, e.g. "VRI-(09)/(26)": letters plus a ring round each number, as on the
 * pads. Transparent background so it can sit on the rubber as a thin decal (use with alphaTest).
 */
export function makeMouldedMarking(parts: string[], w = 1024, h = 240, aniso = 8): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const size = h * 0.46
  ctx.font = `600 ${size}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#7b7f86'
  ctx.strokeStyle = '#7b7f86'
  ctx.lineWidth = h * 0.035
  // parts starting with "(" get a ring round them
  const gap = size * 0.28
  const items = parts.map((p) => {
    const ring = p.startsWith('(')
    const text = ring ? p.slice(1) : p
    return { text, ring, w: ctx.measureText(text).width + (ring ? size * 0.55 : 0) }
  })
  const total = items.reduce((s, i) => s + i.w, 0) + gap * (items.length - 1)
  let x = (w - total) / 2
  const y = h / 2
  for (const it of items) {
    if (it.ring) {
      ctx.beginPath()
      ctx.ellipse(x + it.w / 2, y, it.w / 2, size * 0.62, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillText(it.text, x + size * 0.275, y + size * 0.03)
    } else ctx.fillText(it.text, x, y + size * 0.03)
    x += it.w + gap
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = aniso
  return tex
}

/**
 * Moulded identification label as on the gangway frame: a rounded plate in two panels (logo, then the
 * date/batch lines), all lettering running bottom-to-top as on the part. The plate is slightly lighter
 * than the rubber; transparent outside it so it can sit on the frame as a decal (use with alphaTest).
 */
export function makeLabelTexture(w = 512, h = 448, aniso = 8): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const ink = '#6a6e75'
  const plate = (x: number, y: number, ww: number, hh: number, r: number) => {
    ctx.beginPath()
    ctx.roundRect(x, y, ww, hh, r)
    ctx.fillStyle = '#1c1d21'
    ctx.fill()
    ctx.strokeStyle = '#2b2d32'
    ctx.lineWidth = 9
    ctx.stroke()
    ctx.strokeStyle = '#121316'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  plate(8, 8, w * 0.46 - 10, h - 16, 40)
  plate(w * 0.46 + 4, 8, w * 0.54 - 12, h - 16, 40)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // text lines run upward: rotate the canvas a quarter turn and draw along the new x axis
  const line = (text: string, cx: number, cy: number, size: number, weight = 600, maxLen = h * 0.8) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(-Math.PI / 2)
    ctx.font = `${weight} ${size}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`
    const m = ctx.measureText(text).width
    if (m > maxLen) ctx.scale(maxLen / m, 1)
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
  line('VEXTRA', w * 0.17, h * 0.5, h * 0.2, 700, h * 0.62)
  line('VAISHNO RUBBER INDUSTRIES PVT. LTD.', w * 0.38, h * 0.5, h * 0.055, 600, h * 0.8)
  line('MFG. MONTH & YEAR - 09/ 2026', w * 0.6, h * 0.5, h * 0.062, 600, h * 0.8)
  line('BATCH / LOT NO. - 09/09', w * 0.74, h * 0.5, h * 0.062, 600, h * 0.8)
  line('R', w * 0.87, h * 0.5, h * 0.07, 600)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = aniso
  return tex
}

/** Soft elliptical contact shadow (alpha gradient). */
export function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.scale(1, 0.25)
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256)
  g.addColorStop(0, 'rgba(15,23,42,0.42)')
  g.addColorStop(0.5, 'rgba(15,23,42,0.16)')
  g.addColorStop(1, 'rgba(15,23,42,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 512, 512)
  return new THREE.CanvasTexture(c)
}

/**
 * Turning marks for machined metal: fine grooves that run around the part, as a lathe leaves them.
 * Rows of the texture vary and columns do not, so on lathe geometry (v runs along the profile) the
 * grooves circle the axis. Returns the normal map and a matching roughness map (green channel).
 */
export function makeMachinedTextures(size = 256): { normal: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  // 1D height profile: fine grooves plus a slower waviness
  const h = new Float32Array(size)
  let slow = 0
  for (let y = 0; y < size; y++) {
    slow = slow * 0.92 + (Math.random() - 0.5) * 0.3
    h[y] = (Math.random() - 0.5) * 0.9 + slow
  }
  const canvasOf = (pixel: (y: number) => [number, number, number]) => {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = size
    const ctx = c.getContext('2d')!
    const img = ctx.createImageData(4, size)
    for (let y = 0; y < size; y++) {
      const [r, g, b] = pixel(y)
      for (let x = 0; x < 4; x++) {
        const i = (y * 4 + x) * 4
        img.data[i] = r
        img.data[i + 1] = g
        img.data[i + 2] = b
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new THREE.CanvasTexture(c)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    return tex
  }
  const normal = canvasOf((y) => {
    const dy = (h[(y + 1) % size] - h[(y + size - 1) % size]) * 1.6
    const len = Math.hypot(dy, 1)
    return [128, ((-dy / len) * 0.5 + 0.5) * 255, ((1 / len) * 0.5 + 0.5) * 255]
  })
  // roughness multiplier 0.75…1: the groove bottoms are a touch duller than the crests
  const roughness = canvasOf((y) => {
    const v = (0.875 + Math.max(-0.125, Math.min(0.125, h[y] * 0.12))) * 255
    return [v, v, v]
  })
  return { normal, roughness }
}
