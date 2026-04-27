import { useEffect, useMemo, useRef, useState } from "react";
import { useOrdersByStatus, useTodayOrders } from "../../hooks/useOrders";
import type { Order } from "../../types/order";
import { playDing } from "../../lib/sound";
import OrderCard from "./OrderCard";
import DaySummaryBar from "./DaySummaryBar";

type ColumnId = "pending" | "preparing" | "delivered";

interface ColumnDef {
  id: ColumnId;
  title: string;
  emoji: string;
}

const COLUMNS: ColumnDef[] = [
  { id: "pending", title: "Pendientes", emoji: "🕓" },
  { id: "preparing", title: "En preparación", emoji: "🔥" },
  { id: "delivered", title: "Entregadas hoy", emoji: "✅" },
];

function startOfTodayMs(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function OrderBoard() {
  const { orders: pending } = useOrdersByStatus("pending", {
    paymentConfirmedOnly: true,
  });
  const { orders: preparing } = useOrdersByStatus("preparing");
  const { orders: deliveredAll } = useOrdersByStatus("delivered");
  const { orders: todayOrders } = useTodayOrders();

  const deliveredToday = useMemo(() => {
    const start = startOfTodayMs();
    return deliveredAll.filter(
      (o) =>
        (o.deliveredAt && o.deliveredAt.getTime() >= start) ||
        (o.createdAt && o.createdAt.getTime() >= start)
    );
  }, [deliveredAll]);

  const [activeTab, setActiveTab] = useState<ColumnId>("pending");
  const [nowMs, setNowMs] = useState<number>(Date.now());

  // Reloj que dispara re-render cada segundo para los timers en vivo.
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Alarma sonora cuando llegan nuevas órdenes pending pagadas.
  // Ignoramos el primer snapshot (initial load) usando una bandera.
  const knownPendingIdsRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const incomingIds = new Set(pending.map((o) => o.id));
    const known = knownPendingIdsRef.current;
    if (known === null) {
      // Primera vez: registramos sin sonar.
      knownPendingIdsRef.current = incomingIds;
      return;
    }
    let hasNew = false;
    for (const id of incomingIds) {
      if (!known.has(id)) {
        hasNew = true;
        break;
      }
    }
    knownPendingIdsRef.current = incomingIds;
    if (hasNew) playDing();
  }, [pending]);

  const ordersByColumn: Record<ColumnId, Order[]> = {
    pending,
    preparing,
    delivered: deliveredToday,
  };

  return (
    <div className="flex flex-col gap-4">
      <DaySummaryBar todayOrders={todayOrders} />

      <nav
        className="flex gap-2 overflow-x-auto rounded-full bg-coffee-900/80 p-1 ring-1 ring-coffee-800 lg:hidden"
        aria-label="Columnas de órdenes"
      >
        {COLUMNS.map((col) => {
          const isActive = col.id === activeTab;
          const count = ordersByColumn[col.id].length;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setActiveTab(col.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-amber-400 text-coffee-950 shadow"
                  : "text-coffee-100 hover:bg-coffee-800"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              <span aria-hidden>{col.emoji}</span>
              <span>{col.title}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${
                  isActive ? "bg-coffee-950/30" : "bg-coffee-800/80"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      <section className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const orders = ordersByColumn[col.id];
          const isActive = col.id === activeTab;
          return (
            <div
              key={col.id}
              className={`flex-col rounded-2xl bg-coffee-900/40 p-3 ring-1 ring-coffee-800 ${
                isActive ? "flex" : "hidden lg:flex"
              }`}
            >
              <header className="mb-3 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span aria-hidden>{col.emoji}</span>
                  <h2 className="font-display text-lg font-semibold text-cream">
                    {col.title}
                  </h2>
                </div>
                <span className="rounded-full bg-coffee-800 px-2 py-0.5 text-xs font-semibold text-cream">
                  {orders.length}
                </span>
              </header>
              <div className="flex flex-col gap-3">
                {orders.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-coffee-700 bg-coffee-900/30 p-4 text-center text-xs text-coffee-100/60">
                    Sin órdenes en este estado.
                  </p>
                ) : (
                  orders.map((order) => (
                    <OrderCard key={order.id} order={order} nowMs={nowMs} />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default OrderBoard;
