import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  MirroredRepeatWrapping, PointLight, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Texture, type Material, type Object3D,
} from 'three'
import { clamp } from '../shared'

// Everything is in metres.

/** What the camera should see at one moment. */
export type Shot = { angle: number; distance: number; x: number; y: number; z: number }
export type Film = { group: Group; pose: (seconds: number) => Shot }

const ease = (value: number) => {
  const x = clamp(value)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
/** Eased part, 0 to 1, of a movement that happens between two moments. */
export const part = (time: number, from: number, to: number) => ease((time - from) / (to - from))
export const mix = (a: number, b: number, amount: number) => a + (b - a) * amount

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })

/** Rectangle with the logo's rounded top-right corner. */
export function archShape(left: number, bottom: number, right: number, top: number, radius: number) {
  const shape = new Shape()
  shape.moveTo(left, bottom)
  shape.lineTo(left, top)
  shape.lineTo(right - radius, top)
  shape.absarc(right - radius, top - radius, radius, Math.PI / 2, 0, true)
  shape.lineTo(right, bottom)
  shape.closePath()
  return shape
}

/** The same outline as an open frame that stands on the floor: a left leg, a top and a right leg in one curve. */
export function archFrame(width: number, height: number, thick: number, radius: number) {
  const x = width / 2
  const shape = new Shape()
  // Around the outside, then back along the inner edge.
  shape.moveTo(-x, 0)
  shape.lineTo(-x, height)
  shape.lineTo(x - radius, height)
  shape.absarc(x - radius, height - radius, radius, Math.PI / 2, 0, true)
  shape.lineTo(x, 0)
  shape.lineTo(x - thick, 0)
  shape.lineTo(x - thick, height - radius)
  shape.absarc(x - radius, height - radius, radius - thick, 0, Math.PI / 2, false)
  shape.lineTo(-x + thick, height - thick)
  shape.lineTo(-x + thick, 0)
  shape.closePath()
  return shape
}

export const board = (shape: Shape, depth: number) =>
  new ExtrudeGeometry(shape, { depth, curveSegments: 32, bevelEnabled: true, bevelSize: 0.0025, bevelThickness: 0.0025, bevelOffset: -0.0025, bevelSegments: 2 })

export const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z)

/** Soft padded block; `depth` must be more than twice `soft`. */
export function cushion(width: number, height: number, depth: number, soft = 0.02) {
  const r = Math.min(0.05, width / 2.5, height / 2.5)
  const x = width / 2 - r
  const y = height / 2 - r
  const shape = new Shape()
  shape.absarc(x, y, r, 0, Math.PI / 2, false)
  shape.absarc(-x, y, r, Math.PI / 2, Math.PI, false)
  shape.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false)
  shape.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2, false)
  const geometry = new ExtrudeGeometry(shape, { depth: depth - soft * 2, bevelSize: soft, bevelThickness: soft, bevelOffset: -soft, bevelSegments: 5, curveSegments: 8 })
  geometry.translate(0, 0, soft - depth / 2)
  return geometry
}

export function add(parent: Object3D, geometry: BufferGeometry, material: Material | Material[], x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

/** A cushion lying flat. */
export function addFlat(parent: Object3D, material: Material, width: number, length: number, thick: number, x: number, y: number, z: number) {
  const mesh = add(parent, cushion(width, length, thick, Math.min(0.03, thick * 0.4)), material, x, y, z)
  mesh.rotation.x = Math.PI / 2
  return mesh
}

const BOOK_COLORS = ['#a92b2c', '#e9dcc3', '#2f4a46', '#c98b3c', '#3b3f55', '#d9c7a3', '#7d3b2a', '#8a9a7b']

export type Kit = Awaited<ReturnType<typeof createKit>>

/** Materials and small objects shared by the films. */
export async function createKit() {
  const [grainImage, logoImage, markImage] = await Promise.all(['/media/wood/grain.webp', '/media/wood/logo.webp', '/media/logo-mark.webp'].map(loadImage))

  const grain = (repeat: number, turned = false) => {
    const texture = new Texture(grainImage)
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = texture.wrapT = MirroredRepeatWrapping
    texture.repeat.set(repeat, repeat * 1.6)
    if (turned) texture.rotation = Math.PI / 2
    texture.anisotropy = 8
    texture.needsUpdate = true
    return texture
  }
  const canvasTexture = (width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    paint(canvas.getContext('2d')!)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return texture
  }
  const plain = (color: string, roughness = 0.85) => new MeshStandardMaterial({ color, roughness })

  const wood = new MeshStandardMaterial({ map: grain(0.45), color: '#ffe2c4', roughness: 0.55 })
  const woodSide = new MeshStandardMaterial({ map: grain(0.5, true), color: '#ffe9d2', roughness: 0.6 })
  const materials = {
    wood,
    woodSide,
    planks: [wood, woodSide],
    maple: plain('#e3bd86', 0.6),
    red: plain('#a92b2c'),
    cream: plain('#efe4d2', 0.95),
    linen: plain('#cdb99c', 0.95),
    white: plain('#f6f2ea', 0.8),
    dark: plain('#2b2b2e', 0.5),
    leaf: plain('#4f7350', 0.7),
    glass: new MeshStandardMaterial({ color: '#dff3ee', roughness: 0.08, transparent: true, opacity: 0.32 }),
    glassEdge: plain('#3f9d92', 0.2),
    rose: plain('#e7a8a0', 0.25),
    mirror: new MeshStandardMaterial({ color: '#dfeaf0', roughness: 0.15, emissive: new Color('#9fb4c0'), emissiveIntensity: 0.35 }),
    brass: new MeshStandardMaterial({ color: '#c79a55', roughness: 0.35, metalness: 0.3 }),
    shade: new MeshStandardMaterial({ color: '#fff1d8', emissive: new Color('#ffcf8a'), emissiveIntensity: 0.45, roughness: 0.9, side: DoubleSide }),
    // The parts cut out of the logo, as pale maple let into the dark wood.
    inlay: new MeshStandardMaterial({
      transparent: true,
      roughness: 0.6,
      map: canvasTexture(1024, 894, (context) => {
        context.fillStyle = '#f0d3a6'
        context.fillRect(0, 0, 1024, 894)
        context.globalCompositeOperation = 'destination-out'
        // The picture has a small empty edge around the logo: skip it.
        context.drawImage(logoImage, 10, 5, 877, 778, 0, 0, 1024, 894)
      }),
    }),
    screen: new MeshStandardMaterial({
      roughness: 0.4,
      emissive: new Color('#ffffff'),
      emissiveIntensity: 0,
      color: '#111111',
      emissiveMap: canvasTexture(640, 400, (context) => {
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, 640, 400)
        context.drawImage(markImage, 205, 100, 230, 200)
      }),
    }),
  }
  const covers = BOOK_COLORS.map((color) => plain(color, 0.75))

  return {
    ...materials,
    /** The logo laid over a panel of the same shape, from corner to corner. */
    logoPanel(left: number, bottom: number, right: number, top: number, radius: number) {
      const mesh = new Mesh(new ShapeGeometry(archShape(left, bottom, right, top, radius), 32), materials.inlay)
      const { position, uv } = mesh.geometry.attributes
      for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) - left) / (right - left), (position.getY(i) - bottom) / (top - bottom))
      mesh.receiveShadow = true
      return mesh
    },
    /** A standing book with pale pages; its origin is the middle of its foot. */
    book(index: number, thick: number, height: number, depth: number) {
      const book = new Group()
      const cover = covers[index % covers.length]
      for (const side of [-1, 1]) add(book, box(0.003, height, depth), cover, (side * (thick - 0.003)) / 2, height / 2)
      add(book, box(thick, height, 0.004), cover, 0, height / 2, depth / 2)
      add(book, box(thick - 0.006, height - 0.012, depth - 0.008), materials.white, 0, height / 2)
      return book
    },
    /** A small beauty set, facing -z, with the place of each thing along the shelf. */
    makeup() {
      const round = (top: number, bottom: number, height: number) => new CylinderGeometry(top, bottom, height, 32)
      const item = (x: number, z: number, build: (group: Group) => void) => {
        const group = new Group()
        build(group)
        return { item: group, x, z }
      }
      return [
        item(-0.115, 0.06, (g) => {
          // Round mirror on a stand.
          add(g, round(0.045, 0.05, 0.012), materials.brass, 0, 0.006)
          add(g, round(0.006, 0.006, 0.05), materials.brass, 0, 0.035)
          add(g, round(0.085, 0.085, 0.012), materials.brass, 0, 0.14).rotation.x = Math.PI / 2 + 0.12
          add(g, round(0.076, 0.076, 0.014), materials.mirror, 0, 0.14, -0.001).rotation.x = Math.PI / 2 + 0.12
        }),
        item(-0.235, 0.02, (g) => {
          // Perfume.
          add(g, box(0.062, 0.085, 0.034), materials.rose, 0, 0.043)
          add(g, round(0.013, 0.013, 0.014), materials.brass, 0, 0.092)
          add(g, box(0.03, 0.032, 0.026), materials.brass, 0, 0.115)
        }),
        item(-0.325, 0.03, (g) => {
          // Brushes in a cup.
          add(g, round(0.034, 0.03, 0.08), materials.white, 0, 0.04)
          for (const [x, z, lean] of [[-0.012, 0, 0.16], [0.012, 0.006, -0.14], [0, -0.01, 0.02]]) {
            const brush = new Group()
            add(brush, round(0.004, 0.004, 0.1), materials.dark, 0, 0.05)
            add(brush, round(0.012, 0.006, 0.035), materials.red, 0, 0.117)
            brush.position.set(x, 0.04, z)
            brush.rotation.z = lean
            g.add(brush)
          }
        }),
        item(-0.05, -0.05, (g) => {
          // Lipstick.
          add(g, round(0.014, 0.014, 0.04), materials.dark, 0, 0.02)
          add(g, round(0.011, 0.011, 0.02), materials.brass, 0, 0.05)
          add(g, round(0.006, 0.0095, 0.03), materials.red, 0, 0.074)
        }),
        item(-0.17, -0.06, (g) => {
          // Cream jar.
          add(g, round(0.034, 0.034, 0.03), materials.white, 0, 0.015)
          add(g, round(0.035, 0.035, 0.014), materials.brass, 0, 0.037)
        }),
      ]
    },
    cup() {
      const cup = new Group()
      add(cup, new CylinderGeometry(0.05, 0.04, 0.008, 32), materials.white, 0, 0.004)
      add(cup, new CylinderGeometry(0.032, 0.022, 0.05, 32), materials.white, 0, 0.033)
      add(cup, new CylinderGeometry(0.028, 0.028, 0.001, 32), materials.dark, 0, 0.0585)
      return cup
    },
    plant() {
      const plant = new Group()
      add(plant, new CylinderGeometry(0.12, 0.09, 0.2, 40), materials.white, 0, 0.1)
      add(plant, new CylinderGeometry(0.108, 0.108, 0.004, 32), materials.dark, 0, 0.2)
      const blade = new SphereGeometry(1, 16, 12)
      for (let i = 0; i < 15; i++) {
        // Taller and straighter towards the middle.
        const ring = i % 3
        const length = 0.34 - ring * 0.07
        const leaf = new Group()
        add(leaf, blade, materials.leaf, 0, length).scale.set(0.045, length, 0.008)
        leaf.position.y = 0.19
        leaf.rotation.order = 'YXZ'
        leaf.rotation.set(0.16 + ring * 0.3, i * 2.4, 0)
        plant.add(leaf)
      }
      return plant
    },
    /** Table lamp, or a floor lamp with a taller pole. */
    lamp(pole = 0.24) {
      const lamp = new Group()
      const top = pole > 0.5 ? 1.7 : 1
      add(lamp, new CylinderGeometry(0.055 * top, 0.06 * top, 0.014, 32), materials.brass, 0, 0.007)
      add(lamp, new CylinderGeometry(0.006 * top, 0.006 * top, pole, 12), materials.brass, 0, 0.01 + pole / 2)
      add(lamp, new CylinderGeometry(0.05 * top, 0.095 * top, 0.12 * top, 40, 1, true), materials.shade, 0, pole + 0.03).castShadow = false
      const glow = new PointLight('#ffc27a', 0, 1.8, 1.8)
      glow.position.y = pole
      lamp.add(glow)
      return { lamp, glow }
    },
  }
}
