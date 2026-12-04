import * as THREE from 'three'
import { kit, type DemoModel } from './kit'
import { elastomericPad } from './pad'
import { gangway } from './gangway'
import { airBrakeCoupling } from './airBrake'
import { spheribloc } from './spheribloc'
import { elasticRing } from './elasticRing'
import { puSideBearer } from './sideBearer'
import { fiatBogie } from './fiatBogie'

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

const BUILDERS: Record<string, () => DemoModel> = {
  'elastomeric-pads-design-b': elastomericPad,
  'air-brake-hose-coupling': airBrakeCoupling,
  'inter-car-gangway-mounting': gangway,
  'uic-elastomer-flange-connections': uicFlange,
  'elastomer-metal-bonded-fiat-bogie': fiatBogie,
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
