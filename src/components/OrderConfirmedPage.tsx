import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";
import { markOrderPaid } from "../lib/orders";
import type { Order } from "../types/order";
import { formatCOP } from "../lib/format";

interface OrderConfirmedPageProps {
  orderId: string | null;
  status: string | null;
  onClearCart: () => void;
}

function mapDoc(id: string, data: Record<string, unknown>): Order {
  // Reuse a minimal mapper here to avoid importing internal mapper.
  const tsToDate = (v: unknown): Date | null => {
    if (v && typeof v === "object" && "toDate" in (v as Record<string, unknown>)) {
      try {
        return (v as { toDate: () => Date }).toDate();
      } catch {
        return null;
      }
    }
    return null;
  };
  const rawItems = Array.isArray(data.items) ? data.items : [];
  return {
    id,
    orderNumber: (data.orderNumber as string) ?? "",
    customerName: (data.customerName as string) ?? "",
    items: rawItems.map((raw) => {
      const item = raw as Record<string, unknown>;
      return {
        productId: (item.productId as string) ?? "",
        name: (item.name as string) ?? "",
        emoji: (item.emoji as string) ?? "",
        price: typeof item.price === "number" ? item.price : 0,
        quantity: typeof item.quantity === "number" ? item.quantity : 0,
      };
    }),
    subtotal:
      typeof data.subtotal === "number"
        ? data.subtotal
        : typeof data.total === "number"
          ? data.total
          : 0,
    shippingCost: typeof data.shippingCost === "number" ? data.shippingCost : 0,
    tax: typeof data.tax === "number" ? data.tax : 0,
    total: typeof data.total === "number" ? data.total : 0,
    status:
      data.status === "preparing" || data.status === "delivered"
        ? (data.status as Order["status"])
        : "pending",
    paymentProvider: (data.paymentProvider as string) ?? "",
    paymentReference: (data.paymentReference as string) ?? "",
    payment: {
      provider:
        ((data.payment as Record<string, unknown> | undefined)?.provider as string) ??
        ((data.paymentProvider as string) ?? "manual"),
      referenceCode:
        ((data.payment as Record<string, unknown> | undefined)
          ?.referenceCode as string) ??
        ((data.paymentReference as string) ?? id),
      transactionId:
        ((data.payment as Record<string, unknown> | undefined)
          ?.transactionId as string) ?? null,
      method:
        ((data.payment as Record<string, unknown> | undefined)?.method as string) ??
        null,
      status:
        (((data.payment as Record<string, unknown> | undefined)
          ?.status as string) as
          | "initiated"
          | "pending"
          | "approved"
          | "rejected") ?? "initiated",
    },
    paymentConfirmed: Boolean(data.paymentConfirmed),
    operatorNote: (data.operatorNote as string) ?? "",
    createdAt: tsToDate(data.createdAt),
    updatedAt: tsToDate(data.updatedAt),
    preparingAt: tsToDate(data.preparingAt),
    deliveredAt: tsToDate(data.deliveredAt),
  };
}

function OrderConfirmedPage({
  orderId,
  status,
  onClearCart,
}: OrderConfirmedPageProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(orderId));
  const [error, setError] = useState<string | null>(null);
  const approved = status === "approved";

  // Vaciamos el carrito al aterrizar en esta página, sin importar el status.
  useEffect(() => {
    onClearCart();
  }, [onClearCart]);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      doc(db, "orders", orderId),
      (snap) => {
        if (!snap.exists()) {
          setError("No encontramos tu pedido. Si pagaste, contacta al barista.");
          setLoading(false);
          return;
        }
        setOrder(mapDoc(snap.id, snap.data() as Record<string, unknown>));
        setLoading(false);
      },
      (err) => {
        setError(err.message ?? "Error cargando el pedido.");
        setLoading(false);
      }
    );
    return unsub;
  }, [orderId]);

  // Marcamos como pagado cuando el status del retorno sea "approved".
  // Riesgo conocido (MVP, plan Spark): cualquiera con el orderId podría
  // marcarla pagada. Cuando se suba a Blaze sustituir por webhook firmado.
  useEffect(() => {
    if (!orderId || !approved) return;
    if (!order) return;
    if (order.paymentConfirmed) return;
    void markOrderPaid(orderId, "manual", orderId).catch(() => undefined);
  }, [orderId, approved, order]);

  return (
    <div className="min-h-screen bg-cream text-espresso">
      <header className="border-b border-coffee-200/70 bg-cream/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#top" className="flex items-center gap-2">
            <span className="text-3xl" aria-hidden>
              ☕
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-lg font-semibold text-coffee-900">
                Ay Ombe Coffee
              </span>
              <span className="text-xs text-coffee-700/70">
                Confirmación del pedido
              </span>
            </div>
          </a>
          <a
            href="#menu"
            className="rounded-full border border-coffee-300 bg-white/60 px-4 py-2 text-xs font-semibold text-coffee-800 transition hover:bg-white"
          >
            Volver al menú
          </a>
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 sm:px-6">
        {loading && (
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-coffee-200">
            <p className="font-display text-xl text-coffee-900">
              Cargando tu pedido…
            </p>
          </div>
        )}

        {!loading && !orderId && (
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-coffee-200">
            <p className="font-display text-2xl text-coffee-900">
              No hay pedido para mostrar
            </p>
            <p className="mt-2 text-sm text-coffee-700/80">
              Si acabas de pagar y llegaste aquí por error, vuelve al menú y
              contacta al barista con tu comprobante.
            </p>
            <a
              href="#menu"
              className="mt-6 inline-flex rounded-full bg-coffee-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
            >
              Ir al menú
            </a>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-3xl bg-red-50 p-8 text-center shadow-sm ring-1 ring-red-200">
            <p className="font-display text-xl text-red-800">{error}</p>
            <a
              href="#menu"
              className="mt-6 inline-flex rounded-full bg-coffee-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
            >
              Volver al menú
            </a>
          </div>
        )}

        {!loading && order && (
          <>
            <section
              className={`rounded-3xl p-8 text-center shadow-sm ring-1 ${
                approved
                  ? "bg-green-50 ring-green-200"
                  : "bg-amber-50 ring-amber-200"
              }`}
            >
              <p className="text-4xl" aria-hidden>
                {approved ? "✅" : "⏳"}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-coffee-900">
                {approved
                  ? "¡Pago confirmado!"
                  : "Pedido recibido, pago pendiente"}
              </h1>
              <p className="mt-2 text-sm text-coffee-800/80">
                {approved
                  ? "Tu pedido ya está en la barra. El barista lo verá en tiempo real."
                  : "Si tu pago fue aprobado, dale unos segundos. Si no, vuelve al menú e inténtalo de nuevo."}
              </p>
              <p className="mt-4 inline-flex rounded-full bg-white px-4 py-1 font-display text-lg font-semibold text-coffee-900 ring-1 ring-coffee-200">
                {order.orderNumber}
              </p>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-coffee-200 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-coffee-700/70">
                    A nombre de
                  </p>
                  <p className="font-display text-lg font-semibold text-coffee-900">
                    {order.customerName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-coffee-700/70">
                    Estado
                  </p>
                  <p className="font-display text-lg font-semibold text-coffee-900">
                    {order.status === "delivered"
                      ? "Entregado"
                      : order.status === "preparing"
                        ? "En preparación"
                        : "Pendiente"}
                  </p>
                </div>
              </div>

              <ul className="mt-6 flex flex-col divide-y divide-coffee-100">
                {order.items.map((item) => (
                  <li
                    key={item.productId}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span aria-hidden>{item.emoji}</span>
                      <span className="font-medium text-coffee-900">
                        {item.name}
                      </span>
                      <span className="text-coffee-700/70">
                        x{item.quantity}
                      </span>
                    </div>
                    <span className="font-medium text-coffee-800">
                      {formatCOP(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between border-t border-coffee-100 pt-4">
                <div className="w-full space-y-1 text-sm">
                  <div className="flex items-center justify-between text-coffee-700/80">
                    <span>Subtotal</span>
                    <span>{formatCOP(order.subtotal ?? order.total)}</span>
                  </div>
                  <div className="flex items-center justify-between text-coffee-700/80">
                    <span>Envío</span>
                    <span>{formatCOP(order.shippingCost ?? 0)}</span>
                  </div>
                  <div className="flex items-center justify-between text-coffee-700/80">
                    <span>Impuestos</span>
                    <span>{formatCOP(order.tax ?? 0)}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-coffee-100 pt-2">
                    <span className="font-medium text-coffee-800">Total</span>
                    <span className="font-display text-2xl font-semibold text-coffee-900">
                      {formatCOP(order.total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-coffee-50 px-4 py-3 text-xs text-coffee-800">
                <p>
                  Pago:{" "}
                  <span className="font-semibold">
                    {order.payment?.status === "approved"
                      ? "Aprobado"
                      : order.payment?.status === "pending"
                        ? "Pendiente"
                        : order.payment?.status === "rejected"
                          ? "Rechazado"
                          : "Iniciado"}
                  </span>{" "}
                  · Referencia:{" "}
                  <span className="font-semibold">
                    {order.payment?.referenceCode ?? order.paymentReference}
                  </span>
                </p>
              </div>
            </section>

            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <a
                href="#menu"
                className="rounded-full bg-coffee-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
              >
                Ver menú
              </a>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default OrderConfirmedPage;
