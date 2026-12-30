import {
  DirectionalLight, HemisphereLight, Material, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Vector3, WebGLRenderer,
} from 'three'
import { bedFilm } from './bedFilm'
import { blockFilm } from './blockFilm'
import { chairFilm } from './chairFilm'
import { createKit, type Film, type Kit } from './kit'
import { sofaFilm } from './sofaFilm'
import { tableFilm } from './tableFilm'
import { FILMS } from './timing'

const makers: Record<(typeof FILMS)[number]['id'], (kit: Kit) => Film> = { block: blockFilm, chair: chairFilm, table: tableFilm, sofa: sofaFilm, bed: bedFilm }
/** Fade between two films, in ms. */
const FADE = 450
/** How long to wait for the graphics card to come back before giving up, in ms. */
const LOST_WAIT = 2500

export type Player = {
  /** Plays a film from its start. It holds its last picture until the next call. */
  play: (index: number) => void
  pause: () => void
  stop: () => void
}

/** One canvas that plays all the films. Rejects when 3D is not possible; `onBroken` is called when it stops working later. */
export async function createPlayer(stage: HTMLElement, still: boolean, onBroken: () => void): Promise<Player> {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  const kit = await createKit().catch((error) => {
    renderer.dispose()
    throw error
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const canvas = renderer.domElement
  canvas.style.cssText = `position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity ${FADE}ms;mask-image:linear-gradient(90deg,transparent,#000 10%,#000 95%,transparent)`
  stage.append(canvas)

  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.1, 30)
  const floor = new Mesh(new PlaneGeometry(16, 16), new ShadowMaterial({ opacity: 0.45 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor, new HemisphereLight('#fff1de', '#6b4a33', 1.7))
  const sun = new DirectionalLight('#fff0da', 3)
  sun.position.set(1.7, 5, 3.1)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -2.3, right: 2.3, top: 2.3, bottom: -2.3, near: 1, far: 11 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.012
  sun.shadow.radius = 4
  scene.add(sun)

  const films: (Film | undefined)[] = []
  let current: Film | undefined
  let clock = 0
  let last = 0
  let frame = 0
  let swap: number | undefined
  let playing = false
  let visible = true
  let speed = 1
  const target = new Vector3()

  const show = () => {
    if (!current) return
    const shot = current.pose(still ? 60 : clock * speed)
    const angle = shot.angle + (still ? 0 : Math.sin(clock * 0.35) * 0.05)
    // Narrow screens need more distance to fit the furniture.
    const distance = shot.distance * Math.max(1, 1.18 / camera.aspect)
    target.set(shot.x, shot.y, shot.z)
    camera.position.set(shot.x + Math.sin(angle) * distance, shot.y + distance * 0.34, shot.z + Math.cos(angle) * distance)
    camera.lookAt(target)
    renderer.render(scene, camera)
  }
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    // Real time, so slow phones drop frames instead of falling behind the slideshow.
    clock += Math.min(now - last, 500) / 1000
    last = now
    show()
  }
  const update = () => {
    cancelAnimationFrame(frame)
    if (!playing || !visible || document.hidden) return
    if (still) return show()
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const start = (index: number) => {
    if (current) scene.remove(current.group)
    const film = FILMS[index]
    speed = film.speed
    current = films[index] ??= makers[film.id](kit)
    scene.add(current.group)
    clock = 0
    playing = true
    show()
    canvas.style.opacity = '1'
    update()
  }
  const pause = () => {
    window.clearTimeout(swap)
    playing = false
    update()
  }
  const play = (index: number) => {
    window.clearTimeout(swap)
    if (!current) return start(index)
    canvas.style.opacity = '0'
    swap = window.setTimeout(() => {
      try {
        start(index)
      } catch {
        onBroken()
      }
    }, FADE)
  }

  // The graphics chip prepares the first film while the page stays quick.
  const first = (films[0] = makers[FILMS[0].id](kit))
  scene.add(first.group)
  await renderer.compileAsync(scene, camera)
  scene.remove(first.group)

  const sizes = new ResizeObserver(() => {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false)
    camera.aspect = stage.clientWidth / Math.max(1, stage.clientHeight)
    camera.updateProjectionMatrix()
    show()
  })
  sizes.observe(stage)
  // Only draw while it can be seen.
  const seen = new IntersectionObserver((entries) => {
    // The last entry is the newest: fast scrolling can deliver several at once.
    visible = entries[entries.length - 1].isIntersecting
    update()
  })
  seen.observe(stage)
  document.addEventListener('visibilitychange', update)
  // Phones take 3D away when they need memory. Without it the canvas would stay empty.
  let lost: number | undefined
  const onLost = () => {
    lost = window.setTimeout(onBroken, LOST_WAIT)
  }
  const onRestored = () => {
    window.clearTimeout(lost)
    update()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)

  const stop = () => {
    pause()
    window.clearTimeout(lost)
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onRestored)
    sizes.disconnect()
    seen.disconnect()
    document.removeEventListener('visibilitychange', update)
    for (const root of [scene, ...films.map((film) => film?.group)]) {
      root?.traverse((item) => item instanceof Mesh && item.geometry.dispose())
    }
    for (const material of Object.values(kit)) {
      if (!(material instanceof Material)) continue
      if (material instanceof MeshStandardMaterial) {
        material.map?.dispose()
        material.emissiveMap?.dispose()
      }
      material.dispose()
    }
    renderer.dispose()
    canvas.remove()
  }
  return { play, pause, stop }
}
