import type { Product } from '../data/types'

/** What the piece costs now, with the offer taken off. Undefined when the shop has not set a price. */
export const priceNow = ({ priceBirr, offer }: Pick<Product, 'priceBirr' | 'offer'>) =>
  priceBirr && offer ? Math.round(priceBirr * (1 - offer.percent / 100)) : priceBirr
