import type { Product } from "../types/product";
import { formatCOP } from "../lib/format";

interface ProductCardProps {
  product: Product;
  quantityInCart: number;
  onAdd: (product: Product) => void;
}

function ProductCard({ product, quantityInCart, onAdd }: ProductCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-coffee-200/60 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-coffee-100 to-coffee-200 text-7xl">
        <span aria-hidden>{product.emoji}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-coffee-900">
            {product.name}
          </h3>
          {quantityInCart > 0 && (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-coffee-700 px-2 text-xs font-semibold text-white">
              {quantityInCart}
            </span>
          )}
        </div>
        <p className="flex-1 text-sm leading-relaxed text-coffee-700/80">
          {product.description}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-semibold text-coffee-800">
            {formatCOP(product.price)}
          </span>
          <button
            type="button"
            onClick={() => onAdd(product)}
            className="inline-flex items-center gap-1 rounded-full bg-coffee-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-coffee-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-coffee-500 focus-visible:ring-offset-2"
            aria-label={`Agregar ${product.name} al carrito`}
          >
            <span aria-hidden>+</span>
            Agregar
          </button>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
