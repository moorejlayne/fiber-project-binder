import { Fiber } from '../../../enums/fiber'
import type { LibraryYarn } from '../api/libraryQueries'

/** The brands used most. */
const firstBrands = ['Maurice Brassard', 'UKI Supreme']
/** Brands used least. So are brands that only have wool. */
const lastBrands = ['Euroflax']

/** The brands of the catalog, in the order to show them. Otherwise, they stay in the order they come. */
export const listBrands = (catalog: LibraryYarn[]) => {
  const brands = [...new Set(catalog.map(({ brand }) => brand))]
  const brandsWithoutWoolOnly = new Set(
    catalog.filter(({ fiber }) => fiber !== Fiber.wool).map(({ brand }) => brand),
  )
  const isLast = (brand: string) => lastBrands.includes(brand) || !brandsWithoutWoolOnly.has(brand)
  return [
    ...firstBrands.filter((brand) => brands.includes(brand)),
    ...brands.filter((brand) => !firstBrands.includes(brand) && !isLast(brand)),
    ...brands.filter((brand) => !firstBrands.includes(brand) && isLast(brand)),
  ]
}
