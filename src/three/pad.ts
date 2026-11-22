import * as THREE from 'three'
import { kit, smooth, type DemoModel } from './kit'
import { makeMouldedMarking, makeRubberNormal } from './textures'

/* 1 ─ Elastomeric pad (Design-B), modelled on the client's photographs of the moulded part:
   · a thin painted-green base plate (a little larger than everything above it) with two long slots
     near its ends and five faint spots on the underside;
   · on it two thin black steel plates, one stacked on the other with a recessed groove between;
   · a textured rubber body on top of them — a thin layer under the plate, and at both ends a
     wedge whose outer face sweeps up in a concave curve (the moulded "VRI-09/26" mark sits on it);
   · a painted green steel plate bonded to the rubber, its ends turned up into lips that the
     rubber wedges wrap, with five bonding spots on its face.
   Compresses, then shears: the layer under the plate squashes and shears, the end walls ride up
   and over with the plate. Dimensions are in model units, y = 0 at the top of the base plates. */
export function elastomericPad(): DemoModel {
  const k = kit()
  const HP = 0.2 // rubber layer under the plate
  const TOP = 0.64 // lip tip
  const LIP_X = 0.88 // outer face of the lips, from the centre
  const T = 0.045 // plate steel
  const RUBBER_D = 1.92, TRAY_D = 2.08
  const COMPRESS = 0.32, SHEAR = 0.17

  const finish = (color: number, rough: number, metal: number) => k.track(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }))
  const grain = k.track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(2.6, 2.6)
  const rubber = k.track(new THREE.MeshStandardMaterial({ color: 0x2c2e32, roughness: 0.62, normalMap: grain, normalScale: new THREE.Vector2(0.8, 0.8) }))
  const paint = k.track(new THREE.MeshStandardMaterial({ color: 0x154a20, roughness: 0.72, metalness: 0.05, normalMap: grain, normalScale: new THREE.Vector2(0.3, 0.3) }))
  const steel = finish(0x1a1b1e, 0.5, 0.6)
  const groove = finish(0x0b0c0d, 0.8, 0.2)
  const baseGreen = k.track(new THREE.MeshStandardMaterial({ color: 0x12381b, roughness: 0.7, metalness: 0.1, normalMap: grain, normalScale: new THREE.Vector2(0.15, 0.15) }))
  const baseSpot = finish(0x1b4a26, 0.7, 0.1)
  const spot = finish(0x4d5a39, 0.8, 0.1)

  // green base plate with two slots (through-cuts, so the black plate shows in them)
  const BW = 3.0, BD = 2.3, BT = 0.07, BY = -0.25 - BT // size and underside level
  const bs = new THREE.Shape()
  bs.moveTo(-BW / 2, -BD / 2)
  bs.lineTo(BW / 2, -BD / 2)
  bs.lineTo(BW / 2, BD / 2)
  bs.lineTo(-BW / 2, BD / 2)
  bs.closePath()
  for (const sx of [-1.1, 1.1]) {
    const h = new THREE.Path()
    h.moveTo(sx - 0.1, -0.7)
    h.lineTo(sx - 0.1, 0.7)
    h.lineTo(sx + 0.1, 0.7)
    h.lineTo(sx + 0.1, -0.7)
    h.closePath()
    bs.holes.push(h)
  }
  const baseGeo = new THREE.ExtrudeGeometry(bs, { depth: BT, bevelEnabled: false }).rotateX(Math.PI / 2)
  baseGeo.translate(0, BY + BT, 0) // rotateX(π/2) extrudes downward from y = 0
  const basePlate = k.mesh(baseGeo, baseGreen)
  const baseSpots: THREE.Object3D[] = []
  for (const [x, z] of [[-0.45, -0.56], [0.45, -0.56], [0, 0], [-0.45, 0.56], [0.45, 0.56]]) {
    baseSpots.push(k.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 24), baseSpot))
    baseSpots[baseSpots.length - 1].position.set(x, BY - 0.004, z)
  }

  // base: lower plate, recessed groove, upper plate (the upper one is a touch bigger, as in the photos)
  const lower = k.mesh(k.box(2.68, 0.09, 2.08, 0.012), steel)
  lower.position.y = -0.205
  const gap = k.mesh(k.box(2.54, 0.08, 1.94, 0.01), groove)
  gap.position.y = -0.125
  const upper = k.mesh(k.box(2.8, 0.09, 2.2, 0.012), steel)
  upper.position.y = -0.045

  // rubber body: a U in side view, walls swept up to the lip tips in a concave curve, extruded across the width
  const FOOT = 1.3
  const wall = new THREE.QuadraticBezierCurve(new THREE.Vector2(FOOT, 0), new THREE.Vector2(LIP_X + 0.03, 0.035), new THREE.Vector2(LIP_X + 0.02, TOP - 0.03))
  const wallPts = wall.getPoints(28)
  const prof = new THREE.Shape()
  prof.moveTo(-FOOT, 0)
  prof.lineTo(FOOT, 0)
  wallPts.slice(1).forEach((p) => prof.lineTo(p.x, p.y))
  prof.lineTo(LIP_X, TOP - 0.03)
  prof.lineTo(LIP_X, HP)
  prof.lineTo(-LIP_X, HP)
  prof.lineTo(-LIP_X, TOP - 0.03)
  wallPts.slice(0, -1).reverse().forEach((p) => prof.lineTo(-p.x, p.y))
  prof.closePath()
  const bodyGeo = new THREE.ExtrudeGeometry(prof, { depth: RUBBER_D, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 1, curveSegments: 1 })
  bodyGeo.translate(0, 0, -RUBBER_D / 2)
  const body = k.mesh(bodyGeo, rubber)

  // moulded mark on the outer face of the +X wall (the wall that faces the default camera)
  const markT0 = 0.3, markT1 = 0.62, markW = 0.86
  const markPts = Array.from({ length: 13 }, (_, i) => markT0 + ((markT1 - markT0) * i) / 12).map((t) => {
    const p = wall.getPoint(t), tg = wall.getTangent(t)
    return { p, n: new THREE.Vector2(tg.y, -tg.x) }
  })
  let arc = 0
  const arcAt = markPts.map((m, i) => (i ? (arc += m.p.distanceTo(markPts[i - 1].p)) : 0))
  const markTex = k.track(makeMouldedMarking(['VRI-', '(09', '/', '(26'], 1024, Math.round((1024 * arc) / markW)))
  const markMat = k.track(new THREE.MeshStandardMaterial({ map: markTex, alphaTest: 0.35, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  const markPos: number[] = [], markUv: number[] = [], markIdx: number[] = []
  markPts.forEach((m, i) => {
    for (const [j, z] of [-markW / 2, markW / 2].entries()) {
      markPos.push(m.p.x + m.n.x * 0.016, m.p.y + m.n.y * 0.016, z)
      markUv.push(1 - (z + markW / 2) / markW, arcAt[i] / arc) // text reads along -Z, seen from outside
      if (i && j === 0) markIdx.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, (i - 1) * 2 + 1, i * 2, i * 2 + 1)
    }
  })
  const markGeo = new THREE.BufferGeometry()
  markGeo.setAttribute('position', new THREE.Float32BufferAttribute(markPos, 3))
  markGeo.setAttribute('uv', new THREE.Float32BufferAttribute(markUv, 2))
  markGeo.setIndex(markIdx)
  markGeo.computeVertexNormals()
  const mark = k.mesh(markGeo, markMat)

  // painted plate: flat, both ends turned up into lips (rounded bends), five bonding spots
  const tray = new THREE.Group()
  k.group.add(tray)
  const Ro = 0.09, Ri = Ro - T, ix = LIP_X - T
  const ts = new THREE.Shape()
  ts.moveTo(-LIP_X + Ro, HP)
  ts.lineTo(LIP_X - Ro, HP)
  ts.quadraticCurveTo(LIP_X, HP, LIP_X, HP + Ro)
  ts.lineTo(LIP_X, TOP)
  ts.lineTo(ix, TOP)
  ts.lineTo(ix, HP + T + Ri)
  ts.quadraticCurveTo(ix, HP + T, ix - Ri, HP + T)
  ts.lineTo(-ix + Ri, HP + T)
  ts.quadraticCurveTo(-ix, HP + T, -ix, HP + T + Ri)
  ts.lineTo(-ix, TOP)
  ts.lineTo(-LIP_X, TOP)
  ts.lineTo(-LIP_X, HP + Ro)
  ts.quadraticCurveTo(-LIP_X, HP, -LIP_X + Ro, HP)
  const trayGeo = new THREE.ExtrudeGeometry(ts, { depth: TRAY_D, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 1, curveSegments: 8 })
  trayGeo.translate(0, 0, -TRAY_D / 2)
  k.mesh(trayGeo, paint, tray)
  for (const [x, z] of [[-0.45, -0.56], [0.45, -0.56], [0, 0], [-0.45, 0.56], [0.45, 0.56]]) {
    const d = k.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 24), spot, tray)
    d.position.set(x, HP + T + 0.006, z)
  }
  k.group.position.y = -0.16

  // rubber vertices are moved directly so each part of the body can do its own thing
  const parts = [body, mark].map((m) => ({ geo: m.geometry as THREE.BufferGeometry, rest: Float32Array.from((m.geometry as THREE.BufferGeometry).getAttribute('position').array as Float32Array) }))
  let last = ''
  const warp = (c: number, s: number) => {
    const key = `${c.toFixed(4)}/${s.toFixed(4)}`
    if (key === last) return
    last = key
    const sy = 1 - COMPRESS * c, dx = SHEAR * s
    for (const { geo, rest } of parts) {
      const pos = geo.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2]
        if (y <= HP) {
          // layer under the plate: squashed, bulging out at its free sides, sheared
          const f = Math.max(0, y) / HP
          pos.setXYZ(i, x + dx * f, y * sy, z * (1 + 0.07 * c * Math.sin(Math.PI * f)))
        } else {
          // walls above the plate level move with the plate
          pos.setXYZ(i, x + dx, HP * sy + (y - HP), z)
        }
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    }
  }

  return {
    ...k.finish(),
    partsHeading: 'Construction, top → bottom',
    parts: [
      { id: 'plate', label: 'Painted steel plate', detail: 'Bonded to the rubber; its ends are turned up into lips.', objects: [tray] },
      { id: 'rubber', label: 'Rubber body', detail: 'Textured rubber layer with a moulded wedge at each end.', objects: [body, mark] },
      { id: 'steel', label: 'Black steel plates', detail: 'Two stacked plates with a recessed groove between them.', objects: [upper, gap, lower] },
      { id: 'base', label: 'Green base plate', detail: 'Larger painted plate with two slots, carries the load into the bogie.', objects: [basePlate, ...baseSpots] },
    ],
    distance: 7.8,
    action: { title: 'Compression, then shear', caption: 'The rubber compresses under load, then shears as the bogie moves; the steel plate keeps the load spread.' },
    setAction(p) {
      const c = smooth(p, 0, 0.5), s = smooth(p, 0.5, 1)
      warp(c, s)
      tray.position.set(SHEAR * s, -HP * COMPRESS * c, 0)
    },
  }
}
