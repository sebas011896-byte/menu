import type { Category, Product } from "../types/product";

export const INITIAL_CATEGORIES: Category[] = [
  { id: "cafe", label: "Cafe" },
  { id: "bebidas", label: "Bebidas" },
  { id: "panaderia", label: "Panaderia" },
  { id: "postres", label: "Postres" },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: "espresso",
    name: "Espresso",
    description: "Shot puro de cafe de origen, intenso y aromatico.",
    price: 4500,
    categoryId: "cafe",
    emoji: "☕",
    active: true,
  },
  {
    id: "americano",
    name: "Americano",
    description: "Espresso suavizado con agua caliente, ideal para empezar el dia.",
    price: 5500,
    categoryId: "cafe",
    emoji: "☕",
    active: true,
  },
  {
    id: "capuccino",
    name: "Capuccino",
    description: "Espresso con leche vaporizada y espuma cremosa.",
    price: 7500,
    categoryId: "cafe",
    emoji: "☕",
    active: true,
  },
  {
    id: "cold-brew",
    name: "Cold Brew",
    description: "Cafe extraido en frio por 12 horas, suave y refrescante.",
    price: 9000,
    categoryId: "bebidas",
    emoji: "🧋",
    active: true,
  },
  {
    id: "croissant",
    name: "Croissant de Mantequilla",
    description: "Hojaldre artesanal recien horneado.",
    price: 5500,
    categoryId: "panaderia",
    emoji: "🥐",
    active: true,
  },
  {
    id: "cheesecake",
    name: "Cheesecake",
    description: "Porcion cremosa con topping de frutos rojos.",
    price: 9500,
    categoryId: "postres",
    emoji: "🍰",
    active: true,
  },
];
