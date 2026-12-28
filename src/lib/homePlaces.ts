import type { Product } from '../data/types'

/** Pieces on the home page. Always the same number, so its design stays as it is; all the others are in the Showroom. */
export const HOME_PLACES = 5

/** Rooms on the TV of the home page: the first ones in the shop's order. The others are in the Showroom. */
export const HOME_ROOMS = 4

/** The pieces the shop chose. When there are fewer than places, the newest others fill them. The server does the same (ON_HOME in worker/homePlaces.ts). */
export function homePieces(products: Product[]) {
  const chosen = products.filter((product) => product.featured).sort((one, two) => (one.homePlace ?? 0) - (two.homePlace ?? 0))
  return [...chosen, ...products.filter((product) => !product.featured)].slice(0, HOME_PLACES)
}
