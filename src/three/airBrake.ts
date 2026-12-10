import * as THREE from 'three'
import { kit, smooth, type DemoModel } from './kit'
import { makeRubberNormal } from './textures'

/* 2 ─ Air brake end hose assembly (AAR M-601): one coupled pair, modelled on the client's reference photos
   (the bare castings, the green-painted hose assemblies and the CAD view of the hoses between two coaches):
   · each half is a long black wrapped rubber hose with a cast coupling head (gladhand) at one end and a
     steel end fitting at the other, held by plated ferrules and band clamps;
   · the head is a plain casting (no lettering): a smooth rounded body running into a ribbed nipple, and a
     flat face with a thick rubber gasket in its bore; a curved guide lug stands on the rim opposite the
     nipple and reaches past the face, a ledge crosses the face on the nipple side, with a pin eye beside it;
   · in service the two heads meet face to face, turned half a turn to each other, so their nipples point
     in opposite directions: hose, coupling, coupling and hose run in one row, and each lug hooks over the
     other head's rim. From the joint each hose sweeps up to its own coach;
   · castings painted in the brand blue (the reference photographs show green).
   Each half is built in its own frame (face along +Z, nipple along -Y, the hose rising towards +X), then
   placed so the row runs along the world X axis, the faces meet in the plane z = 0 and the hoses rise
   (+Y). The action brings the heads together and twists one about the face axis to lock. */

const FACE = 0.34 // z of the flat face
const NZ = -0.1 // nipple axis sits a little behind the middle of the head
const NECK_END = 1.3 // distance from the head centre (along the nipple) where the hose starts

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

  const hoseMat = std(0x26292c, 0.86, 0, { normalMap: grain, normalScale: new THREE.Vector2(0.35, 0.35), bumpMap: wraps, bumpScale: 0.7 })
  const rubber = std(0x0c0d0e, 0.7, 0, { normalMap: grain, normalScale: new THREE.Vector2(0.3, 0.3) })
  // painted casting: satin brand blue (the site's Theme colour, so it follows the admin setting) over a cast surface
  const css = getComputedStyle(document.documentElement).getPropertyValue('--color-brand-blue').trim()
  const brand = new THREE.Color(/^#[0-9a-f]{6}$/i.test(css) ? css : '#0c6db4')
  const paint = std(brand.getHex(), 0.45, 0.12, { normalMap: castGrain, normalScale: new THREE.Vector2(0.18, 0.18), side: THREE.DoubleSide })
  const steel = std(0xc4c9ce, 0.3, 1)
  const zinc = std(0x9da3a9, 0.38, 1, { normalMap: castGrain, normalScale: new THREE.Vector2(0.08, 0.08) })
  const dark = std(0x050506, 0.9)

  const alongX = (geo: THREE.BufferGeometry) => geo.rotateZ(Math.PI / 2)
  const X = new THREE.Vector3(1, 0, 0)

  /** the casting body in section: rounded back, flat face in front, stepped bore with a seat */
  const headProfile = () => {
    const p: THREE.Vector2[] = []
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * (Math.PI / 2)
      p.push(new THREE.Vector2(0.62 * Math.sin(a), -0.42 * Math.cos(a)))
    }
    p.push(new THREE.Vector2(0.62, FACE), new THREE.Vector2(0.48, FACE), new THREE.Vector2(0.48, 0.24), new THREE.Vector2(0.42, 0.24), new THREE.Vector2(0.42, -0.02), new THREE.Vector2(0, -0.02))
    return p
  }

  /** curved plate: an annular sector in the plane of the face, from z0 forward by depth */
  const sector = (a0: number, a1: number, r0: number, r1: number, z0: number, depth: number) => {
    const sh = new THREE.Shape()
    sh.absarc(0, 0, r1, a0, a1, false)
    sh.absarc(0, 0, r0, a1, a0, true)
    sh.closePath()
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, z0)
  }

  /** flat pin eye: a rounded tab with a hole, in the plane of the face */
  const eye = () => {
    const sh = new THREE.Shape()
    sh.moveTo(-0.16, 0.18)
    sh.lineTo(-0.16, 0)
    sh.absarc(0, 0, 0.16, Math.PI, 0, false)
    sh.lineTo(0.16, 0.18)
    sh.closePath()
    const hole = new THREE.Path()
    hole.absarc(0, 0, 0.075, 0, Math.PI * 2, true)
    sh.holes.push(hole)
    return new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 20 })
  }

  /** ferrule with crimp ridges, plus a band clamp with its screw block, on an axis along +X from x0 to x1 */
  const ferrule = (parent: THREE.Object3D, x0: number, x1: number, clampX: number, list: THREE.Object3D[]) => {
    const body = k.mesh(alongX(new THREE.CylinderGeometry(0.365, 0.365, x1 - x0, 40)), steel, parent)
    body.position.x = (x0 + x1) / 2
    list.push(body)
    for (const x of [x0 + 0.05, x1 - 0.05]) {
      const ridge = k.mesh(alongX(new THREE.CylinderGeometry(0.385, 0.385, 0.05, 40)), steel, parent)
      ridge.position.x = x
      list.push(ridge)
    }
    const b = k.mesh(alongX(new THREE.CylinderGeometry(0.335, 0.335, 0.12, 40)), steel, parent)
    b.position.x = clampX
    const block = k.mesh(k.box(0.14, 0.09, 0.11, 0.02), steel, parent)
    block.position.set(clampX, 0.34, 0)
    list.push(b, block)
  }

  /** one half: coupling head, hose leaving along the nipple and rising (towards +X) to the steel end fitting */
  const half = () => {
    const g = new THREE.Group()
    const hose: THREE.Object3D[] = [], coupling: THREE.Object3D[] = [], seal: THREE.Object3D[] = [], ferr: THREE.Object3D[] = [], fitting: THREE.Object3D[] = []

    // body
    coupling.push(k.mesh(new THREE.LatheGeometry(headProfile(), 80).rotateX(Math.PI / 2), paint, g))
    // thick gasket filling the bore, standing a little proud of the face, with its own bore
    const gp = [[0.24, 0.0], [0.41, 0.0], [0.41, 0.22], [0.47, 0.24], [0.47, FACE + 0.02], [0.4, FACE + 0.05], [0.24, FACE + 0.05], [0.24, 0.0]]
    seal.push(k.mesh(new THREE.LatheGeometry(gp.map(([r, z]) => new THREE.Vector2(r, z)), 56).rotateX(Math.PI / 2), rubber, g))
    const hole = k.mesh(new THREE.CircleGeometry(0.24, 32), dark, g)
    hole.position.z = 0.01
    seal.push(hole)
    // guide lug: on the rim opposite the nipple, off to one side, reaching past the face to hook over the mate's rim
    coupling.push(k.mesh(sector(Math.PI * 0.5, Math.PI * 0.98, 0.6, 0.82, FACE - 0.3, 0.62), paint, g))
    // a short web joining the lug to the body
    coupling.push(k.mesh(sector(Math.PI * 0.5, Math.PI * 0.98, 0.5, 0.64, -0.05, 0.3), paint, g))
    // ledge across the face on the nipple side, and the pin eye beside it
    const ledge = k.mesh(k.box(1.05, 0.26, 0.34, 0.06), paint, g)
    ledge.position.set(0.05, -0.62, FACE - 0.2)
    coupling.push(ledge)
    const e = k.mesh(eye(), paint, g)
    e.position.set(-0.72, -0.62, FACE - 0.26)
    coupling.push(e)

    // neck: the body runs down and tapers into a step, then the ribbed nipple
    const neck = [[0, -0.3], [0.5, -0.3], [0.44, -0.65], [0.33, -0.92], [0.44, -0.94], [0.44, -1.0], [0.27, -1.0], [0.27, -1.55]]
    const nm = k.mesh(new THREE.LatheGeometry(neck.map(([r, y]) => new THREE.Vector2(r, y)), 48), paint, g)
    nm.position.z = NZ
    coupling.push(nm)
    for (const y of [-1.06, -1.17, -1.28]) {
      const rib = k.mesh(new THREE.TorusGeometry(0.3, 0.03, 10, 36).rotateX(Math.PI / 2), paint, g)
      rib.position.set(0, y, NZ)
      coupling.push(rib)
    }
    // ferrule and clamp where the hose goes onto the nipple (axis along -Y)
    const top = new THREE.Group()
    top.position.set(0, -NECK_END + 0.02, NZ)
    top.quaternion.setFromUnitVectors(X, new THREE.Vector3(0, -1, 0))
    g.add(top)
    ferrule(top, 0, 0.5, 0.66, ferr)

    // the hose: straight on along the nipple (the row), then sweeping up to the coach
    const pts = [[0, -1.3, NZ], [0, -2.5, NZ], [0.2, -3.6, NZ], [0.8, -4.6, NZ], [1.7, -5.4, NZ], [2.6, -5.9, NZ]].map(([x, y, z]) => new THREE.Vector3(x, y, z))
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
    hose.push(k.mesh(new THREE.TubeGeometry(curve, 120, 0.3, 28, false), hoseMat, g))

    // steel end fitting at the far end: ferrule, collar, small hex and threaded spigot
    const end = curve.getPointAt(1)
    const fit = new THREE.Group()
    fit.position.copy(end)
    fit.quaternion.setFromUnitVectors(X, curve.getTangentAt(1))
    g.add(fit)
    ferrule(fit, -0.5, 0, -0.66, ferr)
    const collar = k.mesh(alongX(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 36)), zinc, fit)
    collar.position.x = 0.07
    const hex = k.mesh(alongX(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 6)), zinc, fit)
    hex.position.x = 0.27
    const spigot = k.mesh(alongX(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 32)), zinc, fit)
    spigot.position.x = 0.55
    for (const x of [0.46, 0.53, 0.6, 0.67]) {
      const thread = k.mesh(alongX(new THREE.CylinderGeometry(0.235, 0.235, 0.025, 32)), zinc, fit)
      thread.position.x = x
      fitting.push(thread)
    }
    const bore = k.mesh(new THREE.CircleGeometry(0.15, 28).rotateY(Math.PI / 2), dark, fit)
    bore.position.x = 0.705
    fitting.push(collar, hex, spigot, bore)
    return { g, hose, coupling, seal, ferr, fitting }
  }

  // half-frame → world: local X (hose rise) → up, local -Y (nipple) → -X (along the row), face (+Z) → -Z
  const placeHalf = (h: ReturnType<typeof half>) => {
    h.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)))
    return h
  }

  const root = new THREE.Group()
  k.group.add(root)

  // this vehicle's half: nipple and hose to the left (-X), face towards -Z
  const near = new THREE.Group()
  root.add(near)
  const a = placeHalf(half())
  near.add(a.g)
  // the neighbouring vehicle's half: the same part turned half a turn about the vertical, so its nipple
  // points the other way along the row and its face looks back at this one (towards +Z)
  const mate = new THREE.Group()
  root.add(mate)
  const turned = new THREE.Group()
  turned.rotation.y = Math.PI
  mate.add(turned)
  const b = placeHalf(half())
  turned.add(b.g)

  // the stage's floor shadow lies at y = -2.35: the lowest point of the heads (lug and pin eye, about 0.85 below
  // the coupling axis) must stay just above it, or the shadow plane cuts through the joint
  k.group.position.y = -1.1

  return {
    ...k.finish(),
    partsHeading: 'Assembly',
    parts: [
      {
        id: 'hose',
        label: 'Wrapped rubber hose',
        detail: 'Oil-resistant chloroprene (CR) inner tube, minimum 3 plies of polyester fabric, weather- and oil-resistant CR cover (AAR M-601).',
        objects: a.hose,
      },
      { id: 'coupling', label: 'Coupling head', detail: 'Cast head with a flat face, curved guide lug, ledge and pin eye; painted.', objects: a.coupling },
      { id: 'gasket', label: 'Rubber gasket', detail: 'Sits in the bore of the face and seals the joint against the gasket of the mating head.', objects: a.seal },
      { id: 'ferrule', label: 'Ferrules and band clamps', detail: 'Plated sleeves and clamps that hold the hose on the nipple and on the end fitting.', objects: a.ferr },
      { id: 'nut', label: 'End fitting', detail: 'Railway-grade threaded steel fitting to the pipe on the coach.', objects: a.fitting },
      { id: 'mate', label: 'Mating hose (next vehicle)', detail: 'The same assembly turned half a turn: the heads meet face to face and the hoses run on in a row.', objects: [mate] },
    ],
    distance: 24,
    action: {
      title: 'The two heads couple in line',
      caption: 'The heads meet face to face with their hoses in a row, the gaskets press together, and a twist hooks each guide lug over the other head’s rim to lock the joint.',
    },
    setAction(p) {
      const s = smooth(p, 0, 0.6), t = smooth(p, 0.6, 1)
      const gap = 0.02 + 1.2 * (1 - s)
      // faces at z = ∓FACE in their halves: move each so the faces meet in the plane z = 0
      near.position.z = FACE + 0.05 + gap
      mate.position.z = -(FACE + 0.05 + gap)
      mate.rotation.z = -0.6 * (1 - t)
    },
  }
}
