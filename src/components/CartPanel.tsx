import type { CartItem } from "../types/product";
import { formatCOP } from "../lib/format";

interface CartPanelProps {
  open: boolean;
  items: CartItem[];
  total: number;
  onClose: () => void;
  onIncrease: (productId: string) => void;
  onDecrease: (productId: string) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

function CartPanel({
  open,
  items,
  total,
  onClose,
  onIncrease,
  onDecrease,
  onRemove,
  onClear,
  onCheckout,
}: CartPanelProps) {
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-espresso/40 backdrop-blur-sm transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Carrito de compras"
        aria-hidden={!open}
      >
        <header className="flex items-center justify-between border-b border-coffee-200 px-6 py-4">
          <h2 className="font-display text-2xl font-semibold text-coffee-900">
            Tu pedido
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-coffee-700 transition hover:bg-coffee-100"
            aria-label="Cerrar carrito"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-coffee-700/70">
              <span className="text-5xl" aria-hidden>
                🛒
              </span>
              <p className="font-medium">Tu carrito está vacío</p>
              <p className="text-sm">Agrega productos del menú para empezar.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {items.map((item) => (
                <li
                  key={item.product.id}
                  className="flex gap-3 rounded-xl border border-coffee-200/60 bg-white p-3"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-coffee-100 text-3xl">
                    <span aria-hidden>{item.product.emoji}</span>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-coffee-900">
                        {item.product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemove(item.product.id)}
                        className="text-xs text-coffee-700/70 transition hover:text-red-600"
                        aria-label={`Eliminar ${item.product.name}`}
                      >
                        Eliminar
                      </button>
                    </div>
                    <span className="text-sm text-coffee-700/80">
                      {formatCOP(item.product.price)}
                    </span>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-coffee-200">
                        <button
                          type="button"
                          onClick={() => onDecrease(item.product.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-coffee-700 transition hover:bg-coffee-100"
                          aria-label={`Disminuir ${item.product.name}`}
                        >
                          −
                        </button>
                        <span className="min-w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrease(item.product.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-coffee-700 transition hover:bg-coffee-100"
                          aria-label={`Aumentar ${item.product.name}`}
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-coffee-900">
                        {formatCOP(item.product.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="border-t border-coffee-200 bg-white px-6 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-coffee-700/80">Total</span>
            <span className="font-display text-2xl font-semibold text-coffee-900">
              {formatCOP(total)}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onCheckout}
              disabled={items.length === 0}
              className="w-full rounded-full bg-coffee-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800 disabled:cursor-not-allowed disabled:bg-coffee-300"
            >
              Pagar pedido
            </button>
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="w-full rounded-full px-5 py-2 text-xs font-medium text-coffee-700/80 transition hover:text-coffee-900"
              >
                Vaciar carrito
              </button>
            )}
          </div>
        </footer>
      </aside>
    </>
  );
}

export default CartPanel;
