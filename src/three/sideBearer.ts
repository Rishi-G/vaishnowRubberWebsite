import * as THREE from 'three'
import { kit, smooth, type DemoModel } from './kit'
import { makeRubberNormal } from './textures'

/* 6 ─ Polyurethane constant-contact side bearer (CCSB), modelled on the client's component photos
   and the assembly video. It is a stack of separate parts:
   · a grey base: oval mounting flange (two bolt holes) carrying a round housing cup, flared into
     the flange at its foot;
   · a blue liner cup in the housing, with a small boss in its floor;
   · three white polyurethane rings, with a metal disc (carrying a pale PU dome) between each pair;
   · a grey flat-topped cap that closes over the housing and rides on the top ring.
   Action: under load the stack compresses and the rings bulge, then the whole thing separates into
   its parts. Dimensions are in model units; y = 0 at the top of the flange. */

const FL = { cx: 1.65, big: 1.3, ear: 0.62, t: 0.14, hole: 0.2 } // flange: centre of the ears, radii, thickness
const HOUSE = { r: 1.0, wall: 0.06, h: 1.25, floor: 0.2 }
const RING = { ri: 0.4, ro: 0.86, h: 0.42 }
const DISC = { r: 0.9, t: 0.06 }
const CAP = { r: 1.14, wall: 0.1, rim: 0.5, top: 1.7 }
const Y0 = HOUSE.floor + 0.04 // bottom of the stack

// stack, bottom to top: ring, disc, ring, disc, ring
const STACK = (() => {
  const out: { kind: 'ring' | 'disc'; y: number }[] = []
  let y = Y0
  for (const kind of ['ring', 'disc', 'ring', 'disc', 'ring'] as const) {
    const h = kind === 'ring' ? RING.h : DISC.t
    out.push({ kind, y: y + h / 2 })
    y += h
  }
  return out
})()

/** the oval mounting flange: a big circle and two small ones joined by straight tangents */
function flangeShape() {
  const { cx, big, ear } = FL
  const a = Math.acos((big - ear) / cx)
  const sh = new THREE.Shape()
  sh.moveTo(big * Math.cos(a), big * Math.sin(a))
  sh.lineTo(cx + ear * Math.cos(a), ear * Math.sin(a))
  sh.absarc(cx, 0, ear, a, -a, true)
  sh.lineTo(big * Math.cos(a), -big * Math.sin(a))
  sh.absarc(0, 0, big, -a, -(Math.PI - a), true)
  sh.lineTo(-cx - ear * Math.cos(a), -ear * Math.sin(a))
  sh.absarc(-cx, 0, ear, -(Math.PI - a), -(Math.PI + a), true)
  sh.lineTo(-big * Math.cos(a), big * Math.sin(a))
  sh.absarc(0, 0, big, Math.PI - a, a, true)
  for (const s of [-1, 1]) {
    const h = new THREE.Path()
    h.absarc(s * cx, 0, FL.hole, 0, Math.PI * 2, true)
    sh.holes.push(h)
  }
  return sh
}

/** rounded rectangle section (radius, y) for a ring, centred on y = 0 */
function ringSection(ri: number, ro: number, h: number, r: number) {
  const pts: THREE.Vector2[] = []
  const corner = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (i / 6) * (Math.PI / 2)
      pts.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
    }
  }
  corner(ro - r, h / 2 - r, 0)
  corner(ri + r, h / 2 - r, Math.PI / 2)
  corner(ri + r, -h / 2 + r, Math.PI)
  corner(ro - r, -h / 2 + r, (3 * Math.PI) / 2)
  pts.push(pts[0].clone())
  return pts
}

export function puSideBearer(): DemoModel {
  const k = kit()
  const std = (color: number, rough: number, metal = 0) => k.track(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: THREE.DoubleSide }))
  const grey = std(0x4d5157, 0.55, 0.3)
  const blue = std(0x1f5fd0, 0.42)
  const white = std(0xeeeee9, 0.55)
  const disc = std(0x8a8681, 0.5, 0.6)
  const dome = std(0xd2e6bb, 0.32)
  const grain = k.track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(3, 3)
  white.normalMap = grain
  white.normalScale = new THREE.Vector2(0.12, 0.12)

  const lathe = (pts: [number, number][] | THREE.Vector2[], material: THREE.Material, parent: THREE.Object3D) =>
    k.mesh(new THREE.LatheGeometry(pts.map((p) => (Array.isArray(p) ? new THREE.Vector2(p[0], p[1]) : p)), 96), material, parent)

  const root = new THREE.Group()
  k.group.add(root)

  // base: flange plate, then the housing cup with its flared foot
  const base = new THREE.Group()
  root.add(base)
  const fl = new THREE.ExtrudeGeometry(flangeShape(), { depth: FL.t, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 40 }).rotateX(Math.PI / 2)
  fl.translate(0, 0, 0) // rotateX(π/2) extrudes downward from y = 0
  k.mesh(fl, grey, base)
  const foot: [number, number][] = []
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2) // quarter-round fillet from the flange up the wall
    foot.push([HOUSE.r + 0.26 - 0.26 * Math.sin(a), 0.3 - 0.3 * Math.cos(a)])
  }
  lathe([[0, HOUSE.floor], [HOUSE.r - HOUSE.wall, HOUSE.floor], [HOUSE.r - HOUSE.wall, HOUSE.h], [HOUSE.r, HOUSE.h], ...foot.reverse()] as [number, number][], grey, base)

  // blue liner with a boss in its floor
  const liner = new THREE.Group()
  root.add(liner)
  const lr = HOUSE.r - HOUSE.wall - 0.01
  lathe([[0, 0.2], [lr - 0.03, 0.2], [lr - 0.03, 1.28], [lr + 0.03, 1.3], [lr, 1.3], [lr, 0.24], [0, 0.24]], blue, liner)
  k.mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 40), blue, liner).position.y = 0.27

  // stack of rings and discs (kept in order so they can be moved together)
  const parts = STACK.map((s) => {
    const g = new THREE.Group()
    root.add(g)
    if (s.kind === 'ring') {
      lathe(ringSection(RING.ri, RING.ro, RING.h, 0.1), white, g)
    } else {
      k.mesh(new THREE.CylinderGeometry(DISC.r, DISC.r, DISC.t, 64), disc, g)
      const d = k.mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.32, 1), dome, g)
      d.position.y = DISC.t / 2
    }
    return { g, y: s.y }
  })

  // cap: flat top, chamfered edge, closes over the housing
  const cap = new THREE.Group()
  root.add(cap)
  const rO = CAP.r, rI = CAP.r - CAP.wall, ceil = CAP.top - CAP.wall
  lathe([[0, ceil], [rI, ceil], [rI, CAP.rim], [rO, CAP.rim], [rO, CAP.top - 0.06], [rO - 0.06, CAP.top], [0, CAP.top]], grey, cap)

  root.position.y = -0.85
  // exploded rise of each group (liner, then stack bottom to top, then cap)
  const rise = { liner: 0.4, stack: [0.7, 1.0, 1.3, 1.6, 1.9], cap: 2.6 }
  const bottom = STACK[0].y - RING.h / 2

  return {
    ...k.finish(),
    partsHeading: 'Construction, top → bottom',
    parts: [
      { id: 'cap', label: 'Grey cap', detail: 'Flat-topped cap that closes over the housing and rides on the top ring.', objects: [cap] },
      { id: 'pu', label: 'PU rings and discs', detail: 'Three white polyurethane rings with a metal disc and pale PU dome between each pair.', objects: parts.map((q) => q.g) },
      { id: 'liner', label: 'Blue liner', detail: 'Cup inside the housing, with a small boss in its floor.', objects: [liner] },
      { id: 'base', label: 'Base housing', detail: 'Oval flange with two bolt holes carrying the round housing cup.', objects: [base] },
    ],
    distance: 12.5,
    action: { title: 'Constant contact under load', caption: 'The polyurethane rings stay in contact with the bolster, compressing and recovering as the body rolls. The bearer is built from a flanged housing, liner, PU rings, discs and a cap.' },
    setAction(p) {
      const load = Math.sin(Math.PI * smooth(p, 0, 0.35)) // 0 → 1 → 0: squeeze and recover
      const ex = smooth(p, 0.4, 1)
      const sy = 1 - 0.07 * load
      parts.forEach((q, i) => {
        const isRing = STACK[i].kind === 'ring'
        q.g.position.y = bottom + (q.y - bottom) * sy + rise.stack[i] * ex
        q.g.scale.set(isRing ? 1 + 0.05 * load : 1, isRing ? sy : 1, isRing ? 1 + 0.05 * load : 1)
      })
      liner.position.y = rise.liner * ex
      cap.position.y = (CAP.top - CAP.wall - bottom) * (sy - 1) + rise.cap * ex
      root.position.y = -0.85 - 1.2 * ex
    },
  }
}
