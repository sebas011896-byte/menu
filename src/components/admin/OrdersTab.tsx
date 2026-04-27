import { useMemo, useState } from "react";
import { useAllOrders } from "../../hooks/useOrders";
import type { Order, OrderStatus } from "../../types/order";
import { formatCOP } from "../../lib/format";

type StatusFilter = "all" | OrderStatus;
type DateFilter = "today" | "week" | "all";

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pendiente",
  preparing: "En preparación",
  delivered: "Entregada",
};

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-rose-100 text-rose-800",
  preparing: "bg-amber-100 text-amber-800",
  delivered: "bg-emerald-100 text-emerald-800",
};

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  // Lunes como inicio de semana (ISO).
  const day = d.getDay() || 7;
  if (day !== 1) d.setDate(d.getDate() - (day - 1));
  return d;
}

function formatDateTime(date: Date | null): string {
  if (!date) return "—";
  return date.toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function orderReferenceDate(order: Order): Date | null {
  return (
    order.createdAt ??
    order.updatedAt ??
    order.preparingAt ??
    order.deliveredAt ??
    null
  );
}

function OrdersTab() {
  const { orders, loading } = useAllOrders();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [paidOnly, setPaidOnly] = useState(false);

  const filtered = useMemo(() => {
    let list = orders;
    if (statusFilter !== "all") {
      list = list.filter((o) => o.status === statusFilter);
    }
    if (paidOnly) {
      list = list.filter((o) => o.paymentConfirmed);
    }
    if (dateFilter !== "all") {
      const reference =
        dateFilter === "today"
          ? startOfDay(new Date())
          : startOfWeek(new Date());
      list = list.filter(
        (o) => {
          const d = orderReferenceDate(o);
          return d ? d.getTime() >= reference.getTime() : false;
        }
      );
    }
    return list;
  }, [orders, statusFilter, paidOnly, dateFilter]);

  const totals = useMemo(() => {
    let revenue = 0;
    filtered.forEach((o) => {
      if (o.paymentConfirmed) revenue += o.total;
    });
    return { count: filtered.length, revenue };
  }, [filtered]);

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-coffee-200 sm:p-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-coffee-900">
            Órdenes
          </h2>
          <p className="mt-1 text-sm text-coffee-700/80">
            Historial completo de pedidos. Para cambiar el estado, ve al panel
            de operadores.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-coffee-700/80">
          <span className="rounded-full bg-coffee-100 px-3 py-1 font-medium text-coffee-800">
            {totals.count} órdenes
          </span>
          <span className="rounded-full bg-coffee-100 px-3 py-1 font-medium text-coffee-800">
            {formatCOP(totals.revenue)} facturado
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Filter
          label="Estado"
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as StatusFilter)}
          options={[
            { value: "all", label: "Todas" },
            { value: "pending", label: "Pendientes" },
            { value: "preparing", label: "En preparación" },
            { value: "delivered", label: "Entregadas" },
          ]}
        />
        <Filter
          label="Periodo"
          value={dateFilter}
          onChange={(v) => setDateFilter(v as DateFilter)}
          options={[
            { value: "today", label: "Hoy" },
            { value: "week", label: "Esta semana" },
            { value: "all", label: "Todas" },
          ]}
        />
        <label className="flex items-center gap-2 self-end text-sm text-coffee-800">
          <input
            type="checkbox"
            checked={paidOnly}
            onChange={(event) => setPaidOnly(event.target.checked)}
            className="h-4 w-4 rounded border-coffee-300"
          />
          Solo pagadas
        </label>
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl ring-1 ring-coffee-200">
        <table className="min-w-full divide-y divide-coffee-200 text-sm">
          <thead className="bg-coffee-50 text-xs uppercase tracking-wide text-coffee-700/80">
            <tr>
              <th className="px-3 py-2 text-left">#</th>
              <th className="px-3 py-2 text-left">Cliente</th>
              <th className="px-3 py-2 text-left">Items</th>
              <th className="px-3 py-2 text-right">Subtotal</th>
              <th className="px-3 py-2 text-right">Envío</th>
              <th className="px-3 py-2 text-right">Impuestos</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-left">Estado</th>
              <th className="px-3 py-2 text-left">Pago</th>
              <th className="px-3 py-2 text-left">Creada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-coffee-100 bg-white">
            {loading && (
              <tr>
                <td
                  colSpan={10}
                  className="px-3 py-6 text-center text-coffee-700/70"
                >
                  Cargando órdenes…
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={10}
                  className="px-3 py-6 text-center text-coffee-700/70"
                >
                  No hay órdenes para los filtros seleccionados.
                </td>
              </tr>
            )}
            {filtered.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function OrderRow({ order }: { order: Order }) {
  const totalQty = order.items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = order.subtotal ?? order.total;
  const shipping = order.shippingCost ?? 0;
  const tax = order.tax ?? 0;
  const paymentStatus =
    order.payment?.status === "approved"
      ? "Aprobado"
      : order.payment?.status === "pending"
        ? "Pendiente"
        : order.payment?.status === "rejected"
          ? "Rechazado"
          : "Iniciado";
  return (
    <tr>
      <td className="px-3 py-2 font-display font-semibold text-coffee-900">
        {order.orderNumber}
      </td>
      <td className="px-3 py-2 text-coffee-800">{order.customerName}</td>
      <td className="px-3 py-2 text-coffee-700/80">
        {totalQty} {totalQty === 1 ? "ítem" : "ítems"}
        <span className="ml-1 text-xs text-coffee-700/60">
          (
          {order.items
            .slice(0, 3)
            .map((i) => `${i.emoji || "•"}${i.quantity}`)
            .join(" ")}
          {order.items.length > 3 ? "…" : ""}
          )
        </span>
      </td>
      <td className="px-3 py-2 text-right font-semibold text-coffee-900">
        {formatCOP(subtotal)}
      </td>
      <td className="px-3 py-2 text-right text-coffee-700/80">
        {formatCOP(shipping)}
      </td>
      <td className="px-3 py-2 text-right text-coffee-700/80">
        {formatCOP(tax)}
      </td>
      <td className="px-3 py-2 text-right font-semibold text-coffee-900">
        {formatCOP(order.total)}
      </td>
      <td className="px-3 py-2">
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            STATUS_BADGE[order.status]
          }`}
        >
          {STATUS_LABEL[order.status]}
        </span>
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-col">
          <span
            className={`text-xs font-medium ${
              order.paymentConfirmed ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {paymentStatus}
          </span>
          <span className="text-[11px] text-coffee-700/60">
            {order.payment?.provider ?? order.paymentProvider}
          </span>
        </div>
      </td>
      <td className="px-3 py-2 text-coffee-700/80">
        {formatDateTime(order.createdAt)}
      </td>
    </tr>
  );
}

interface FilterProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}

function Filter<T extends string>({
  label,
  value,
  onChange,
  options,
}: FilterProps<T>) {
  return (
    <label className="flex flex-col gap-1 text-xs text-coffee-700/80">
      <span className="uppercase tracking-wide">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="rounded-xl border border-coffee-200 bg-white px-3 py-2 text-sm text-coffee-900 outline-none ring-coffee-400 focus:ring-2"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default OrdersTab;
