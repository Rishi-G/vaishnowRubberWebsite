import * as THREE from 'three'
import { kit, type DemoModel } from './kit'
import { elastomericPad } from './pad'
import { gangway } from './gangway'
import { airBrakeCoupling } from './airBrake'
import { spheribloc } from './spheribloc'
import { elasticRing } from './elasticRing'
import { puSideBearer } from './sideBearer'

export type { DemoModel }

/** places `n` ring meshes along a curve between two moving end frames */
function chain(n: number, build: (i: number) => THREE.Mesh) {
  const items = Array.from({ length: n }, (_, i) => build(i))
  return {
    items,
    place(a: THREE.Vector3, b: THREE.Vector3, yawB: number, bow = 0) {
      items.forEach((m, i) => {
        const t = n === 1 ? 0 : i / (n - 1)
        m.position.lerpVectors(a, b, t)
        m.position.x += bow * Math.sin(Math.PI * t)
        m.rotation.y = yawB * t
      })
    },
  }
}

/* 4 ─ UIC elastomer flange connection: convoluted elastomer between two flanges */
function uicFlange(): DemoModel {
  const k = kit()
  const flange = (z: number) => {
    const g = new THREE.Group()
    k.group.add(g)
    const disc = k.mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.16, 56).rotateX(Math.PI / 2), k.M.steel, g)
    disc.scale.set(1, 1, 1)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const bolt = k.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12).rotateX(Math.PI / 2), k.M.plated, g)
      bolt.position.set(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0)
    }
    g.position.z = z
    return g
  }
  const A = flange(-1.3), B = flange(1.3)
  const rings = chain(8, () => k.mesh(new THREE.TorusGeometry(0.95, 0.2, 18, 48), k.M.rubber))
  const a = new THREE.Vector3(), b = new THREE.Vector3()
  return {
    ...k.finish(),
    distance: 9,
    action: { title: 'Flexes with misalignment', caption: 'The elastomer connection absorbs offset and angular movement between passenger coaches.' },
    setAction(p) {
      B.position.set(0.7 * p, 0, 1.3 - 0.18 * p)
      B.rotation.y = 0.3 * p
      a.copy(A.position)
      b.copy(B.position)
      rings.place(a, b, 0.3 * p, 0.12 * p)
      void A
    },
  }
}

/** rubber annulus bonded between two steel sleeves; the inner sleeve displaces and the rubber deforms with it */
function bondedBush(o: { rIn: number; rOut: number; len: number; sleeve: number; axisCamera?: boolean; dir: 'y' | 'x'; title: string; caption: string; distance: number }): DemoModel {
  const k = kit()
  const SEG = 72, RAD = 7
  const inner = k.mesh(new THREE.CylinderGeometry(o.rIn, o.rIn, o.len * 1.25, 48).rotateX(Math.PI / 2), k.M.plated)
  const outer = k.mesh(new THREE.CylinderGeometry(o.rOut + o.sleeve, o.rOut + o.sleeve, o.len, 64, 1, true).rotateX(Math.PI / 2), k.M.steel)
  ;(outer.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide
  const rim = (zs: number) => k.mesh(new THREE.RingGeometry(o.rOut, o.rOut + o.sleeve, 64).translate(0, 0, zs), k.M.steel)
  const rims = [rim(o.len / 2), rim(-o.len / 2)]

  // deformable rubber end faces
  const faces = [1, -1].map((side) => {
    const pos = new Float32Array((RAD + 1) * (SEG + 1) * 3)
    const nor = new Float32Array(pos.length)
    for (let i = 0; i < nor.length; i += 3) nor[i + 2] = side
    const idx: number[] = []
    for (let r = 0; r < RAD; r++)
      for (let s = 0; s < SEG; s++) {
        const a = r * (SEG + 1) + s, b = a + 1, c = a + SEG + 1, d = c + 1
        side > 0 ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    g.setIndex(idx)
    g.userData.side = side
    return k.mesh(g, k.M.rubber)
  })
  faces.forEach((m) => (m.frustumCulled = false))
  // rubber wall inside the bore, seen through the gap
  const wall = k.mesh(new THREE.CylinderGeometry(o.rOut, o.rOut, o.len, 64, 1, true).rotateX(Math.PI / 2), k.M.rubber)
  ;(wall.material as THREE.MeshStandardMaterial).side = THREE.BackSide

  const update = (dx: number, dy: number) => {
    faces.forEach((m) => {
      const side = m.geometry.userData.side as number
      const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute
      for (let r = 0; r <= RAD; r++) {
        const t = r / RAD
        const rad = o.rIn + (o.rOut - o.rIn) * t
        const w = 1 - t // inner edge follows the sleeve fully, outer edge stays put
        for (let s = 0; s <= SEG; s++) {
          const th = (s / SEG) * Math.PI * 2
          pos.setXYZ(r * (SEG + 1) + s, Math.cos(th) * rad + dx * w, Math.sin(th) * rad + dy * w, (side * o.len) / 2)
        }
      }
      pos.needsUpdate = true
    })
    inner.position.set(dx, dy, 0)
  }
  update(0, 0)
  return {
    ...k.finish(),
    partsHeading: 'Construction, outside → in',
    parts: [
      { id: 'outer', label: 'Outer steel sleeve', detail: 'Fixed to the bogie frame.', objects: [outer, ...rims] },
      { id: 'rubber', label: 'Bonded rubber', detail: 'Vulcanised to both sleeves; it carries the movement.', objects: [...faces, wall] },
      { id: 'inner', label: 'Inner steel sleeve', detail: 'Moves under bogie load while the rubber deforms with it.', objects: [inner] },
    ],
    distance: o.distance,
    action: { title: o.title, caption: o.caption },
    setAction(p) {
      const d = 0.62 * Math.sin(p * Math.PI * 0.5) * (o.rOut - o.rIn)
      o.dir === 'y' ? update(0, -d) : update(d, 0)
    },
  }
}

const fiatBush = () =>
  bondedBush({
    rIn: 0.38, rOut: 1.05, len: 1.7, sleeve: 0.1, dir: 'y', distance: 8,
    title: 'Rubber deforms, steel stays bonded',
    caption: 'The inner sleeve moves under bogie load while the bonded rubber carries the movement.',
  })

const BUILDERS: Record<string, () => DemoModel> = {
  'elastomeric-pads-design-b': elastomericPad,
  'air-brake-hose-coupling': airBrakeCoupling,
  'inter-car-gangway-mounting': gangway,
  'uic-elastomer-flange-connections': uicFlange,
  'elastomer-metal-bonded-fiat-bogie': fiatBush,
  'pu-constant-contact-side-bearers': puSideBearer,
  'elastic-ring-traction-link': elasticRing,
  spheriblocs: spheribloc,
}

export function hasRailwayModel(slug: string) {
  return slug in BUILDERS
}

export function buildRailwayModel(slug: string): DemoModel {
  const build = BUILDERS[slug]
  if (!build) throw new Error(`No railway model for ${slug}`)
  return build()
}
