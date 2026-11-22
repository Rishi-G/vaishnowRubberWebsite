import * as THREE from 'three'
import { Studio, type StudioOptions } from './studio'
import { buildRailwayModel, type DemoModel } from './railway'

/** One model on show. The hero uses several at once to blend between two parts. */
export interface DemoLayer {
  slug: string
  /** 0…1 — drives the model's action */
  action: number
  rotY: number
  /** sideways slide, world units */
  x: number
  scale: number
  opacity: number
}

export interface DemoState {
  rotY: number
  rotX: number
  /** camera distance multiplier (zoom) */
  zoom: number
  /** 0…1 — drives the model's action */
  action: number
  /** shifts the model sideways by this fraction of the canvas width (hero layout) */
  shift: number
  /** when non-empty, these replace the single model (used for the scroll transitions) */
  layers: DemoLayer[]
}

/** Presents railway components; swap the single model with `setModel`, or blend several with `state.layers`. */
export class DemoStage extends Studio {
  readonly state: DemoState = { rotY: -0.55, rotX: 0.32, zoom: 1, action: 0, shift: 0, layers: [] }
  model!: DemoModel
  private pool = new Map<string, DemoModel>()
  private faded = new WeakSet<DemoModel>()
  private wire = false
  /** hover-glow copies of materials, made on demand (a material can be shared between parts) */
  private glowOf = new Map<THREE.Material, THREE.Material>()
  private glowing: THREE.Mesh[] = []

  constructor(canvas: HTMLCanvasElement, slug: string, opts: StudioOptions = {}) {
    super(canvas, { ...opts, shadowY: -1.7, shadowSize: [12, 5] })
    this.setModel(slug)
  }

  setModel(slug: string) {
    if (this.model) {
      this.scene.remove(this.model.group)
      this.model.dispose()
    }
    this.glowing = []
    this.model = buildRailwayModel(slug)
    this.scene.add(this.model.group)
    this.state.action = 0
    if (this.wire) this.setWireframe(true)
    this.invalidate()
  }

  /** draws the single model as a wire mesh; flat blue lines that read on light and dark backdrops */
  setWireframe(on: boolean) {
    this.wire = on
    this.model.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const mm = mat as THREE.MeshStandardMaterial
        mm.wireframe = on
        if (!mm.emissive) continue
        // flat blue lines: base colour black so only the glow shows; the solid look is restored after
        if (on && !mm.userData.solid) {
          mm.userData.solid = [mm.color.getHex(), mm.emissive.getHex(), mm.emissiveIntensity]
          mm.color.setHex(0x000000)
          mm.emissive.setHex(0x1b7fd1)
          mm.emissiveIntensity = 1
        } else if (!on && mm.userData.solid) {
          const [color, glow, intensity] = mm.userData.solid as [number, number, number]
          mm.color.setHex(color)
          mm.emissive.setHex(glow)
          mm.emissiveIntensity = intensity
          mm.userData.solid = undefined
        }
      }
    })
    this.invalidate()
  }

  private meshesOf(objects: THREE.Object3D[]) {
    const out = new Set<THREE.Mesh>()
    for (const o of objects) o.traverse((c) => (c as THREE.Mesh).isMesh && out.add(c as THREE.Mesh))
    return out
  }

  /** tints one part of the model blue; null clears it */
  setHighlight(id: string | null) {
    for (const m of this.glowing) {
      const orig = m.userData.solidMat as THREE.Material | undefined
      if (orig) m.material = orig
      m.userData.solidMat = undefined
    }
    this.glowing = []
    const part = id ? this.model.parts?.find((q) => q.id === id) : undefined
    if (part) {
      for (const m of this.meshesOf(part.objects)) {
        if (Array.isArray(m.material)) continue
        let g = this.glowOf.get(m.material)
        if (!g) {
          g = m.material.clone()
          const gm = g as THREE.MeshStandardMaterial
          if (gm.emissive) {
            gm.emissive.setHex(0x1b7fd1)
            gm.emissiveIntensity = 0.45
          }
          this.glowOf.set(m.material, g)
        }
        m.userData.solidMat = m.material
        m.material = g
        this.glowing.push(m)
      }
    }
    this.invalidate()
  }

  /** shows one part on its own (everything else hidden); null shows the whole model */
  setIsolate(id: string | null) {
    const part = id ? this.model.parts?.find((q) => q.id === id) : undefined
    const keep = part ? this.meshesOf(part.objects) : null
    this.model.group.traverse((c) => {
      const m = c as THREE.Mesh
      if (m.isMesh) m.visible = !keep || keep.has(m)
    })
    this.invalidate()
  }

  /** a model currently in use by the layers, if it has been built yet */
  getModel(slug: string): DemoModel | undefined {
    return this.pool.get(slug)
  }

  /** builds what the layers need and drops what they no longer use */
  private syncPool() {
    const want = new Set(this.state.layers.map((l) => l.slug))
    for (const [slug, m] of this.pool) {
      if (want.has(slug)) continue
      this.scene.remove(m.group)
      m.dispose()
      this.pool.delete(slug)
    }
    for (const slug of want) {
      if (this.pool.has(slug)) continue
      const m = buildRailwayModel(slug)
      this.pool.set(slug, m)
      this.scene.add(m.group)
    }
  }

  /** blends a model in or out; materials are only made transparent while they are actually fading */
  private setOpacity(m: DemoModel, o: number) {
    const fading = o < 0.995
    if (!fading && !this.faded.has(m)) return
    m.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        const mm = mat as THREE.MeshStandardMaterial
        if (mm.transparent !== fading) {
          mm.transparent = fading
          mm.needsUpdate = true
        }
        mm.opacity = fading ? Math.max(0, o) : 1
      }
    })
    fading ? this.faded.add(m) : this.faded.delete(m)
  }

  protected apply() {
    const s = this.state
    let distance: number
    if (s.layers.length) {
      this.model.group.visible = false
      this.syncPool()
      let sum = 0, weighted = 0
      for (const l of s.layers) {
        const m = this.pool.get(l.slug)!
        m.group.visible = l.opacity > 0.01
        m.setAction(l.action)
        m.group.rotation.set(s.rotX, l.rotY, 0)
        m.group.position.x = l.x
        m.group.scale.setScalar(l.scale)
        this.setOpacity(m, l.opacity)
        sum += l.opacity
        weighted += l.opacity * m.distance
      }
      distance = sum > 0 ? weighted / sum : this.model.distance
    } else {
      this.model.setAction(s.action)
      this.model.group.rotation.set(s.rotX, s.rotY, 0)
      distance = this.model.distance
    }
    // narrow screens need more distance for the same framing
    const k = Math.max(1, 1.2 / this.camera.aspect)
    this.camera.position.set(0, 0, distance * s.zoom * k)
    this.camera.lookAt(0, 0, 0)
    if (s.shift) this.camera.setViewOffset(this.size.w, this.size.h, -s.shift * this.size.w, 0, this.size.w, this.size.h)
    else this.camera.clearViewOffset()
  }

  protected disposeContent() {
    this.glowOf.forEach((m) => m.dispose())
    this.glowOf.clear()
    this.model?.dispose()
    this.pool.forEach((m) => m.dispose())
    this.pool.clear()
  }
}
