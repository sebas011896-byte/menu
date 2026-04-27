import { useState, type ReactNode } from "react";
import type { Settings } from "../../types/product";
import { useOperatorAuth } from "../../hooks/useOperatorAuth";

interface OperatorGateProps {
  settings: Settings;
  loading: boolean;
  children: (ctx: { logout: () => Promise<void> }) => ReactNode;
}

function OperatorGate({
  settings,
  loading: settingsLoading,
  children,
}: OperatorGateProps) {
  const {
    authorized,
    loading: authLoading,
    error,
    login,
    logout,
  } = useOperatorAuth(settings.operatorPasswordHash);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (settingsLoading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-espresso text-cream">
        <div className="flex flex-col items-center gap-3">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-coffee-200 border-t-transparent" />
          <p className="text-sm text-coffee-100/80">Cargando panel…</p>
        </div>
      </div>
    );
  }

  if (authorized) {
    return <>{children({ logout })}</>;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await login(password);
      setPassword("");
    } catch {
      // El error visible ya se actualiza dentro del hook.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-espresso px-4 py-12 text-cream">
      <div className="w-full max-w-md rounded-3xl bg-coffee-900/90 p-8 shadow-2xl ring-1 ring-coffee-800">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-4xl" aria-hidden>
            🛎️
          </span>
          <h1 className="font-display text-2xl font-semibold">
            Panel de operadores
          </h1>
          <p className="text-sm text-coffee-100/80">
            Ingresa la contraseña que te dio el dueño del local para gestionar
            las órdenes en tiempo real.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-coffee-100/80">Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoFocus
              autoComplete="current-password"
              className="rounded-xl border border-coffee-700 bg-coffee-950/60 px-3 py-2 text-cream outline-none ring-coffee-500 placeholder:text-coffee-300/50 focus:ring-2"
              placeholder="••••••••"
              disabled={submitting}
            />
          </label>

          {!settings.operatorPasswordHash && (
            <p className="rounded-lg bg-amber-500/20 px-3 py-2 text-xs text-amber-100">
              ⚠️ Aún no se ha definido contraseña. Pídele al administrador que
              la configure en{" "}
              <a className="underline" href="#admin">
                #admin
              </a>{" "}
              → Configuración.
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-500/20 px-3 py-2 text-xs text-red-100">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !settings.operatorPasswordHash}
            className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold text-coffee-950 shadow-sm transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Validando…" : "Entrar al panel"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-coffee-100/60">
          <a href="#menu" className="underline hover:text-cream">
            Volver al menú público
          </a>
        </p>
      </div>
    </div>
  );
}

export default OperatorGate;
