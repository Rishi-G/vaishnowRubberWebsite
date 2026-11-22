import * as THREE from 'three'
import { kit, smooth, type DemoModel } from './kit'
import { makeRubberNormal } from './textures'

/* 2 ─ Air brake hose assembly (brake pipe / feed pipe, AAR M-601), modelled on the client's photographs
   and the CAD view of the hoses under a coach:
   · each half is a long black reinforced rubber hose with a cast gladhand coupling at one end and a
     threaded hex nut fitting at the other;
   · the gladhand is a solid casting shaped like a half-cut ball: the outside is a smooth dome that
     runs down into the ribbed nipple (no hole on that side), and the cut face is flat, with a bore
     that holds a rubber gasket, a curved guide lug round the top rim, and a broad claw below it;
   · crimped, banded ferrules hold the hose on the nipple and on the nut fitting;
   · the parts are polished cast metal (silver and brass, as in the photographs).
   In service two halves meet face to face with their hoses hanging down in a U; the action brings
   them together and twists to lock.
   Built per half in its own frame: the face looks along +Z, the nipple points down, the hose leaves
   behind the head (towards -Z). */

const FACE = 0.34 // z of the flat face
const NZ = -0.1 // nipple axis sits a little behind the middle of the head
const NECK_END = 1.3 // distance below the head centre where the hose starts

export function airBrakeCoupling(): DemoModel {
  const k = kit()
  const std = (color: number, rough: number, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    k.track(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }))
  const grain = k.track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(4, 4)
  const castGrain = k.track(makeRubberNormal(256))
  castGrain.wrapS = castGrain.wrapT = THREE.RepeatWrapping
  castGrain.repeat.set(2, 2)

  // overlapping cloth wraps: a saw-tooth bump repeated along the hose
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 4
  const g2 = c.getContext('2d')!
  const grad = g2.createLinearGradient(0, 0, 128, 0)
  grad.addColorStop(0, '#6a6a6a')
  grad.addColorStop(0.9, '#e0e0e0')
  grad.addColorStop(1, '#1a1a1a')
  g2.fillStyle = grad
  g2.fillRect(0, 0, 128, 4)
  const wraps = k.track(new THREE.CanvasTexture(c))
  wraps.wrapS = THREE.RepeatWrapping
  wraps.repeat.set(16, 1)

  const hoseMat = std(0x141618, 0.84, 0, { normalMap: grain, normalScale: new THREE.Vector2(0.35, 0.35), bumpMap: wraps, bumpScale: 0.7 })
  const rubber = std(0x101113, 0.7, 0, { normalMap: grain, normalScale: new THREE.Vector2(0.3, 0.3) })
  // polished cast metal: fully metallic and fairly smooth, so it picks up the studio reflections
  const silver = std(0xc9ced4, 0.26, 1, { normalMap: castGrain, normalScale: new THREE.Vector2(0.1, 0.1), side: THREE.DoubleSide })
  const brass = std(0xcaa24a, 0.3, 1, { normalMap: castGrain, normalScale: new THREE.Vector2(0.1, 0.1), side: THREE.DoubleSide })
  const crimp = std(0xd9c27a, 0.28, 1)
  const band = std(0xb9bec4, 0.3, 1)
  const dark = std(0x050506, 0.9)

  const alongX = (geo: THREE.BufferGeometry) => geo.rotateZ(Math.PI / 2)
  const X = new THREE.Vector3(1, 0, 0)

  /** a half-cut ball in section: dome behind, flat face in front, stepped bore with a seat */
  const headProfile = () => {
    const p: THREE.Vector2[] = []
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * (Math.PI / 2)
      p.push(new THREE.Vector2(0.62 * Math.sin(a), -0.42 * Math.cos(a)))
    }
    p.push(new THREE.Vector2(0.62, FACE), new THREE.Vector2(0.46, FACE), new THREE.Vector2(0.46, 0.28), new THREE.Vector2(0.4, 0.28), new THREE.Vector2(0.4, -0.02), new THREE.Vector2(0, -0.02))
    return p
  }

  /** flat curved lug: an annular sector in the plane of the face, set a little behind it */
  const sector = (a0: number, a1: number, r0: number, r1: number, z0: number, depth: number) => {
    const sh = new THREE.Shape()
    sh.absarc(0, 0, r1, a0, a1, false)
    sh.absarc(0, 0, r0, a1, a0, true)
    sh.closePath()
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 28 }).translate(0, 0, z0)
  }

  /** broad claw under the head: a spade-shaped plate that sweeps out either side and tips up at one end */
  const clawShape = () => {
    const sh = new THREE.Shape()
    sh.moveTo(-0.95, -0.35)
    sh.lineTo(-0.8, -0.13)
    sh.lineTo(0, -0.3)
    sh.lineTo(0.98, -0.2)
    sh.lineTo(1.02, -0.44)
    sh.lineTo(0.55, -0.9)
    sh.lineTo(-0.3, -1.0)
    sh.lineTo(-0.8, -0.72)
    sh.closePath()
    return sh
  }

  /** crimped ferrule with ridges, plus a band clamp with its screw block, on an axis along +X from x0 to x1 */
  const ferrule = (parent: THREE.Object3D, x0: number, x1: number, clampX: number, list: THREE.Object3D[]) => {
    const body = k.mesh(alongX(new THREE.CylinderGeometry(0.375, 0.375, x1 - x0, 40)), crimp, parent)
    body.position.x = (x0 + x1) / 2
    list.push(body)
    for (const x of [x0 + 0.05, (x0 + x1) / 2, x1 - 0.05]) {
      const ridge = k.mesh(alongX(new THREE.CylinderGeometry(0.395, 0.395, 0.05, 40)), crimp, parent)
      ridge.position.x = x
      list.push(ridge)
    }
    const b = k.mesh(alongX(new THREE.CylinderGeometry(0.335, 0.335, 0.14, 40)), band, parent)
    b.position.x = clampX
    const block = k.mesh(k.box(0.16, 0.1, 0.12, 0.02), band, parent)
    block.position.set(clampX, 0.34, 0)
    list.push(b, block)
  }

  /** one hose with a coupling at the top and a nut fitting at the far end */
  const half = (cast: THREE.Material) => {
    const g = new THREE.Group()
    const hose: THREE.Object3D[] = [], coupling: THREE.Object3D[] = [], seal: THREE.Object3D[] = [], ferr: THREE.Object3D[] = [], fitting: THREE.Object3D[] = []

    // head: the half-cut ball
    coupling.push(k.mesh(new THREE.LatheGeometry(headProfile(), 80).rotateX(Math.PI / 2), cast, g))
    // gasket seated in the bore, with its own bore through the middle
    const gp = [[0.22, 0.0], [0.39, 0.0], [0.39, 0.26], [0.45, 0.28], [0.45, 0.33], [0.36, 0.37], [0.22, 0.37], [0.22, 0.0]]
    seal.push(k.mesh(new THREE.LatheGeometry(gp.map(([r, z]) => new THREE.Vector2(r, z)), 56).rotateX(Math.PI / 2), rubber, g))
    const hole = k.mesh(new THREE.CircleGeometry(0.22, 32), dark, g)
    hole.position.z = 0.002
    seal.push(hole)
    // guide lug round the top of the rim, and the broad claw below
    coupling.push(k.mesh(sector(0.45, 2.35, 0.52, 1.0, 0.16, 0.15), cast, g))
    coupling.push(
      k.mesh(new THREE.ExtrudeGeometry(clawShape(), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, 0.1), cast, g),
    )
    // neck: the dome runs down and tapers into a step, then the ribbed nipple
    const neck = [[0, -0.3], [0.47, -0.3], [0.42, -0.65], [0.33, -0.92], [0.44, -0.94], [0.44, -1.0], [0.27, -1.0], [0.27, -1.55]]
    const nm = k.mesh(new THREE.LatheGeometry(neck.map(([r, y]) => new THREE.Vector2(r, y)), 48), cast, g)
    nm.position.z = NZ
    coupling.push(nm)
    for (const y of [-1.06, -1.17, -1.28]) {
      const rib = k.mesh(new THREE.TorusGeometry(0.3, 0.03, 10, 36).rotateX(Math.PI / 2), cast, g)
      rib.position.set(0, y, NZ)
      coupling.push(rib)
    }
    // ferrule and clamp where the hose goes onto the nipple (axis points down)
    const top = new THREE.Group()
    top.position.set(0, -NECK_END + 0.02, NZ)
    top.quaternion.setFromUnitVectors(X, new THREE.Vector3(0, -1, 0))
    g.add(top)
    ferrule(top, 0, 0.55, 0.72, ferr)

    // the hose: down from the nipple, then out and up in a U
    const pts = [[0, -1.3, NZ], [0, -2.2, -0.15], [0, -2.9, -0.7], [0, -3.1, -1.7], [0, -2.8, -2.9], [0, -2.1, -3.9], [0, -1.3, -4.6]].map(([x, y, z]) => new THREE.Vector3(x, y, z))
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
    hose.push(k.mesh(new THREE.TubeGeometry(curve, 120, 0.3, 28, false), hoseMat, g))

    // nut fitting at the far end
    const end = curve.getPointAt(1)
    const fit = new THREE.Group()
    fit.position.copy(end)
    fit.quaternion.setFromUnitVectors(X, curve.getTangentAt(1))
    g.add(fit)
    ferrule(fit, -0.55, 0, -0.78, ferr)
    const nut = k.mesh(alongX(new THREE.CylinderGeometry(0.47, 0.47, 0.52, 6)), brass, fit)
    nut.position.x = 0.28
    const collar = k.mesh(alongX(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 36)), brass, fit)
    collar.position.x = 0.03
    const nutBore = k.mesh(new THREE.CircleGeometry(0.26, 32).rotateY(Math.PI / 2), dark, fit)
    nutBore.position.x = 0.545
    fitting.push(nut, collar, nutBore)
    return { g, hose, coupling, seal, ferr, fitting }
  }

  const root = new THREE.Group()
  k.group.add(root)

  // left half: face turned towards +X
  const a = half(silver)
  a.g.rotation.y = Math.PI / 2
  root.add(a.g)
  // right half (the neighbouring vehicle's, shown to explain the action): face turned towards -X
  const mate = new THREE.Group()
  root.add(mate)
  const b = half(brass)
  b.g.rotation.y = -Math.PI / 2
  mate.add(b.g)

  k.group.position.y = 1.0

  return {
    ...k.finish(),
    partsHeading: 'Assembly',
    parts: [
      { id: 'hose', label: 'Reinforced rubber hose', detail: 'Withstands pressure, vibration, weather and mechanical stress.', objects: a.hose },
      { id: 'coupling', label: 'Cast coupling head', detail: 'Solid casting: dome behind, flat locking face in front, with guide lug and claw.', objects: a.coupling },
      { id: 'gasket', label: 'Rubber gasket', detail: 'Seats in the bore of the face and seals the joint between the two couplings.', objects: a.seal },
      { id: 'ferrule', label: 'Ferrules and band clamps', detail: 'Crimped metal sleeves that hold the hose on each fitting.', objects: a.ferr },
      { id: 'nut', label: 'End fitting', detail: 'Threaded hex nut for the pipe connection.', objects: a.fitting },
      { id: 'mate', label: 'Mating hose (illustrative)', detail: 'The hose on the neighbouring vehicle; the two couple face to face.', objects: [mate] },
    ],
    distance: 15.5,
    action: { title: 'Two hoses couple face to face', caption: 'The couplings meet at their flat faces, the gaskets seal, and a twist locks the lugs; the two hoses then hang in a U between the vehicles.' },
    setAction(p) {
      const s = smooth(p, 0, 0.6), t = smooth(p, 0.6, 1)
      const gap = FACE - 0.03 + 1.4 * (1 - s)
      a.g.position.x = -gap
      mate.position.x = gap
      mate.rotation.x = 0.7 * (1 - t)
    },
  }
}
