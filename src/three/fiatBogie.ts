import * as THREE from 'three'
import { kit, type DemoModel, type DemoPart } from './kit'
import { makeRubberNormal } from './textures'

/* 5 ─ Elastomer-metal bonded items for the FIAT bogie, modelled on the client's photographs.
   Eight parts stand on the table, tall ones at the back, flat ones in front:
   · axle box pivot bush (PL 33500060)        – near-square zinc sleeve with chamfered ends, a domed black rubber
                                                 ring at each end, and a zinc pin ending in a wide flat block
   · traction lever (33500010)                – squat sleeve, long square tabs, each with a big cross hole
   · ball joint roll link (33500022)          – sleeve with a ball joint inside, blackened pin, one tab turned 90°
   · traction centre elastic joint (33500034) – hollow bonded bush: thin outer sleeve, thick rubber, flanged inner sleeve
   · lateral bump stop (33500046)             – dusty cast flange with four ear holes, an oval wall, rubber lining and pad
   · longitudinal bump stop (33503795)        – stepped round rubber disc with a counterbored centre hole
   · primary bump stop (33503813)             – conical rubber buffer on a short threaded stud
   · primary suspension (33503801)            – thick flat rubber ring
   Every part is built with y = 0 on its base, then stood on the floor. Proportions follow the photos; sizes are indicative. */

const FLOOR = -1.7 // the stage's shadow plane
const ROWS = { back: -1.8, front: 2.2 } // z of the two rows
const COLS = [-4.6, -1.5, 1.6, 4.7] // x of the four columns

type Pt = [number, number]

/** convex hull (monotone chain) — joins an oval body and its four bolt ears into one casting outline */
function hull(pts: Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: Pt[] = []
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop()
    lower.push(q)
  }
  const upper: Pt[] = []
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop()
    upper.push(q)
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)]
}

/** smooth curve through points, as lathe profile points */
const spline = (pts: Pt[], n = 24): Pt[] =>
  new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal')
    .getPoints(n)
    .map((v) => [v.x, v.y] as Pt)

export function fiatBogie(): DemoModel {
  const k = kit()
  const std = (o: THREE.MeshStandardMaterialParameters) => k.track(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o }))

  // ── materials, matched to the photographs ──
  const grain = k.track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(3, 3)
  // zinc-plated sleeves: smooth and polished, as in the photos
  const zincSleeve = std({ color: 0xc2c8ce, metalness: 0.95, roughness: 0.3 })
  // zinc-plated flat tabs: orange-peel plating
  const zincTab = std({ color: 0xb4bbc1, metalness: 0.88, roughness: 0.4, normalMap: grain, normalScale: new THREE.Vector2(0.12, 0.12) })
  // blackened forged steel with bright machined faces
  const blackSteel = std({ color: 0x2b2e32, metalness: 0.75, roughness: 0.55, normalMap: grain, normalScale: new THREE.Vector2(0.2, 0.2) })
  // moulded rubber: dark blue-grey, matte
  const rubber = std({ color: 0x272a30, roughness: 0.88, normalMap: grain, normalScale: new THREE.Vector2(0.3, 0.3) })
  // sand-cast flange: dusty and rough
  const cast = std({ color: 0x3a3c40, metalness: 0.35, roughness: 0.9, normalMap: grain, normalScale: new THREE.Vector2(0.7, 0.7) })
  const stud = std({ color: 0x4d5156, metalness: 0.85, roughness: 0.45 })

  const lathe = (pts: Pt[], mat: THREE.Material, parent: THREE.Object3D, seg = 72) =>
    k.mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat, parent)
  const place = (g: THREE.Group, col: number, row: 'back' | 'front', lift = 0) => {
    g.position.set(COLS[col], FLOOR + lift, ROWS[row])
    k.group.add(g)
    return g
  }
  const extrude = (s: THREE.Shape, depth: number, bevel: number, mat: THREE.Material, parent: THREE.Object3D) =>
    k.mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 28 }), mat, parent)

  /** square block with chamfered edges and an optional cross hole (axis along z), centred on the origin */
  const tab = (w: number, h: number, t: number, hole: number, mat: THREE.Material, parent: THREE.Object3D) => {
    const s = new THREE.Shape()
    s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath()
    if (hole) {
      const p = new THREE.Path()
      p.absarc(0, 0, hole, 0, Math.PI * 2, true)
      s.holes.push(p)
    }
    const m = extrude(s, t - 0.08, 0.04, mat, parent)
    m.geometry.translate(0, 0, -(t - 0.08) / 2)
    return m
  }

  /** rubber end ring of a bush: domed, bulging out of the sleeve end, or set back inside it */
  const endRing = (R: number, pr: number, y: number, sign: 1 | -1, recess: boolean, flush = false) => {
    const g = new THREE.Group()
    const top = recess ? -0.04 : 0.3
    const dome = flush
      ? ([[R - 0.14, 0], [pr + 0.02, 0]] as Pt[])
      : recess
      ? [[R - 0.14, -0.04], [R * 0.6, -0.06], [pr + 0.12, -0.04], [pr + 0.04, 0.12]] as Pt[]
      : spline([[R - 0.12, 0.02], [R * 0.82, 0.19], [R * 0.52, 0.28], [pr + 0.16, 0.3], [pr + 0.04, 0.31]], 20)
    lathe([[R - 0.12, -0.2], ...dome, [pr, flush ? 0 : top + (recess ? 0.12 : 0.01)], [pr, -0.2]], rubber, g)
    g.scale.y = sign
    g.position.y = y
    return g
  }

  /**
   * A vertical bonded bush: sleeve + two rubber rings + a pin with a flat tab at each end.
   * Origin is the foot of the lower tab, so the part stands on y = 0.
   */
  const pinBush = (o: { R: number; H: number; ext: number; pr: number; tabW: number; tabH: number; tabT: number; hole: number; tilt?: boolean; ball?: number; pin?: THREE.Material; tabMat?: THREE.Material; recess?: boolean; flush?: boolean; turnTop?: boolean }) => {
    const g = new THREE.Group()
    const mid = o.ext + o.H / 2 // y of the sleeve centre
    const R = o.R
    const c = 0.06 // end chamfer
    const sleeve = lathe([[R - 0.14, -o.H / 2], [R - c, -o.H / 2], [R, -o.H / 2 + c], [R, o.H / 2 - c], [R - c, o.H / 2], [R - 0.14, o.H / 2]], zincSleeve, g, 96)
    sleeve.position.y = mid
    const rings = [endRing(R, o.pr, mid + o.H / 2, 1, !!o.recess, !!o.flush), endRing(R, o.pr, mid - o.H / 2, -1, !!o.recess, !!o.flush)]
    rings.forEach((r) => g.add(r))
    // the inner pin assembly pivots about the sleeve centre
    const inner = new THREE.Group()
    inner.position.y = mid
    g.add(inner)
    const total = o.H + o.ext * 2
    // the pin stops at the tabs' inner faces; running through them would plug their holes
    k.mesh(new THREE.CylinderGeometry(o.pr, o.pr, total - o.tabH * 2 + 0.04, 48), o.pin ?? zincTab, inner)
    if (o.ball) k.mesh(new THREE.SphereGeometry(o.ball, 40, 28), zincSleeve, inner).scale.y = 0.9
    ;([1, -1] as const).forEach((s) => {
      const t = tab(o.tabW, o.tabH, o.tabT, o.hole, o.tabMat ?? zincTab, inner)
      t.position.y = s * (total / 2 - o.tabH / 2)
      if (o.turnTop && s === 1) t.rotation.y = Math.PI / 2
    })
    const animate = (p: number) => {
      if (o.tilt) {
        const th = 0.2 * p
        inner.rotation.z = -th
        rings[0].position.x = 0.6 * (o.H / 2) * Math.sin(th)
        rings[1].position.x = -0.6 * (o.H / 2) * Math.sin(th)
        rings[0].rotation.z = -th * 0.6
        rings[1].rotation.z = th * 0.6
      } else {
        const d = 0.22 * p
        inner.position.x = d
        rings.forEach((r) => (r.position.x = d * 0.55))
      }
    }
    return { group: g, animate }
  }

  /* ───── back row: the four tall parts ───── */
  const pivot = pinBush({ R: 1.3, H: 2.3, ext: 0.85, pr: 0.34, tabW: 1.05, tabH: 0.5, tabT: 0.5, hole: 0 })
  place(pivot.group, 0, 'back')
  const lever = pinBush({ R: 0.92, H: 1.55, ext: 1.14, pr: 0.3, tabW: 1.0, tabH: 1.12, tabT: 0.5, hole: 0.27, flush: true })
  place(lever.group, 1, 'back')
  const roll = pinBush({ R: 1.05, H: 1.4, ext: 1.3, pr: 0.36, tabW: 0.9, tabH: 0.85, tabT: 0.5, hole: 0.2, tilt: true, ball: 0.62, pin: blackSteel, tabMat: blackSteel, recess: true, turnTop: true })
  place(roll.group, 2, 'back')

  // traction centre elastic joint: hollow bonded bush, thick rubber, flanged inner sleeve
  const joint = new THREE.Group()
  const jH = 1.5
  lathe([[1.0, 0], [1.1, 0], [1.16, 0.06], [1.16, jH - 0.06], [1.1, jH], [1.0, jH]], zincSleeve, joint, 96)
  const jRubber = lathe([[0.72, 0.04], [1.0, 0.04], [1.0, jH - 0.04], ...spline([[1.0, jH - 0.04], [0.9, jH + 0.02], [0.8, jH + 0.01]], 8), [0.72, jH - 0.02]], rubber, joint, 96)
  const jInnerG = new THREE.Group()
  joint.add(jInnerG)
  lathe([[0.64, 0], [0.72, 0], [0.72, jH - 0.02], [0.8, jH - 0.02], [0.8, jH + 0.12], [0.64, jH + 0.12]], zincSleeve, jInnerG, 96)
  place(joint, 3, 'back', 0.55)

  /* ───── front row: the four flat parts ───── */
  // lateral bump stop: cast flange (oval body + four bolt ears), oval wall, rubber lining, domed pad
  const lat = new THREE.Group()
  const ear = (sx: number, sz: number): Pt => [sx * 1.32, sz * 0.74]
  const outline: Pt[] = []
  for (let i = 0; i < 64; i++) outline.push([Math.cos((i / 64) * Math.PI * 2) * 1.5, Math.sin((i / 64) * Math.PI * 2) * 0.98])
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let i = 0; i < 20; i++) outline.push([ear(sx, sz)[0] + Math.cos((i / 20) * Math.PI * 2) * 0.34, ear(sx, sz)[1] + Math.sin((i / 20) * Math.PI * 2) * 0.34])
  const flange = new THREE.Shape(hull(outline).map(([x, y]) => new THREE.Vector2(x, y)))
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const h = new THREE.Path()
      h.absarc(ear(sx, sz)[0], ear(sx, sz)[1], 0.14, 0, Math.PI * 2, true)
      flange.holes.push(h)
    }
  const flat = (s: THREE.Shape, depth: number, bevel: number, mat: THREE.Material, y: number) => {
    const m = extrude(s, depth, bevel, mat, lat)
    m.geometry.rotateX(-Math.PI / 2)
    m.position.y = y
    return m
  }
  flat(flange, 0.2, 0.03, cast, 0)
  const oval = (a: number, b: number) => {
    const s = new THREE.Shape()
    s.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0)
    return s
  }
  const wall = oval(1.32, 0.9)
  wall.holes.push(new THREE.Path(oval(1.14, 0.72).getPoints(64)))
  flat(wall, 0.2, 0.02, cast, 0.2)
  flat(oval(1.14, 0.72), 0.1, 0, rubber, 0.2) // rubber lining in the dish
  const padG = new THREE.Group()
  padG.position.y = 0.3
  lat.add(padG)
  const stad = new THREE.Shape()
  const sw = 0.55, sr = 0.34
  stad.moveTo(-sw, -sr); stad.lineTo(sw, -sr); stad.absarc(sw, 0, sr, -Math.PI / 2, Math.PI / 2, false)
  stad.lineTo(-sw, sr); stad.absarc(-sw, 0, sr, Math.PI / 2, (3 * Math.PI) / 2, false)
  const padM = extrude(stad, 0.14, 0.09, rubber, padG)
  padM.geometry.rotateX(-Math.PI / 2)
  place(lat, 0, 'front')

  // longitudinal bump stop: stepped disc, counterbored centre hole
  const lon = new THREE.Group()
  lathe([[0.32, 0], [1.46, 0], [1.5, 0.04], [1.5, 0.12], [1.44, 0.16], [1.24, 0.16], [1.24, 0.38], [1.2, 0.42], [0.74, 0.42], [0.74, 0.3], [0.32, 0.3]], rubber, lon, 112)
  place(lon, 1, 'front')

  // primary bump stop: rounded rubber cone on a short threaded stud (stud hangs below the base)
  const pri = new THREE.Group()
  const priRubber = lathe([[0, 0], [1.08, 0], [1.14, 0.05], [1.12, 0.1], [0.8, 0.74], [0.74, 0.8], [0, 0.8]], rubber, pri, 96)
  const thread: Pt[] = [[0, 0]]
  for (let i = 0; i < 8; i++) thread.push([0.2, -0.05 - i * 0.07], [0.15, -0.085 - i * 0.07])
  thread.push([0.15, -0.6], [0, -0.6])
  lathe(thread, stud, pri, 28)
  place(pri, 2, 'front', 0.6)

  // primary suspension: thick flat rubber ring
  const sus = new THREE.Group()
  lathe([[0.76, 0], [1.5, 0], [1.56, 0.05], [1.56, 0.27], [1.5, 0.32], [0.76, 0.32]], rubber, sus, 112)
  place(sus, 3, 'front')

  const squash = (m: THREE.Object3D, p: number, down: number, out: number) => m.scale.set(1 + out * p, 1 - down * p, 1 + out * p)

  const parts: DemoPart[] = [
    { id: 'pivot', label: 'Axle box pivot bush', detail: 'PL No. 33500060 — rubber-bonded pin in a large sleeve, flat tab at each end.', objects: [pivot.group] },
    { id: 'lever', label: 'Traction lever', detail: 'PL No. 33500010 — bonded bush with two cross-drilled tabs.', objects: [lever.group] },
    { id: 'roll', label: 'Ball joint roll link', detail: 'PL No. 33500022 — ball joint inside the sleeve lets the link tilt.', objects: [roll.group] },
    { id: 'joint', label: 'Traction centre elastic joint', detail: 'PL No. 33500034 — hollow bonded bush with a flanged inner sleeve.', objects: [joint] },
    { id: 'lateral', label: 'Lateral bump stop', detail: 'PL No. 33500046 — rubber pad in a dished flange, bolted at four points.', objects: [lat] },
    { id: 'long', label: 'Longitudinal bump stop', detail: 'PL No. 33503795 — stepped rubber disc with a counterbored centre hole.', objects: [lon] },
    { id: 'primary', label: 'Primary bump stop', detail: 'PL No. 33503813 — conical rubber buffer on a threaded stud.', objects: [pri] },
    { id: 'susp', label: 'Primary suspension', detail: 'PL No. 33503801 — thick flat rubber ring.', objects: [sus] },
  ]

  return {
    ...k.finish(),
    parts,
    partsHeading: 'Bogie parts',
    distance: 24,
    action: {
      title: 'Bonded rubber takes the bogie movement',
      caption: 'Bushes shear or tilt about their pins while the bump stops, suspension ring and elastic joint compress and recover under bogie load.',
    },
    setAction(p) {
      pivot.animate(p)
      lever.animate(p)
      roll.animate(p)
      // elastic joint: the inner sleeve moves sideways, the rubber follows part of the way
      jInnerG.position.x = 0.2 * p
      jRubber.position.x = 0.07 * p
      squash(padG, p, 0.28, 0.05)
      squash(lon, p, 0.3, 0.06)
      squash(priRubber, p, 0.3, 0.07)
      squash(sus, p, 0.32, 0.05)
    },
  }
}
