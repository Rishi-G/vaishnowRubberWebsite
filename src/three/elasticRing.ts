import * as THREE from 'three'
import { kit, smooth, type DemoModel } from './kit'

/* 7 ─ Polyurethane elastic ring for the traction link (WAP-5 / WAP-7 / WAG-9), modelled on the
   client's photograph: a single piece of cast amber-orange polyurethane, no metal at all.
   · a short, thick-walled drum with a wide flat top face and a rounded outer rim;
   · a big round bore with a small step round its mouth, and a rounded bore edge;
   · a glossy, slightly translucent cast surface, deeper orange where it is thick.
   Dimensions are in model units, ring standing on its axis, y = 0 at the middle. */

const R = 1.5 // outer radius
const BORE = 0.9 // bore radius
const HALF = 0.66 // half height

/** half-section of the ring as (radius, y) points, going round the solid */
function section(): THREE.Vector2[] {
  const sh = new THREE.Shape()
  const p = (r: number, y: number) => new THREE.Vector2(r, y)
  sh.moveTo(BORE + 0.02, -HALF) // bottom, at the bore
  sh.lineTo(R - 0.14, -HALF)
  sh.quadraticCurveTo(R - 0.02, -HALF, R - 0.02, -HALF + 0.12) // rounded bottom corner
  sh.lineTo(R + 0.015, HALF - 0.16) // wall leans out slightly towards the top
  sh.quadraticCurveTo(R + 0.025, HALF, R - 0.12, HALF) // rounded rim
  sh.lineTo(BORE + 0.26, HALF) // wide flat top face
  sh.lineTo(BORE + 0.2, HALF - 0.03) // small step round the bore mouth
  sh.lineTo(BORE + 0.1, HALF - 0.03)
  sh.quadraticCurveTo(BORE, HALF - 0.03, BORE, HALF - 0.14) // rounded bore edge
  sh.lineTo(BORE, -HALF + 0.1)
  sh.quadraticCurveTo(BORE, -HALF, BORE + 0.02, -HALF)
  return sh.getPoints(10).map((v) => p(v.x, v.y))
}

export function elasticRing(): DemoModel {
  const k = kit()
  const pu = k.track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb8420a,
      roughness: 0.36,
      clearcoat: 0.45,
      clearcoatRoughness: 0.35,
      side: THREE.DoubleSide,
    }),
  )
  const ring = new THREE.Group()
  k.group.add(ring)
  k.mesh(new THREE.LatheGeometry(section(), 128), pu, ring)

  return {
    ...k.finish(),
    distance: 8.2,
    action: { title: 'Elastic movement in the traction link', caption: 'The cast polyurethane ring squeezes under traction and braking loads, bulges at the sides and recovers when the load is released.' },
    setAction(p) {
      const squeeze = smooth(p, 0, 0.6)
      const sway = smooth(p, 0.6, 1)
      ring.scale.set(1 + 0.07 * squeeze, 1 - 0.16 * squeeze, 1 + 0.07 * squeeze)
      ring.position.y = -HALF * 0.16 * squeeze
      ring.rotation.z = 0.06 * sway
    },
  }
}
