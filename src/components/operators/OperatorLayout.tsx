import { useOrdersByStatus } from "../../hooks/useOrders";
import OrderBoard from "./OrderBoard";

interface OperatorLayoutProps {
  onLogout: () => Promise<void>;
}

function OperatorLayout({ onLogout }: OperatorLayoutProps) {
  const { orders: pending } = useOrdersByStatus("pending", {
    paymentConfirmedOnly: true,
  });
  const pendingCount = pending.length;

  return (
    <div className="min-h-screen bg-espresso text-cream">
      <header className="sticky top-0 z-30 border-b border-coffee-800 bg-coffee-950/95 shadow-md backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#menu" className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden>
              🛎️
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-semibold text-cream">
                Ay Ombe Coffee
              </span>
              <span className="text-xs text-coffee-100/70">
                Panel de operadores
              </span>
            </div>
          </a>

          <div className="flex items-center gap-3">
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/30 px-3 py-1 text-xs font-semibold text-rose-100">
                <span className="h-2 w-2 animate-ping rounded-full bg-rose-300" />
                {pendingCount} pendiente{pendingCount === 1 ? "" : "s"}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                onLogout().catch(() => undefined);
              }}
              className="rounded-full bg-coffee-800 px-4 py-2 text-xs font-semibold text-cream transition hover:bg-coffee-700"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
        <OrderBoard />
      </main>
    </div>
  );
}

export default OperatorLayout;
