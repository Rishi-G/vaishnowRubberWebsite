import * as THREE from 'three'
import { kit, type DemoModel } from './kit'
import { makeLabelTexture, makeRubberNormal } from './textures'

/* 3 ─ Inter-car gangway mounting (vestibule frame), modelled on the client's photographs of the
   moulded part (a product shoot of the frame lying flat, plus a product render):
   · matte-satin black rubber: a cross tube over two long, near-round legs, the tube ending just
     past the legs' outer edges in rounded caps; a long raised band along the top of the tube and a
     moulded two-part ID label on its face;
   · each leg is a thin-walled tube with a slant-cut open mouth; the left mouth shows a metal liner
     and a bolted bracket, the right one a white liner;
   · a flat rubber flange runs round the inside of the U (down both legs, under the tube) edged
     with a steel strip and bolt heads, and continues past each mouth as a tab;
   · a small black patch with two silver discs on each leg, near the mouth.
   Flexes as the coaches articulate: the top of the frame sways sideways while the feet stay put.
   Dimensions are in model units; y = 0 at the lowest edge of the leg mouths. */

const LEG = {
  x: 1.11, // centre of each leg from the centre line (the door opening runs between the legs)
  top: 2.75, // length of the straight tube
  a: 0.21, // half-width (X)
  b: 0.27, // half-depth (Z): the legs stand out from the coach wall a bit more than they are wide
  wall: 0.04,
  cut: 0.05, // the mouth is cut on a slight slant: the front edge ends this much (x2) higher than the back
}
// the cross tube is as deep as the legs, so the legs run straight into it
const BAR = { len: 2.84, hy: 0.19, hz: LEG.b, y: LEG.top + 0.18 }
const FLANGE_Z = -0.11

/** thin-walled oval tube along -Y from y = 0 down to its slant-cut mouth; returns outer wall, inner wall and rim */
function legTube() {
  const nA = 72, nY = 24
  const mouth = (phi: number) => -LEG.top + LEG.cut * (1 + Math.cos(phi)) // phi = 0 faces +Z
  const surface = (inner: boolean) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    const a = LEG.a - (inner ? LEG.wall : 0), b = LEG.b - (inner ? LEG.wall : 0)
    for (let j = 0; j <= nY; j++)
      for (let i = 0; i <= nA; i++) {
        const phi = (i / nA) * Math.PI * 2 + Math.PI // seam on the hidden back
        const y = (j / nY) * mouth(phi)
        pos.push(a * Math.sin(phi), y, b * Math.cos(phi))
        uv.push((i / nA) * 1.8, -y)
      }
    for (let j = 0; j < nY; j++)
      for (let i = 0; i < nA; i++) {
        const p = j * (nA + 1) + i, q = p + nA + 1
        idx.push(p, q, p + 1, p + 1, q, q + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  const rimPos: number[] = [], rimUv: number[] = [], rimIdx: number[] = []
  for (let i = 0; i <= nA; i++) {
    const phi = (i / nA) * Math.PI * 2 + Math.PI
    const y = mouth(phi)
    rimPos.push(LEG.a * Math.sin(phi), y, LEG.b * Math.cos(phi), (LEG.a - LEG.wall) * Math.sin(phi), y, (LEG.b - LEG.wall) * Math.cos(phi))
    rimUv.push(i / nA, 0, i / nA, 0.1)
  }
  for (let i = 0; i < nA; i++) rimIdx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  const rim = new THREE.BufferGeometry()
  rim.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3))
  rim.setAttribute('uv', new THREE.Float32BufferAttribute(rimUv, 2))
  rim.setIndex(rimIdx)
  rim.computeVertexNormals()
  return { outer: surface(false), inner: surface(true), rim }
}

/** set false to show the frame on its own */
const SHOW_COACH = false

/** the end of a coach behind the frame, as in the mounting photographs: painted body panel, a door opening
    between the legs and a pair of white doors with capsule windows set back in it */
function coachEnd(k: ReturnType<typeof kit>) {
  const panel = k.track(new THREE.MeshStandardMaterial({ color: 0xaeb8c4, roughness: 0.6, metalness: 0.1 }))
  const door = k.track(new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.55, metalness: 0.1 }))
  const glass = k.track(new THREE.MeshStandardMaterial({ color: 0x8aa0b4, roughness: 0.15, metalness: 0.3 }))
  const dark = k.track(new THREE.MeshStandardMaterial({ color: 0x353a40, roughness: 0.8 }))
  const W = 5.4, y0 = -0.5, y1 = 3.9 // panel extent
  const gap = LEG.x - LEG.a // half-width of the door opening
  const top = LEG.top - 0.15
  const sh = new THREE.Shape()
  sh.moveTo(-W / 2, y0)
  sh.lineTo(W / 2, y0)
  sh.lineTo(W / 2, y1)
  sh.lineTo(-W / 2, y1)
  sh.closePath()
  const hole = new THREE.Path()
  hole.moveTo(-gap, 0)
  hole.lineTo(-gap, top)
  hole.lineTo(gap, top)
  hole.lineTo(gap, 0)
  hole.closePath()
  sh.holes.push(hole)
  const depth = 0.22
  const slab = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false })
  slab.translate(0, 0, -LEG.b - depth - 0.005)
  const group = new THREE.Group()
  k.group.add(group)
  k.mesh(slab, panel, group)
  // dark recess behind the doors, the two doors and their windows
  const zBack = -LEG.b - depth - 0.005
  k.mesh(new THREE.BoxGeometry(gap * 2, top, 0.02), dark, group).position.set(0, top / 2, zBack + 0.02)
  for (const sgn of [-1, 1]) {
    const dw = gap - 0.02
    const dx = sgn * (dw / 2 + 0.01)
    k.mesh(k.box(dw, top - 0.2, 0.05, 0.01), door, group).position.set(dx, (top - 0.2) / 2, zBack + 0.1)
    const win = new THREE.Shape()
    const ww = 0.3, wh = 0.8, r = 0.2
    win.moveTo(-ww / 2, -wh / 2 + r)
    win.lineTo(-ww / 2, wh / 2 - r)
    win.absarc(0, wh / 2 - r, ww / 2, Math.PI, 0, true)
    win.lineTo(ww / 2, -wh / 2 + r)
    win.absarc(0, -wh / 2 + r, ww / 2, 0, Math.PI, true)
    k.mesh(new THREE.ShapeGeometry(win), glass, group).position.set(dx + sgn * 0.12, top * 0.62, zBack + 0.128)
  }
  return group
}

export function gangway(): DemoModel {
  const k = kit()
  // moulded rubber: dark, satin, with a fine grain; nothing like polished plastic
  const grain = k.track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(4, 4)
  const rubber = k.track(new THREE.MeshPhysicalMaterial({ color: 0x17181b, roughness: 0.52, clearcoat: 0.1, clearcoatRoughness: 0.55, normalMap: grain, normalScale: new THREE.Vector2(0.07, 0.07), side: THREE.DoubleSide }))
  const trim = k.track(new THREE.MeshStandardMaterial({ color: 0x131417, roughness: 0.68 }))
  const flat = k.track(new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.7 }))
  const patch = k.track(new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.3 }))
  const liner = k.track(new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.92 }))
  const sheet = k.track(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 0.7, side: THREE.DoubleSide }))
  const zinc = k.track(new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.42, metalness: 0.9 }))
  const frame = new THREE.Group()
  k.group.add(frame)

  // cross tube: oval on top, flat underside, rounded ends (profile extruded, then turned to run along X)
  const bev = 0.05 // the bevel adds this all round
  const hz = BAR.hz - bev, hy = BAR.hy - bev
  const prof = new THREE.Shape()
  prof.moveTo(-hz + 0.03, -hy)
  prof.lineTo(hz - 0.03, -hy)
  prof.quadraticCurveTo(hz, -hy, hz, -hy + 0.03)
  prof.lineTo(hz, 0)
  prof.absellipse(0, 0, hz, hy, 0, Math.PI, false, 0)
  prof.lineTo(-hz, -hy + 0.03)
  prof.quadraticCurveTo(-hz, -hy, -hz + 0.03, -hy)
  const barGeo = new THREE.ExtrudeGeometry(prof, { depth: BAR.len - 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: bev, bevelSegments: 8, curveSegments: 28 })
  barGeo.translate(0, 0, -(BAR.len - 0.2) / 2)
  barGeo.rotateY(Math.PI / 2)
  k.mesh(barGeo, rubber, frame).position.y = BAR.y

  // long raised band along the round top of the front
  const t = Math.asin(0.09 / BAR.hy)
  const nz = Math.atan2((BAR.hy * Math.sin(t)) / BAR.hy ** 2, (BAR.hz * Math.cos(t)) / BAR.hz ** 2) // surface normal tilt there
  const front = BAR.hz * Math.cos(t)
  const band = k.mesh(k.box(1.5, 0.07, 0.02, 0.008), trim, frame)
  band.position.set(0, BAR.y + 0.09, front + 0.006)
  band.rotation.x = -nz
  const rib = k.mesh(k.box(1.5, 0.014, 0.014, 0.005), trim, frame)
  rib.position.set(0, BAR.y + 0.135, front - 0.012)
  rib.rotation.x = -nz

  // ID label: two-part moulded plate on the flat front below the band, and a second one on the
  // outer face of the right leg (built after the legs, further down)
  const decalMat = k.track(new THREE.MeshStandardMaterial({ map: k.track(makeLabelTexture()), alphaTest: 0.35, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }))
  k.mesh(new THREE.PlaneGeometry(0.32, 0.28), decalMat, frame).position.set(0, BAR.y - 0.05, BAR.hz + 0.004)

  // mounting flange along the top back edge, rising above the tube (it is screwed to the coach roof line)
  const brim = k.mesh(k.box(BAR.len - 0.3, 0.2, 0.035, 0.012), rubber, frame)
  brim.position.set(0, BAR.y + BAR.hy - 0.01, -BAR.hz + 0.08)
  brim.rotation.x = 0.3

  // flange round the inside of the U with its steel edge strip and bolt heads
  const bolt = new THREE.CylinderGeometry(0.013, 0.013, 0.014, 6).rotateX(Math.PI / 2)
  const flange = (w: number, len: number, alongY: boolean, at: THREE.Vector3, edge: number) => {
    const g = new THREE.Group()
    g.position.copy(at)
    frame.add(g)
    const e = w / 2 - 0.007 // distance of the steel strip from the middle of the flange
    k.mesh(k.box(alongY ? w : len, alongY ? len : w, 0.024, 0.004), flat, g)
    k.mesh(k.box(alongY ? 0.014 : len, alongY ? len : 0.014, 0.034, 0.003), zinc, g).position.set(alongY ? edge * e : 0, alongY ? 0 : -e, 0)
    const n = Math.max(2, Math.round(len / 0.36))
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n - 0.5) * (len - 0.1)
      k.mesh(bolt.clone(), zinc, g).position.set(alongY ? edge * e : s, alongY ? s : -e, 0.022)
    }
  }
  flange(0.11, 2 * (LEG.x - LEG.a) + 0.14, false, new THREE.Vector3(0, BAR.y - BAR.hy - 0.06, FLANGE_Z), 0)

  const tube = legTube()
  const dome = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).scale(LEG.a, LEG.a * 0.9, LEG.b)
  const patchShape = new THREE.Shape()
  patchShape.moveTo(-0.032, -0.1)
  patchShape.lineTo(0.032, -0.1)
  patchShape.lineTo(0.032, 0.1)
  patchShape.lineTo(-0.032, 0.1)
  patchShape.closePath()
  const patchGeo = new THREE.ExtrudeGeometry(patchShape, { depth: 0.008, bevelEnabled: false })

  for (const out of [-1, 1] as const) {
    const leg = new THREE.Group()
    leg.position.set(out * LEG.x, LEG.top, 0)
    frame.add(leg)

    k.mesh(tube.outer.clone(), rubber, leg)
    k.mesh(tube.inner.clone(), rubber, leg)
    k.mesh(tube.rim.clone(), rubber, leg)
    k.mesh(dome.clone(), rubber, leg)

    // flange down the inner edge of the leg; the same sheet carries on past the mouth as a tab
    const inward = -out
    const fx = inward * (LEG.a + 0.03)
    const run = LEG.top - 0.04
    flange(0.12, run, true, new THREE.Vector3(out * LEG.x + fx, LEG.top - 0.02 - run / 2, FLANGE_Z), inward)
    k.mesh(k.box(0.12, 0.26, 0.024, 0.004), flat, leg).position.set(fx, -LEG.top - 0.12, FLANGE_Z)

    // tab hanging off the back wall below the mouth
    k.mesh(k.box(0.17, 0.28, 0.022, 0.004), flat, leg).position.set(out * 0.06, -LEG.top - 0.1, -(LEG.b - 0.012))

    // small black patch with two silver discs on the front, a little outward, near the mouth
    const ang = out * 0.25
    const btn = new THREE.Group()
    btn.position.set(LEG.a * Math.sin(ang), -LEG.top + 0.62, LEG.b * Math.cos(ang))
    btn.rotation.y = Math.atan2(Math.sin(ang) / LEG.a ** 2, Math.cos(ang) / LEG.b ** 2)
    leg.add(btn)
    k.mesh(patchGeo.clone(), patch, btn).position.z = -0.002
    for (const dy of [0.036, -0.036]) {
      k.mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 28).rotateX(Math.PI / 2), zinc, btn).position.set(0, dy, 0.012)
    }

    // inside the mouth: metal liner and bracket (left), white liner (right)
    const ia = LEG.a - LEG.wall - 0.012, ib = LEG.b - LEG.wall - 0.012
    if (out < 0) {
      const lin = k.mesh(new THREE.CylinderGeometry(1, 1, 0.36, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76).scale(ia, 1, ib), sheet, leg)
      lin.position.y = -LEG.top + 0.3
      const bracket = new THREE.Group()
      bracket.position.set(0.02, -LEG.top + 0.26, -(ib - 0.015))
      bracket.rotation.z = 0.45
      leg.add(bracket)
      k.mesh(k.box(0.2, 0.085, 0.012, 0.002), zinc, bracket)
      for (const bx of [-0.055, 0.055]) {
        k.mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.05, 12).rotateX(Math.PI / 2), zinc, bracket).position.set(bx, 0, 0.03)
        k.mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 6).rotateX(Math.PI / 2), zinc, bracket).position.set(bx, 0, 0.012)
      }
    } else {
      // upright and well inside the wall, so it only shows when you look up into the mouth
      const plug = k.mesh(new THREE.CylinderGeometry(1, 1, 0.5, 40).scale(ia - 0.015, 1, ib - 0.015), liner, leg)
      plug.position.set(0, -LEG.top + 0.5, 0)
    }
  }

  // label wrapped onto the outer face of the right leg, as on the part
  {
    const rows = 12, cols = 24, w = 0.3, h = 0.27, yc = -1.45
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    const half = w / 2 / ((LEG.a + LEG.b) / 2) // angle covered by half the label width
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, v = j / rows
        const phi = Math.PI / 2 - half + u * 2 * half
        pos.push(LEG.x + (LEG.a + 0.004) * Math.sin(phi), LEG.top + yc + (v - 0.5) * h, (LEG.b + 0.004) * Math.cos(phi))
        uv.push(u, v)
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const p = j * (cols + 1) + i, q = p + cols + 1
        idx.push(p, p + 1, q, p + 1, q + 1, q)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    k.mesh(g, decalMat, frame)
  }

  const coach = SHOW_COACH ? coachEnd(k) : null

  // the frame's meshes sorted into parts by what they are made of
  const byMaterial = (mats: THREE.Material[]) => {
    const out: THREE.Object3D[] = []
    frame.traverse((c) => {
      const m = c as THREE.Mesh
      if (m.isMesh && mats.includes(m.material as THREE.Material)) out.push(m)
    })
    return out
  }

  k.group.position.y = -1.45

  return {
    ...k.finish(),
    partsHeading: 'Construction',
    parts: [
      { id: 'rubber', label: 'Moulded rubber frame', detail: 'Cross tube over two legs, with the raised band and ID label.', objects: byMaterial([rubber, trim, decalMat, patch]) },
      { id: 'flange', label: 'Flange and fixings', detail: 'Flat rubber flange edged with a steel strip and bolt heads.', objects: byMaterial([flat, zinc]) },
      { id: 'liner', label: 'Leg liners', detail: 'Metal liner and bracket in one leg mouth, white liner in the other.', objects: byMaterial([sheet, liner]) },
      ...(coach ? [{ id: 'coach', label: 'Coach end (illustrative)', detail: 'Body panel, door opening and doors the frame is mounted around.', objects: [coach] }] : []),
    ],
    distance: SHOW_COACH ? 14 : 12.5,
    action: { title: 'Frame flexes as coaches articulate', caption: 'The rubber frame seals the gap between coaches and takes up lateral movement on curves.' },
    setAction(p) {
      frame.matrixAutoUpdate = false
      frame.matrix.set(1, 0.12 * p, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1) // x shifts with height: the feet stay, the top sways
      frame.matrixWorldNeedsUpdate = true
    },
  }
}
