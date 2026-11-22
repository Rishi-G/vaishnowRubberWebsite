import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { makeRubberNormal } from './textures'

/**
 * Illustrative models of VEXTRA railway components, each with an "action" that
 * shows what the part does (a pad compressing, a coupling connecting…).
 *
 * IMPORTANT: no drawings were supplied. Proportions are indicative only — the UI
 * labels every model "illustrative, not to scale; drawings on request".
 * `setAction(p)` takes p in [0, 1]: 0 = at rest, 1 = fully actuated.
 */
/** One component of a model, listed in the viewer's side panel; hover lights it, click shows it alone */
export interface DemoPart {
  id: string
  label: string
  detail?: string
  /** everything (meshes or groups) that belongs to it */
  objects: THREE.Object3D[]
}

export interface DemoModel {
  group: THREE.Group
  /** optional: the components, in reading order; the side panel only appears when there are two or more */
  parts?: DemoPart[]
  /** heading of the parts list, e.g. "Construction, top → bottom" */
  partsHeading?: string
  setAction(p: number): void
  action: { title: string; caption: string }
  /** camera distance for a comfortable framing */
  distance: number
  dispose(): void
}

export const smooth = (p: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function kit() {
  const disposables: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(o: T) => (disposables.push(o), o)
  const group = new THREE.Group()
  const mat = (color: number, rough: number, metal = 0) => track(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }))
  // moulded rubber is never flat: a fine surface grain catches the light
  const grain = track(makeRubberNormal(256))
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(3, 3)
  const M = {
    rubber: track(new THREE.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.88, normalMap: grain, normalScale: new THREE.Vector2(0.65, 0.65) })),
    steel: mat(0x8c939c, 0.36, 1),
    plated: mat(0xd2d7dc, 0.26, 1),
    dark: mat(0x3f444b, 0.45, 0.9),
    pu: mat(0xdc7a1f, 0.5),
    cut: mat(0x2e3138, 0.9),
    green: mat(0x276b34, 0.55, 0.2), // painted steel plates, as on the pads in the photos
    white: mat(0xeceef0, 0.5),
  }
  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(track(geo), material)
    parent.add(m)
    return m
  }
  const box = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r)
  const finish = (): Pick<DemoModel, 'group' | 'dispose'> => ({ group, dispose: () => disposables.forEach((d) => d.dispose()) })
  return { group, M, mesh, box, track, finish }
}

/** translate + scale + x-shear (skews a rubber layer as it shears) */
export function setM(m: THREE.Mesh, o: { tx?: number; ty?: number; tz?: number; sx?: number; sy?: number; sz?: number; shear?: number }) {
  m.matrixAutoUpdate = false
  m.matrix.set(o.sx ?? 1, o.shear ?? 0, 0, o.tx ?? 0, 0, o.sy ?? 1, 0, o.ty ?? 0, 0, 0, o.sz ?? 1, o.tz ?? 0, 0, 0, 0, 1)
}
