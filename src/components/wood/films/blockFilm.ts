import { Group } from 'three'
import { add, archFrame, archShape, board, box, cushion, mix, part, type Film, type Kit } from './kit'

const W = 0.9
const D = 0.6
const H = 0.76
const BOARD = 0.035
const ARCH = 0.245 // rounded top-right corner, as in the logo
const GAP = 0.004 // thin line between the chair and the desk when closed

/** A block shaped like the logo opens into a desk and a chair. Books and makeup go under the seat and are closed in, a laptop on the desk. */
export function blockFilm(kit: Kit): Film {
  const group = new Group()

  // ── Desk: top, left leg and a right leg that bends down in one curve ──
  const inner = { left: -W / 2 + BOARD, right: W / 2 - BOARD, top: H - BOARD, radius: ARCH - BOARD }
  const desk = new Group()
  add(desk, board(archFrame(W, H, BOARD, ARCH), D), kit.planks, 0, 0, -D / 2)
  add(desk, board(archShape(inner.left, 0.4, inner.right, inner.top, inner.radius), 0.015), kit.planks, 0, 0, -D / 2 + 0.02)
  const { lamp, glow } = kit.lamp()
  lamp.position.set(-0.3, H, -0.12)
  desk.add(lamp)

  const laptop = new Group()
  laptop.position.set(0.02, H, 0.06)
  add(laptop, box(0.32, 0.014, 0.22), kit.dark, 0, 0.008)
  const lid = new Group()
  lid.position.set(0, 0.016, -0.11)
  add(lid, box(0.32, 0.21, 0.008), kit.dark, 0, 0.105, 0)
  add(lid, box(0.3, 0.188, 0.001), kit.screen, 0, 0.106, 0.005).castShadow = false
  laptop.add(lid)
  desk.add(laptop)
  group.add(desk)

  // ── Chair: its back is the front of the block, so the logo closes it ──
  const chair = new Group()
  const c = { left: inner.left + GAP, right: inner.right - GAP, top: inner.top - GAP }
  const deep = D - 0.06
  const front = D / 2 - deep // the side people sit from
  add(chair, board(archShape(c.left, 0, c.right, c.top, inner.radius), BOARD), kit.planks, 0, 0, D / 2 - BOARD)
  const armTop = 0.5
  const middle = D / 2 - BOARD - (deep - BOARD) / 2
  for (const x of [c.left + BOARD / 2, c.right - BOARD / 2]) add(chair, box(BOARD, armTop, deep - BOARD), kit.woodSide, x, armTop / 2, middle)
  const seat = c.right - c.left - BOARD * 2
  add(chair, box(seat, BOARD, deep - BOARD), kit.wood, 0, 0.32, middle)
  add(chair, box(seat, 0.02, deep - BOARD), kit.wood, 0, 0.04, middle)
  add(chair, cushion(seat - 0.01, deep - BOARD - 0.01, 0.09), kit.red, 0, 0.383, middle).rotation.x = Math.PI / 2
  add(chair, cushion(seat - 0.03, 0.24, 0.07), kit.red, 0, 0.55, D / 2 - BOARD - 0.04)
  // Door of the book box, hinged at the floor side.
  const door = new Group()
  door.position.set(0, 0.052, front + 0.012)
  add(door, box(seat - 0.008, 0.245, 0.018), kit.wood, 0, 0.1225)
  add(door, box(0.09, 0.012, 0.014), kit.brass, 0, 0.21, -0.014)
  chair.add(door)

  // Two places under the seat: books on one side, makeup on the other.
  add(chair, box(0.02, 0.255, deep - BOARD - 0.02), kit.woodSide, 0, 0.177, middle)
  const things: { item: Group; x: number; z: number }[] = []
  const put = (item: Group, x: number, z = 0) => {
    chair.add(item)
    things.push({ item, x, z })
  }
  let x = 0.035
  for (let i = 0; i < 8; i++) {
    const thick = 0.028 + ((i * 7) % 5) * 0.005
    const book = kit.book(i, thick, 0.18 + ((i * 5) % 4) * 0.014, 0.15)
    book.rotation.y = Math.PI // spine to the front
    put(book, x + thick / 2)
    x += thick + 0.003
  }
  for (const { item, x: place, z } of kit.makeup()) put(item, place, z)

  const logo = kit.logoPanel(c.left, 0, c.right, c.top, inner.radius)
  logo.position.z = D / 2 + 0.0035
  chair.add(logo)
  // Turn the chair around its own middle.
  const turner = new Group()
  chair.position.z = -(D / 2 - deep / 2)
  turner.add(chair)
  group.add(turner)

  const pose = (time: number) => {
    const slide = part(time, 0.8, 2.5)
    const turn = part(time, 1.8, 3.7)
    const aside = part(time, 1.9, 3.9)
    desk.position.set(mix(0, -0.5, aside), 0, mix(0, -0.2, aside))
    desk.rotation.y = mix(0, 0.45, aside)
    turner.position.set(mix(0, 0.68, aside), 0, D / 2 - deep / 2 + mix(0, 0.72, slide) - mix(0, 0.28, aside))
    turner.rotation.y = mix(0, Math.PI * 0.9, turn)

    // Opens for the books and makeup, then closes on them.
    door.rotation.x = -(part(time, 3.7, 4.6) - part(time, 6.9, 7.8)) * 1.52
    things.forEach(({ item, x: place, z }, i) => {
      const start = 4.4 + i * 0.11
      const fall = part(time, start, start + 0.7)
      const push = part(time, start + 0.5, start + 1.05)
      item.visible = fall > 0
      item.scale.setScalar(Math.max(0.01, Math.min(1, fall * 2)))
      item.position.set(place, mix(0.55, 0.052, fall), front + 0.11 + z - mix(0.32, 0, push))
    })

    const land = part(time, 7.6, 8.4)
    laptop.visible = land > 0
    laptop.position.y = H + mix(0.35, 0, land)
    laptop.scale.setScalar(Math.max(0.01, Math.min(1, land * 1.6)))
    lid.rotation.x = mix(Math.PI / 2, -0.28, part(time, 8.3, 9.3))
    kit.screen.emissiveIntensity = part(time, 9, 9.5) * 0.85
    const lit = part(time, 8.8, 9.6)
    lamp.scale.setScalar(Math.max(lit, 0.001))
    lamp.visible = lit > 0
    glow.intensity = lit * 0.7

    const wide = part(time, 0.8, 2.2)
    return { angle: mix(-0.5, 0.06, part(time, 0.8, 3.8)), distance: mix(3.05, 3.7, wide), x: mix(0, 0.05, wide), y: mix(0.34, 0.4, wide), z: mix(0, 0.12, slide) }
  }
  return { group, pose }
}
