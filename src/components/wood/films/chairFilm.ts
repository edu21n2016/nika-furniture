import { CylinderGeometry, Group } from 'three'
import { add, addFlat, archFrame, board, box, cushion, mix, part, type Film, type Kit } from './kit'

const WIDE = 0.72
const DEEP = 0.76
const ARM = 0.6

/** A reading chair comes together from a few simple parts, then gets its corner: a side table and a plant. */
export function chairFilm(kit: Kit): Film {
  const group = new Group()

  // Sides cut in one curve, the round corner to the front.
  const sides = [-1, 1].map((side) => {
    const frame = new Group()
    add(frame, board(archFrame(DEEP, ARM, 0.05, 0.22), 0.04), kit.planks, 0, 0, -0.02)
    frame.rotation.y = -Math.PI / 2
    group.add(frame)
    return { frame, side }
  })

  const seat = new Group()
  add(seat, box(WIDE - 0.05, 0.03, 0.62), kit.wood, 0, 0.285, 0.01).rotation.x = -0.06
  for (const z of [-0.26, 0.29]) add(seat, box(WIDE - 0.02, 0.05, 0.03), kit.woodSide, 0, 0.27, z)
  group.add(seat)

  // Slatted back, leaning. Its two posts stand against the sides and carry both rails, so nothing hangs in the air.
  const back = new Group()
  back.position.set(0, 0.3, -0.27)
  back.rotation.x = -0.24
  for (const y of [0.05, 0.62]) add(back, box(WIDE - 0.05, 0.06, 0.028), kit.wood, 0, y, 0)
  for (const x of [-1, 1]) add(back, box(0.045, 0.73, 0.036), kit.wood, x * (WIDE / 2 - 0.04), 0.295, 0)
  for (let i = 0; i < 7; i++) add(back, box(0.035, 0.56, 0.018), kit.woodSide, (i - 3) * 0.095, 0.33, 0)
  group.add(back)

  const seatPad = new Group()
  addFlat(seatPad, kit.cream, WIDE - 0.07, 0.6, 0.14, 0, 0.375, 0.03).rotation.x = Math.PI / 2 - 0.06
  group.add(seatPad)
  const backPad = new Group()
  add(backPad, cushion(WIDE - 0.08, 0.5, 0.13, 0.04), kit.cream, 0, 0.36, 0.085)
  back.add(backPad)
  const pillow = new Group()
  const soft = add(pillow, cushion(0.36, 0.26, 0.11, 0.045), kit.red, 0.06, 0.57, -0.04)
  soft.rotation.set(-0.35, 0, 0.12)
  group.add(pillow)

  const side = new Group()
  add(side, new CylinderGeometry(0.21, 0.205, 0.028, 56), kit.wood, 0, 0.5)
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2 + 0.4
    const leg = add(side, new CylinderGeometry(0.016, 0.011, 0.5, 16), kit.woodSide, Math.sin(turn) * 0.13, 0.245, Math.cos(turn) * 0.13)
    leg.rotation.set(-Math.cos(turn) * 0.12, 0, Math.sin(turn) * 0.12)
  }
  const cup = kit.cup()
  cup.position.set(0.07, 0.514, 0.06)
  side.add(cup)
  const novel = kit.book(0, 0.03, 0.17, 0.12)
  novel.rotation.set(0, 0.5, Math.PI / 2)
  novel.position.set(0.02, 0.53, -0.05)
  side.add(novel)
  group.add(side)

  const plant = kit.plant()
  plant.position.set(-0.68, 0, -0.3)
  group.add(plant)

  const pose = (time: number) => {
    const join = part(time, 0.2, 1.7)
    for (const { frame, side: way } of sides) frame.position.x = way * mix(1.15, WIDE / 2, join)
    seat.position.z = mix(1.1, 0, part(time, 0.5, 1.9))
    back.position.y = mix(1.25, 0.3, part(time, 1, 2.4))
    const drop = (pad: Group, from: number, to: number, height: number) => {
      const down = part(time, from, to)
      pad.visible = down > 0
      pad.position.y = mix(height, 0, down)
      pad.scale.setScalar(Math.max(0.01, Math.min(1, down * 2)))
    }
    drop(seatPad, 1.9, 2.9, 0.6)
    drop(backPad, 2.4, 3.3, 0.5)
    drop(pillow, 3, 3.9, 0.5)
    const beside = part(time, 3, 4.2)
    side.visible = beside > 0
    side.position.set(mix(1.5, 0.68, beside), 0, 0.16)
    side.scale.setScalar(Math.max(0.01, Math.min(1, beside * 2)))
    plant.scale.setScalar(Math.max(0.01, part(time, 3.4, 4.8)))
    plant.visible = time > 3.4

    return { angle: mix(-0.6, 0.45, part(time, 0, 4.8)), distance: mix(3.1, 3.35, part(time, 2.8, 4.4)), x: 0.02, y: 0.46, z: 0 }
  }
  return { group, pose }
}
