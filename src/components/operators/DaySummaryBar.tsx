import { useMemo } from "react";
import type { Order } from "../../types/order";
import { formatCOP } from "../../lib/format";

interface DaySummaryBarProps {
  todayOrders: Order[];
}

function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}:${seconds.toString().padStart(2, "0")} min`;
}

function DaySummaryBar({ todayOrders }: DaySummaryBarProps) {
  const stats = useMemo(() => {
    let delivered = 0;
    let revenue = 0;
    let prepDurations: number[] = [];
    todayOrders.forEach((order) => {
      if (order.status === "delivered") {
        delivered += 1;
        if (order.paymentConfirmed) revenue += order.total;
        if (order.preparingAt && order.deliveredAt) {
          prepDurations.push(
            order.deliveredAt.getTime() - order.preparingAt.getTime()
          );
        }
      }
    });
    const avgPrepMs =
      prepDurations.length === 0
        ? 0
        : prepDurations.reduce((acc, v) => acc + v, 0) / prepDurations.length;
    return {
      total: todayOrders.length,
      delivered,
      revenue,
      avgPrepMs,
    };
  }, [todayOrders]);

  return (
    <section className="grid grid-cols-2 gap-2 rounded-2xl bg-coffee-900/80 p-3 text-cream ring-1 ring-coffee-800 sm:grid-cols-4">
      <Metric label="Órdenes hoy" value={stats.total.toString()} />
      <Metric label="Entregadas" value={stats.delivered.toString()} />
      <Metric label="Tiempo prom." value={formatDuration(stats.avgPrepMs)} />
      <Metric label="Facturado" value={formatCOP(stats.revenue)} />
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-coffee-950/40 p-3 ring-1 ring-coffee-800">
      <p className="text-[10px] uppercase tracking-wide text-coffee-100/70">
        {label}
      </p>
      <p className="font-display text-xl font-semibold text-cream">{value}</p>
    </div>
  );
}

export default DaySummaryBar;
