import type { ReactNode } from "react";
import { useAdminAuth } from "../../hooks/useAdminAuth";
import type { Settings } from "../../types/product";

interface AdminGateProps {
  settings: Settings;
  loading: boolean;
  children: (ctx: {
    signOut: () => Promise<void>;
    email: string;
  }) => ReactNode;
}

function AdminGate({ settings, loading: settingsLoading, children }: AdminGateProps) {
  const {
    user,
    isAdmin,
    loading: authLoading,
    error,
    signInWithGoogle,
    signOut,
  } = useAdminAuth(settings.adminEmails);

  if (settingsLoading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-coffee-900 text-cream">
        <div className="flex flex-col items-center gap-3">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-coffee-200 border-t-transparent" />
          <p className="text-sm text-coffee-100/80">Cargando panel…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-coffee-900 px-4 py-12 text-cream">
        <div className="w-full max-w-md rounded-3xl bg-coffee-800/80 p-8 shadow-2xl ring-1 ring-coffee-700">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="text-4xl" aria-hidden>
              ☕
            </span>
            <h1 className="font-display text-2xl font-semibold">
              Panel administrador
            </h1>
            <p className="text-sm text-coffee-100/80">
              Solo el administrador autorizado puede entrar. Inicia sesión con
              tu cuenta de Google.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              signInWithGoogle().catch(() => undefined);
            }}
            className="mt-6 inline-flex w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-coffee-900 shadow-sm transition hover:bg-coffee-100"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              aria-hidden
            >
              <path
                fill="#EA4335"
                d="M12 11v3.7h5.3c-.2 1.3-1.6 3.8-5.3 3.8a5.8 5.8 0 1 1 0-11.6c1.8 0 3 .8 3.7 1.4l2.5-2.4A9 9 0 1 0 12 21c5.2 0 8.7-3.7 8.7-8.8 0-.6 0-1-.1-1.5H12z"
              />
            </svg>
            Ingresar con Google
          </button>
          {error && (
            <p className="mt-4 rounded-lg bg-red-500/20 px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          )}
          <p className="mt-6 text-center text-xs text-coffee-100/60">
            <a href="#menu" className="underline hover:text-cream">
              Volver al menú público
            </a>
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-coffee-900 px-4 py-12 text-cream">
        <div className="w-full max-w-md rounded-3xl bg-coffee-800/80 p-8 shadow-2xl ring-1 ring-coffee-700">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="text-4xl" aria-hidden>
              🔒
            </span>
            <h1 className="font-display text-2xl font-semibold">
              Acceso denegado
            </h1>
            <p className="text-sm text-coffee-100/80">
              La cuenta <span className="font-medium">{user.email}</span> no
              está autorizada para administrar este sitio.
            </p>
            {settings.adminEmails.length === 0 && (
              <p className="text-xs text-amber-200/90">
                Aún no se ha configurado ningún administrador. Ejecuta{" "}
                <code className="rounded bg-coffee-900 px-1 py-0.5">
                  npm run seed
                </code>{" "}
                con SEED_ADMIN_EMAIL definido.
              </p>
            )}
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                signOut().catch(() => undefined);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-coffee-900 transition hover:bg-coffee-100"
            >
              Cerrar sesión
            </button>
            <a
              href="#menu"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-coffee-600 px-5 py-3 text-sm font-medium text-cream transition hover:bg-coffee-700"
            >
              Volver al menú público
            </a>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ signOut, email: user.email ?? "" })}</>;
}

export default AdminGate;
