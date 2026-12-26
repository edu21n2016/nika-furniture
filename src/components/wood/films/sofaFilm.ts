import { CylinderGeometry, Group, TorusGeometry } from 'three'
import { add, addFlat, archShape, board, box, cushion, mix, part, type Film, type Kit } from './kit'

const W = 2.1

/** A calm living room: rug, sofa, a round glass table, a lamp and a plant. */
export function sofaFilm(kit: Kit): Film {
  const group = new Group()

  const rug = new Group()
  addFlat(rug, kit.maple, 2.9, 1.9, 0.024, 0, 0.012, 0.5)
  addFlat(rug, kit.linen, 2.7, 1.7, 0.024, 0, 0.0135, 0.5)
  group.add(rug)

  // ── Sofa: a low wooden bench; its back has the logo's round corner ──
  const base = new Group()
  add(base, box(W, 0.06, 0.88), kit.wood, 0, 0.2, 0)
  for (const x of [-0.92, 0.92]) for (const z of [-0.34, 0.34]) add(base, new CylinderGeometry(0.028, 0.018, 0.17, 20), kit.woodSide, x, 0.085, z)
  add(base, box(0.05, 0.3, 0.8), kit.woodSide, -W / 2 + 0.025, 0.38, 0.02)
  add(base, box(0.05, 0.3, 0.8), kit.woodSide, W / 2 - 0.025, 0.38, 0.02)
  const back = new Group()
  add(back, board(archShape(-W / 2, 0.2, W / 2, 0.84, 0.26), 0.04), kit.planks, 0, 0, -0.46)
  base.add(back)
  group.add(base)

  const pads: Group[] = []
  const pad = (build: (pad: Group) => void) => {
    const one = new Group()
    build(one)
    base.add(one)
    pads.push(one)
  }
  const each = (W - 0.12) / 3
  for (const i of [-1, 0, 1]) pad((g) => addFlat(g, kit.cream, each - 0.006, 0.8, 0.19, i * each, 0.33, 0.01))
  for (const i of [-1, 0, 1]) pad((g) => (add(g, cushion(each - 0.012, 0.4, 0.17, 0.05), kit.cream, i * each, 0.61, -0.29).rotation.x = -0.14))
  pad((g) => add(g, cushion(0.4, 0.36, 0.13, 0.05), kit.red, -0.74, 0.59, -0.11).rotation.set(-0.3, 0.2, 0.1))
  pad((g) => add(g, cushion(0.34, 0.3, 0.12, 0.045), kit.linen, 0.76, 0.56, -0.1).rotation.set(-0.3, -0.2, -0.12))

  // ── Round glass table on crossed boards ──
  const table = new Group()
  add(table, new CylinderGeometry(0.42, 0.42, 0.014, 72), kit.glass, 0, 0.38).castShadow = false
  add(table, new TorusGeometry(0.42, 0.006, 10, 90), kit.glassEdge, 0, 0.38).rotation.x = Math.PI / 2
  for (const turn of [0.5, 0.5 + Math.PI / 2]) {
    const cross = new Group()
    for (const way of [-1, 1]) add(cross, box(0.055, 0.4, 0.04), kit.woodSide, way * 0.17, 0.187, 0).rotation.z = way * 0.42
    add(cross, box(0.22, 0.045, 0.04), kit.wood, 0, 0.025, 0)
    cross.rotation.y = turn
    table.add(cross)
  }
  const cup = kit.cup()
  cup.position.set(0.16, 0.388, 0.08)
  const reads = [0, 2].map((color, i) => {
    const book = kit.book(color, 0.028, 0.24 - i * 0.03, 0.17)
    book.rotation.set(0, 0.3 + i * 0.35, Math.PI / 2)
    book.position.set(-0.02, 0.402 + i * 0.029, -0.08)
    return book
  })
  table.add(cup, ...reads)
  group.add(table)

  const { lamp, glow } = kit.lamp(1.18)
  lamp.position.set(-1.35, 0, -0.3)
  group.add(lamp)
  const plant = kit.plant()
  plant.position.set(1.4, 0, -0.25)
  group.add(plant)

  const pose = (time: number) => {
    rug.scale.x = Math.max(0.01, part(time, 0, 1.2))
    base.position.z = mix(-1.6, 0, part(time, 0.4, 1.8))
    base.scale.setScalar(Math.max(0.01, part(time, 0.3, 1.2)))
    back.position.y = mix(-0.5, 0, part(time, 1.2, 2.2))
    pads.forEach((one, i) => {
      const down = part(time, 1.7 + i * 0.17, 2.6 + i * 0.17)
      one.visible = down > 0
      one.position.y = mix(0.7, 0, down)
    })
    const come = part(time, 2.8, 4)
    table.visible = come > 0
    table.position.set(0.1, 0, mix(2, 0.95, come))
    table.scale.setScalar(Math.max(0.01, Math.min(1, come * 1.6)))
    const stand = part(time, 3.3, 4.3)
    lamp.visible = stand > 0
    lamp.scale.setScalar(Math.max(0.01, stand))
    glow.intensity = part(time, 4.3, 5) * 1.6
    plant.visible = time > 3.6
    plant.scale.setScalar(Math.max(0.01, part(time, 3.6, 4.9) * 1.25))

    return { angle: mix(-0.35, 0.36, part(time, 0, 5)), distance: mix(5.4, 5.9, part(time, 2.4, 4.2)), x: 0, y: 0.5, z: 0.15 }
  }
  return { group, pose }
}
