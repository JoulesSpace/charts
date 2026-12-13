/** Sample rows shared by the table demos. Nothing random: the server and the browser get the same rows. */
export type Product = {
  id: string
  name?: string
  category?: string
  status?: string
  price?: number
  stock?: number
  tags?: string[]
  launched?: string
  active?: boolean
}

export const categories = ["Audio", "Displays", "Keyboards", "Storage", "Cables"]
export const statuses = ["In stock", "Low stock", "Sold out"]
export const tags = ["New", "Sale", "Refurbished", "Bestseller"]

const models = ["Aero", "Nova", "Pulse", "Vertex", "Orbit", "Lumen"]
const kinds = ["Headphones", "Monitor", "Keyboard", "SSD", "USB-C Cable"]

export const products: Product[] = Array.from({ length: 48 }, (_, index) => {
  const kind = index % kinds.length
  const stock = (index * 37) % 140

  return {
    id: `product-${index + 1}`,
    name: `${models[index % models.length]} ${kinds[kind]} ${100 + ((index * 7) % 9) * 50}`,
    category: categories[kind],
    status: stock === 0 ? statuses[2] : stock < 20 ? statuses[1] : statuses[0],
    price: 19 + ((index * 53) % 60) * 10,
    stock,
    tags: [tags[index % tags.length], tags[(index * 3 + 1) % tags.length]].filter(
      (tag, position, all) => all.indexOf(tag) === position
    ),
    launched: `202${4 + (index % 3)}-${String((index % 12) + 1).padStart(2, "0")}-${String(((index * 5) % 27) + 1).padStart(2, "0")}`,
    active: stock > 0,
  }
})

export const toOptions = (values: string[]) =>
  values.map((value) => ({ label: value, value }))
