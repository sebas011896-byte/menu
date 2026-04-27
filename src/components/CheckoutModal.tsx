import { useState } from "react";
import type { CartItem } from "../types/product";
import { formatCOP } from "../lib/format";
import { createOrder } from "../lib/orders";
import type { OrderItem } from "../types/order";

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  total: number;
  checkoutUrl: string;
  customerName: string;
  onClose: () => void;
  onConfirm: () => void;
}

function buildConfirmationUrl(orderId: string): string {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}#pedido-confirmado?orderId=${encodeURIComponent(
    orderId
  )}&status=approved`;
}

function appendQuery(url: string, params: Record<string, string>): string {
  try {
    const u = new URL(url);
    Object.entries(params).forEach(([key, value]) => {
      u.searchParams.set(key, value);
    });
    return u.toString();
  } catch {
    // Si el URL no es válido lo retornamos tal cual; la validación se hace antes.
    return url;
  }
}

function CheckoutModal({
  open,
  items,
  total,
  checkoutUrl,
  customerName,
  onClose,
  onConfirm,
}: CheckoutModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const canCheckout = items.length > 0 && total > 0 && !!checkoutUrl;

  const handleCheckout = async () => {
    setError(null);
    if (!checkoutUrl) {
      setError("Aún no se ha configurado el link de pago. Avisa al barista.");
      return;
    }
    if (!customerName.trim()) {
      setError("Falta el nombre o número de mesa.");
      return;
    }
    setSubmitting(true);
    try {
      const orderItems: OrderItem[] = items.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        emoji: item.product.emoji,
        price: item.product.price,
        quantity: item.quantity,
      }));
      const { id: orderId, orderNumber } = await createOrder({
        customerName: customerName.trim(),
        items: orderItems,
        total,
      });

      const confirmationUrl = buildConfirmationUrl(orderId);
      const finalUrl = appendQuery(checkoutUrl, {
        referenceCode: orderId,
        orderNumber,
        confirmationUrl,
      });

      // Limpiamos el carrito local antes de redirigir; el resumen post-pago
      // se reconstruye leyendo la orden desde Firestore.
      onConfirm();
      window.location.href = finalUrl;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No pudimos crear el pedido."
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-cream shadow-2xl">
        <header className="border-b border-coffee-200 px-6 py-4">
          <h2
            id="checkout-title"
            className="font-display text-2xl font-semibold text-coffee-900"
          >
            Resumen del pedido
          </h2>
          <p className="mt-1 text-sm text-coffee-700/80">
            Confirma tu pedido antes de continuar al pago seguro.
          </p>
          {customerName && (
            <p className="mt-2 text-xs text-coffee-700/80">
              Pedido a nombre de:{" "}
              <span className="font-semibold text-coffee-900">
                {customerName}
              </span>
            </p>
          )}
        </header>

        <div className="max-h-72 overflow-y-auto px-6 py-4">
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li
                key={item.product.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span aria-hidden>{item.product.emoji}</span>
                  <span className="font-medium text-coffee-900">
                    {item.product.name}
                  </span>
                  <span className="text-coffee-700/70">x{item.quantity}</span>
                </div>
                <span className="font-medium text-coffee-800">
                  {formatCOP(item.product.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between border-t border-coffee-200 bg-white px-6 py-4">
          <span className="text-sm text-coffee-700/80">Total a pagar</span>
          <span className="font-display text-2xl font-semibold text-coffee-900">
            {formatCOP(total)}
          </span>
        </div>

        {error && (
          <p className="border-t border-red-200 bg-red-50 px-6 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <footer className="flex flex-col gap-2 border-t border-coffee-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={() => {
              void handleCheckout();
            }}
            disabled={submitting || !canCheckout}
            className="w-full rounded-full bg-coffee-700 px-5 py-3 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Generando pedido…" : "Continuar al pago"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-full rounded-full px-5 py-2 text-sm font-medium text-coffee-700 transition hover:bg-coffee-100 disabled:opacity-60"
          >
            Volver al carrito
          </button>
        </footer>
      </div>
    </div>
  );
}

export default CheckoutModal;
