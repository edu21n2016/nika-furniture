import { CylinderGeometry, Group, LatheGeometry, PointLight, Shape, SphereGeometry, Vector2 } from 'three'
import { add, addFlat, board, box, mix, part, type Film, type Kit } from './kit'

const TOP = 0.74
const THICK = 0.038
const DEEP = 0.86
const HALF = 0.62
const LEAF = 0.62

/** A small table opens for guests: a leaf rises in the middle, stools slide out and the lamp comes down. */
export function tableFilm(kit: Kit): Film {
  const group = new Group()

  // Half a table top, with the logo's large round corners at the outside.
  const top = new Shape()
  const r = 0.3
  top.moveTo(0, -DEEP / 2)
  top.lineTo(HALF - r, -DEEP / 2)
  top.absarc(HALF - r, -DEEP / 2 + r, r, -Math.PI / 2, 0, false)
  top.lineTo(HALF, DEEP / 2 - r)
  top.absarc(HALF - r, DEEP / 2 - r, r, 0, Math.PI / 2, false)
  top.lineTo(0, DEEP / 2)
  top.closePath()
  const halves = [1, -1].map((side) => {
    const half = new Group()
    const plate = add(half, board(top, THICK), kit.planks, 0, TOP - THICK, 0)
    plate.rotation.x = -Math.PI / 2
    if (side < 0) plate.rotation.z = Math.PI
    for (const z of [-0.27, 0.27]) {
      const leg = add(half, new CylinderGeometry(0.03, 0.018, TOP - THICK, 24), kit.woodSide, side * 0.46, (TOP - THICK) / 2, z)
      leg.rotation.set(z * -0.35, 0, side * 0.09)
    }
    // Runner under the top, seen when the table opens.
    add(half, box(0.56, 0.03, 0.035), kit.maple, side * 0.12, TOP - THICK - 0.018, side * 0.2)
    group.add(half)
    return { half, side }
  })
  const leaf = new Group()
  add(leaf, box(LEAF - 0.004, THICK, DEEP), kit.wood, 0, TOP - THICK / 2)
  for (const x of [-1, 1]) add(leaf, box(0.012, 0.002, DEEP), kit.maple, x * (LEAF / 2 - 0.05), TOP + 0.0005)
  group.add(leaf)

  const stools = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => {
    const stool = new Group()
    add(stool, new CylinderGeometry(0.17, 0.165, 0.03, 40), kit.wood, 0, 0.415)
    addFlat(stool, kit.red, 0.3, 0.3, 0.06, 0, 0.455, 0)
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const leg = add(stool, new CylinderGeometry(0.016, 0.011, 0.41, 16), kit.woodSide, lx * 0.115, 0.203, lz * 0.115)
      leg.rotation.set(lz * -0.1, 0, lx * 0.1)
    }
    group.add(stool)
    return { stool, x, z }
  })

  const profile = [[0, 0], [0.06, 0], [0.12, 0.025], [0.16, 0.075], [0.152, 0.078], [0.11, 0.035], [0.05, 0.014], [0, 0.012]]
  const bowl = new Group()
  add(bowl, new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 48), kit.maple)
  const fruits = [[0, 0.05, 0.05], [0.055, 0.055, -0.02], [-0.055, 0.055, -0.015], [0, 0.055, -0.065], [0.004, 0.1, -0.012]]
  fruits.forEach(([x, y, z], i) => add(bowl, new SphereGeometry(0.036, 24, 16), i % 2 ? kit.brass : kit.red, x, y, z))
  group.add(bowl)

  const plates = [[-0.42, 0.27], [0.42, 0.27], [-0.42, -0.27], [0.42, -0.27]].map(([x, z]) => {
    const plate = new Group()
    add(plate, new CylinderGeometry(0.11, 0.075, 0.012, 40), kit.white, 0, 0.006)
    add(plate, new CylinderGeometry(0.075, 0.075, 0.002, 40), kit.cream, 0, 0.013)
    plate.position.set(x, TOP, z)
    group.add(plate)
    return plate
  })

  const pendant = new Group()
  const dome = [[0.02, 0.16], [0.08, 0.15], [0.15, 0.1], [0.19, 0.03], [0.195, 0]]
  add(pendant, new LatheGeometry(dome.map(([x, y]) => new Vector2(x, y)), 48), kit.shade).castShadow = false
  add(pendant, new CylinderGeometry(0.004, 0.004, 2, 8), kit.brass, 0, 1.16).castShadow = false
  const glow = new PointLight('#ffc27a', 0, 3, 1.6)
  glow.position.y = -0.02
  pendant.add(glow)
  group.add(pendant)

  const pose = (time: number) => {
    const open = part(time, 0.9, 2.5)
    for (const { half, side } of halves) half.position.x = (side * LEAF * open) / 2
    leaf.position.y = mix(-0.045, 0, part(time, 2.3, 3.1))
    leaf.visible = open > 0.2
    stools.forEach(({ stool, x, z }, i) => {
      const out = part(time, 2.7 + i * 0.18, 4.2 + i * 0.18)
      stool.position.set(x * mix(0.2, 0.42, Math.max(out, open * 0.6)), 0, z * mix(0.19, 0.68, out))
      stool.rotation.y = out * x * 0.5
    })
    const drop = part(time, 4.3, 5.2)
    bowl.visible = drop > 0
    bowl.position.y = TOP + mix(0.4, 0, drop)
    bowl.scale.setScalar(Math.max(0.01, Math.min(1, drop * 1.6)))
    plates.forEach((plate, i) => {
      const size = part(time, 4.8 + i * 0.15, 5.4 + i * 0.15)
      plate.visible = size > 0
      plate.scale.setScalar(Math.max(size, 0.01))
    })
    pendant.position.y = mix(2.7, 1.4, part(time, 3.6, 5.4))
    glow.intensity = part(time, 5.3, 6.2) * 1.3

    return { angle: mix(-0.35, 0.42, part(time, 0.4, 5.5)), distance: mix(3.7, 4.6, part(time, 0.9, 3.5)), x: 0, y: mix(0.45, 0.68, part(time, 2.5, 5)), z: 0 }
  }
  return { group, pose }
}
