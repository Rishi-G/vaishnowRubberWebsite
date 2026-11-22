import * as THREE from 'three'
import { kit, type DemoModel } from './kit'
import { makeRubberNormal } from './textures'

/* 8 ─ Spheribloc (spherical elastomer bearing), modelled on the client's photographs:
   · a short, thick-walled polished steel housing sleeve with a bright chamfered rim;
   · a dark grey rubber ring bonded in the housing, its end faces dished and sitting a little
     inside the rim;
   · a polished inner pin that runs through the rubber and stands proud at both ends, finishing in a
     flat rectangular tab with a cross hole (both tabs in the same plane).
   The pin tilts in the rubber without sliding, as the housing stays put.
   Built along local Z (housing axis), then turned so the axis reads left-right.
   Dimensions are in model units; the housing is 2 units across. */

const H = { ro: 1.0, ri: 0.72, half: 0.9, chamfer: 0.06 } // housing: outer / bore radius, half length
const PIN = { r: 0.3, out: 1.0 } // pin radius and how far it reaches from the middle
const TAB = { w: 0.62, t: 0.25, from: 0.96, to: 1.85, hole: 0.12 }

export function spheribloc(): DemoModel {
  const k = kit()
  const root = new THREE.Group()
  root.rotation.y = Math.PI / 2
  k.group.add(root)

  const chrome = k.track(new THREE.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.2, metalness: 1, side: THREE.DoubleSide }))
  const grain = k.track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(3, 3)
  const rubber = k.track(new THREE.MeshStandardMaterial({ color: 0x3b3c40, roughness: 0.78, normalMap: grain, normalScale: new THREE.Vector2(0.3, 0.3), side: THREE.DoubleSide }))

  // lathe profiles are (radius, z); LatheGeometry spins about Y, so turn the result onto Z
  const lathe = (pts: [number, number][], material: THREE.Material, parent: THREE.Object3D) =>
    k.mesh(new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 96).rotateX(Math.PI / 2), material, parent)

  // housing: thick sleeve, chamfered outside rim
  const { ro, ri, half: hh, chamfer: c } = H
  const housing = lathe([[ri, -hh], [ro - c, -hh], [ro, -hh + c], [ro, hh - c], [ro - c, hh], [ri, hh], [ri, -hh]], chrome, root)

  // rubber ring: straight against the bore, end faces dished toward the pin and set back from the rim
  const e = hh - 0.05
  const rubberRing = lathe(
    [[PIN.r - 0.02, -e - 0.1], [PIN.r + 0.1, -e - 0.04], [(PIN.r + ri) / 2, -e + 0.04], [ri - 0.02, -e], [ri - 0.02, e], [(PIN.r + ri) / 2, e - 0.04], [PIN.r + 0.1, e + 0.04], [PIN.r - 0.02, e + 0.1], [PIN.r - 0.02, -e - 0.1]],
    rubber,
    root,
  )

  // inner pin: round shaft with a flat tab at each end
  const core = new THREE.Group()
  root.add(core)
  k.mesh(new THREE.CylinderGeometry(PIN.r, PIN.r, PIN.out * 2, 64, 1, false).rotateX(Math.PI / 2), chrome, core)
  // chrome shoulder where the pin comes out of the rubber (the rounded inner member of the bearing)
  const shoulder: [number, number][] = [[0.28, 0.8], [0.5, 0.8], [0.5, 0.87], [0.43, 0.92], [0.34, 0.97], [PIN.r, 1.0], [0.28, 1.0], [0.28, 0.8]]
  for (const sgn of [-1, 1]) lathe(shoulder.map(([r, z]) => [r, sgn * z] as [number, number]), chrome, core)

  // tab outline (u along the pin, v across it) with the cross hole, extruded through its thickness
  const sh = new THREE.Shape()
  const r = 0.07 // corner radius
  const u0 = TAB.from, u1 = TAB.to, hw = TAB.w / 2
  sh.moveTo(u0, -hw)
  sh.lineTo(u1 - r, -hw)
  sh.quadraticCurveTo(u1, -hw, u1, -hw + r)
  sh.lineTo(u1, hw - r)
  sh.quadraticCurveTo(u1, hw, u1 - r, hw)
  sh.lineTo(u0, hw)
  sh.closePath()
  const hole = new THREE.Path()
  hole.absarc((u0 + u1) / 2 + 0.05, 0, TAB.hole, 0, Math.PI * 2, true)
  sh.holes.push(hole)
  const tabGeo = new THREE.ExtrudeGeometry(sh, { depth: TAB.t - 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 32 })
  // shape x → pin axis (z), shape y → y, extrusion → x (turned so the hole faces the camera)
  tabGeo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)))
  tabGeo.translate((TAB.t - 0.04) / 2, 0, 0)
  const tab = k.mesh(tabGeo, chrome, core)
  const tab2 = k.mesh(tabGeo.clone(), chrome, core)
  tab2.rotation.y = Math.PI
  void tab

  return {
    ...k.finish(),
    partsHeading: 'Construction, outside → in',
    parts: [
      { id: 'housing', label: 'Steel housing', detail: 'Thick polished sleeve with a chamfered rim.', objects: [housing] },
      { id: 'rubber', label: 'Rubber ring', detail: 'Bonded in the housing; the spherical elastomer layer that lets the pin tilt.', objects: [rubberRing] },
      { id: 'pin', label: 'Inner pin and tabs', detail: 'Polished pin with a flat, cross-drilled tab at each end.', objects: [core] },
    ],
    distance: 8.5,
    action: { title: 'Tilts without sliding', caption: 'The spherical elastomer layer lets the inner pin rotate in any direction while it stays bonded to the housing.' },
    setAction(p) {
      const t = Math.sin(p * Math.PI * 0.5)
      core.rotation.x = 0.2 * t
      core.rotation.y = 0.16 * t
    },
  }
}
