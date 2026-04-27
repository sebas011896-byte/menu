import { useEffect, useState } from "react";
import type { Order } from "../../types/order";
import { setOperatorNote, setOrderStatus } from "../../lib/orders";
import { formatCOP } from "../../lib/format";

interface OrderCardProps {
  order: Order;
  nowMs: number;
}

function formatElapsed(fromMs: number | null, nowMs: number): string {
  if (!fromMs) return "—";
  const diff = Math.max(0, Math.floor((nowMs - fromMs) / 1000));
  const minutes = Math.floor(diff / 60);
  const seconds = diff % 60;
  if (minutes < 60) {
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  return `${hours}h ${remMin}m`;
}

function formatTimeAgo(fromMs: number | null, nowMs: number): string {
  if (!fromMs) return "—";
  const diff = Math.max(0, Math.floor((nowMs - fromMs) / 60000));
  if (diff <= 0) return "ahora";
  if (diff === 1) return "hace 1 min";
  if (diff < 60) return `hace ${diff} min`;
  const hours = Math.floor(diff / 60);
  const remMin = diff % 60;
  if (remMin === 0) return `hace ${hours} h`;
  return `hace ${hours} h ${remMin} min`;
}

function OrderCard({ order, nowMs }: OrderCardProps) {
  const [note, setNote] = useState(order.operatorNote);
  const [savingNote, setSavingNote] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setNote(order.operatorNote);
  }, [order.operatorNote, order.id]);

  const handleAction = async (next: Order["status"]) => {
    setActionError(null);
    setActionLoading(true);
    try {
      await setOrderStatus(order.id, next);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al actualizar la orden."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveNote = async () => {
    setSavingNote(true);
    setActionError(null);
    try {
      await setOperatorNote(order.id, note);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al guardar la nota."
      );
    } finally {
      setSavingNote(false);
    }
  };

  const createdMs = order.createdAt ? order.createdAt.getTime() : null;
  const preparingMs = order.preparingAt ? order.preparingAt.getTime() : null;

  const statusBadge =
    order.status === "delivered"
      ? { label: "Entregado", className: "bg-emerald-500/20 text-emerald-200" }
      : order.status === "preparing"
        ? { label: "En preparación", className: "bg-amber-400/30 text-amber-100" }
        : { label: "Pendiente", className: "bg-rose-500/30 text-rose-100" };

  return (
    <article className="flex flex-col gap-3 rounded-2xl bg-coffee-900 p-4 text-cream shadow-lg ring-1 ring-coffee-800">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl font-bold tracking-wide">
            {order.orderNumber}
          </p>
          <p className="text-sm text-coffee-100/80">{order.customerName}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusBadge.className}`}
        >
          {statusBadge.label}
        </span>
      </header>

      <ul className="flex flex-col divide-y divide-coffee-800 text-sm">
        {order.items.map((item) => (
          <li
            key={`${order.id}-${item.productId}`}
            className="flex items-center justify-between gap-2 py-1.5"
          >
            <span className="flex items-center gap-2">
              <span aria-hidden>{item.emoji || "•"}</span>
              <span className="font-medium">{item.name}</span>
              <span className="text-coffee-100/70">x{item.quantity}</span>
            </span>
            <span className="text-coffee-100/80">
              {formatCOP(item.price * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t border-coffee-800 pt-2 text-sm">
        <span className="text-coffee-100/70">Total</span>
        <span className="font-display text-xl font-semibold">
          {formatCOP(order.total)}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs text-coffee-100/70">
        <div>
          <dt className="uppercase tracking-wide">Recibido</dt>
          <dd className="font-medium text-coffee-100">
            {formatTimeAgo(createdMs, nowMs)}
          </dd>
        </div>
        {order.status === "preparing" && preparingMs && (
          <div className="text-right">
            <dt className="uppercase tracking-wide">En preparación</dt>
            <dd className="font-display text-base font-semibold text-amber-200">
              {formatElapsed(preparingMs, nowMs)}
            </dd>
          </div>
        )}
        {order.status === "delivered" && order.deliveredAt && (
          <div className="text-right">
            <dt className="uppercase tracking-wide">Entregado</dt>
            <dd className="font-medium text-coffee-100">
              {formatTimeAgo(order.deliveredAt.getTime(), nowMs)}
            </dd>
          </div>
        )}
      </dl>

      {order.status === "preparing" && (
        <div className="flex flex-col gap-2 rounded-xl bg-coffee-950/60 p-3 ring-1 ring-coffee-800">
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-coffee-100/70">Nota del operador</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              maxLength={200}
              placeholder="Ej: sin azúcar, esperar mesa 4…"
              className="rounded-lg border border-coffee-800 bg-coffee-900 px-2 py-1 text-cream outline-none ring-amber-400 focus:ring-2"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                void handleSaveNote();
              }}
              disabled={savingNote || note === order.operatorNote}
              className="rounded-full bg-coffee-700 px-3 py-1 text-xs font-medium text-cream transition hover:bg-coffee-600 disabled:opacity-60"
            >
              {savingNote ? "Guardando…" : "Guardar nota"}
            </button>
          </div>
        </div>
      )}

      {order.status === "delivered" && order.operatorNote && (
        <p className="rounded-xl bg-coffee-950/60 px-3 py-2 text-xs text-coffee-100/80 ring-1 ring-coffee-800">
          Nota: {order.operatorNote}
        </p>
      )}

      {actionError && (
        <p className="rounded-lg bg-red-500/20 px-3 py-2 text-xs text-red-100">
          {actionError}
        </p>
      )}

      <footer>
        {order.status === "pending" && (
          <button
            type="button"
            onClick={() => {
              void handleAction("preparing");
            }}
            disabled={actionLoading}
            className="w-full rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-coffee-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            {actionLoading ? "Actualizando…" : "Iniciar preparación"}
          </button>
        )}
        {order.status === "preparing" && (
          <button
            type="button"
            onClick={() => {
              void handleAction("delivered");
            }}
            disabled={actionLoading}
            className="w-full rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-cream transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {actionLoading ? "Actualizando…" : "Marcar como entregado"}
          </button>
        )}
        {order.status === "delivered" && (
          <p className="rounded-full bg-coffee-800/60 px-4 py-2 text-center text-xs text-coffee-100/70">
            Listo. Buen provecho ☕
          </p>
        )}
      </footer>
    </article>
  );
}

export default OrderCard;
