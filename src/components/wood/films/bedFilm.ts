import { ExtrudeGeometry, Group, Shape } from 'three'
import { add, addFlat, box, cushion, mix, part, type Film, type Kit } from './kit'

const W = 1.7
const HEAD = -1 // front of the headboard
const FOOT = 1 // back of the shoe box

/** Side view of a simple shoe, toe to the right. */
function shoeShape() {
  const shoe = new Shape()
  shoe.moveTo(0, 0)
  shoe.lineTo(0.24, 0)
  shoe.quadraticCurveTo(0.262, 0.035, 0.215, 0.045)
  shoe.quadraticCurveTo(0.15, 0.055, 0.12, 0.095)
  shoe.lineTo(0.005, 0.1)
  shoe.closePath()
  return shoe
}

/** A bed that hides its storage: books behind the headboard, linen in the drawers and shoes at the foot. */
export function bedFilm(kit: Kit): Film {
  const group = new Group()

  // ── Frame ──
  add(group, box(0.04, 0.34, 2), kit.wood, -W / 2 + 0.02, 0.2, 0)
  add(group, box(W, 0.03, 2), kit.wood, 0, 0.375, 0)
  add(group, box(W - 0.04, 0.03, 2), kit.wood, 0, 0.045, 0)
  for (const z of [-0.98, 0, 0.98]) add(group, box(0.04, 0.34, 0.04), kit.woodSide, W / 2 - 0.02, 0.2, z)

  const drawers = [-0.49, 0.49].map((z) => {
    const drawer = new Group()
    add(drawer, box(0.025, 0.285, 0.925), kit.wood, W / 2 - 0.0125, 0.21)
    add(drawer, box(0.014, 0.014, 0.16), kit.brass, W / 2 + 0.014, 0.27)
    add(drawer, box(0.5, 0.014, 0.88), kit.maple, W / 2 - 0.27, 0.085)
    for (const side of [-1, 1]) add(drawer, box(0.5, 0.18, 0.014), kit.maple, W / 2 - 0.27, 0.17, side * 0.433)
    add(drawer, box(0.014, 0.18, 0.88), kit.maple, W / 2 - 0.52, 0.17)
    ;[kit.cream, kit.red, kit.linen].forEach((cloth, i) => {
      addFlat(drawer, cloth, 0.38, 0.25, 0.075, W / 2 - 0.26, 0.135, (i - 1) * 0.28)
      addFlat(drawer, i === 1 ? kit.cream : kit.white, 0.37, 0.24, 0.07, W / 2 - 0.26, 0.205, (i - 1) * 0.28)
    })
    drawer.position.z = z
    group.add(drawer)
    return drawer
  })

  // ── Bedding ──
  const bedding = new Group()
  addFlat(bedding, kit.white, 1.6, 1.96, 0.2, 0, 0.49, 0)
  const cover = new Group()
  addFlat(cover, kit.cream, 1.7, 1.4, 0.13, 0, 0.555, 0.28)
  addFlat(cover, kit.red, 1.73, 0.5, 0.15, 0, 0.557, 0.6)
  const pillows = [-0.4, 0.4].map((x) => {
    const pillow = addFlat(bedding, kit.white, 0.68, 0.42, 0.15, x, 0.65, -0.5)
    pillow.rotation.x = Math.PI / 2 + 0.12
    return pillow
  })
  group.add(bedding, cover)

  // ── Headboard: a bookcase behind a padded panel that tips forward ──
  const back = HEAD - 0.26
  add(group, box(W, 1.16, 0.02), kit.wood, 0, 0.58, back)
  for (const x of [-1, 1]) add(group, box(0.035, 1.16, 0.27), kit.woodSide, x * (W / 2 - 0.0175), 0.58, HEAD - 0.13)
  add(group, box(W, 0.035, 0.28), kit.wood, 0, 1.16, HEAD - 0.13)
  add(group, box(W - 0.07, 0.03, 0.25), kit.wood, 0, 0.6, HEAD - 0.13)
  add(group, box(W - 0.07, 0.58, 0.02), kit.wood, 0, 0.3, HEAD - 0.01)
  for (const x of [-0.27, 0.27]) add(group, box(0.025, 0.53, 0.24), kit.woodSide, x, 0.88, HEAD - 0.135)
  for (const start of [-0.78, -0.23, 0.31]) {
    let x = start
    for (let i = 0; i < 9; i++) {
      const n = i + Math.round(start * 10)
      const thick = 0.03 + (Math.abs(n * 7) % 5) * 0.005
      const book = kit.book(Math.abs(n * 3), thick, 0.25 + (Math.abs(n * 5) % 4) * 0.025, 0.17)
      book.position.set(x + thick / 2, 0.615, HEAD - 0.14)
      group.add(book)
      x += thick + 0.004
    }
  }
  const panel = new Group()
  panel.position.set(0, 0.615, HEAD + 0.012)
  add(panel, box(W - 0.08, 0.52, 0.02), kit.wood, 0, 0.26, -0.005)
  const strips = 9
  const strip = (W - 0.1) / strips
  for (let i = 0; i < strips; i++) add(panel, cushion(strip - 0.004, 0.51, 0.07, 0.03), kit.cream, (i - (strips - 1) / 2) * strip, 0.26, 0.03)
  group.add(panel)

  // ── Shoe box at the foot, with a front that folds down ──
  const deep = 0.3
  const zFoot = FOOT + deep / 2
  add(group, box(W, 0.035, deep + 0.02), kit.wood, 0, 0.5, zFoot)
  add(group, box(W, 0.03, deep), kit.wood, 0, 0.03, zFoot)
  add(group, box(W - 0.06, 0.02, deep - 0.02), kit.maple, 0, 0.265, zFoot - 0.01)
  add(group, box(W, 0.48, 0.02), kit.wood, 0, 0.25, FOOT + 0.01)
  for (const x of [-1, 1]) add(group, box(0.035, 0.48, deep), kit.woodSide, x * (W / 2 - 0.0175), 0.25, zFoot)
  const shoeBody = new ExtrudeGeometry(shoeShape(), { depth: 0.064, bevelSize: 0.01, bevelThickness: 0.01, bevelOffset: -0.006, bevelSegments: 4, curveSegments: 10 })
  const leather = [kit.dark, kit.brass, kit.cream, kit.red, kit.linen]
  for (let i = 0; i < 10; i++) {
    const row = i < 5 ? 0 : 1
    for (const foot of [-0.052, 0.052]) {
      const shoe = new Group()
      add(shoe, shoeBody, leather[(i * 2 + row) % 5], 0, 0.014, -0.032)
      add(shoe, box(0.245, 0.014, 0.084), kit.white, 0.122, 0.007)
      shoe.rotation.y = -Math.PI / 2 // toe to the front
      shoe.position.set(((i % 5) - 2) * 0.31 + foot, row ? 0.276 : 0.046, FOOT + 0.025)
      group.add(shoe)
    }
  }
  const flap = new Group()
  flap.position.set(0, 0.05, FOOT + deep + 0.004)
  add(flap, box(W - 0.08, 0.43, 0.024), kit.wood, 0, 0.215, 0.012)
  const logo = kit.logoPanel(-0.17, 0.065, 0.17, 0.365, 0.09)
  logo.position.z = 0.0245
  flap.add(logo)
  group.add(flap)

  // ── Bedside table and lamp ──
  add(group, box(0.42, 0.42, 0.36), kit.wood, 1.34, 0.25, HEAD - 0.08)
  add(group, box(0.09, 0.012, 0.014), kit.brass, 1.34, 0.34, HEAD + 0.107)
  const { lamp, glow } = kit.lamp()
  lamp.position.set(1.34, 0.46, HEAD - 0.08)
  lamp.scale.setScalar(1.25)
  group.add(lamp)

  const pose = (time: number) => {
    // Made first: mattress, cover and pillows settle on the frame.
    const made = part(time, 0.2, 1.3)
    bedding.position.y = mix(0.5, 0, made)
    cover.position.y = mix(0.9, 0, part(time, 0.5, 1.8))
    pillows.forEach((pillow, i) => (pillow.position.y = mix(1.15, 0.65, part(time, 0.9 + i * 0.2, 2 + i * 0.2))))
    // Then every hidden place opens, one after the other.
    panel.rotation.x = part(time, 2.5, 3.8) * 0.98
    drawers.forEach((drawer, i) => (drawer.position.x = part(time, 3.7 + i * 0.5, 5 + i * 0.5) * 0.4))
    flap.rotation.x = part(time, 5.2, 6.5) * 1.5
    glow.intensity = part(time, 6.3, 7.1) * 1.1

    return { angle: mix(0.15, 0.68, part(time, 0.6, 5)), distance: mix(5.9, 6.3, part(time, 2, 6)), x: 0.12, y: 0.42, z: 0.12 }
  }
  return { group, pose }
}
