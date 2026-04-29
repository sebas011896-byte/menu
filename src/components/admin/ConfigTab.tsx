import { useEffect, useState } from "react";
import type { Settings } from "../../types/product";
import { updateSettings } from "../../lib/firestore";
import { sha256Hex } from "../../lib/hash";
import AdminModal from "./AdminModal";

interface ConfigTabProps {
  settings: Settings;
  currentEmail: string;
}

function isValidUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function ConfigTab({ settings, currentEmail }: ConfigTabProps) {
  const [paymentUrl, setPaymentUrl] = useState(settings.paymentUrl);
  const [adminEmails, setAdminEmails] = useState<string[]>(settings.adminEmails);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [operatorPassword, setOperatorPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<
    | { type: "success" | "error"; message: string }
    | null
  >(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setPaymentUrl(settings.paymentUrl);
  }, [settings.paymentUrl]);
  useEffect(() => {
    setAdminEmails(settings.adminEmails);
  }, [settings.adminEmails]);

  const normalizedAdminEmails = Array.from(
    new Set(adminEmails.map((email) => email.trim().toLowerCase()).filter(Boolean))
  );
  const normalizedCurrentAdmins = Array.from(
    new Set(
      settings.adminEmails.map((email) => email.trim().toLowerCase()).filter(Boolean)
    )
  );
  const adminEmailChanged =
    normalizedAdminEmails.join("|") !== normalizedCurrentAdmins.join("|");
  const willLockOut =
    adminEmailChanged &&
    !normalizedAdminEmails.includes(currentEmail.trim().toLowerCase());

  const hasOperatorPassword = Boolean(settings.operatorPasswordHash);

  const validate = (): string | null => {
    if (paymentUrl && !isValidUrl(paymentUrl)) {
      return "El link de pago debe ser una URL http(s) válida.";
    }
    if (normalizedAdminEmails.length === 0) {
      return "Debes tener al menos un correo administrador.";
    }
    if (normalizedAdminEmails.some((email) => !isValidEmail(email))) {
      return "Todos los correos administradores deben ser válidos.";
    }
    if (operatorPassword && operatorPassword.length < 4) {
      return "La contraseña de operadores debe tener al menos 4 caracteres.";
    }
    return null;
  };

  const performSave = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const payload: Partial<Settings> = {
        paymentUrl: paymentUrl.trim(),
        adminEmail: normalizedAdminEmails[0],
        adminEmails: normalizedAdminEmails,
      };
      if (operatorPassword) {
        payload.operatorPasswordHash = await sha256Hex(operatorPassword);
      }
      await updateSettings(payload);
      setOperatorPassword("");
      setFeedback({
        type: "success",
        message: "Configuración guardada correctamente.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Error al guardar.",
      });
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  const addAdminEmail = () => {
    const email = newAdminEmail.trim().toLowerCase();
    if (!email) return;
    if (!isValidEmail(email)) {
      setFeedback({ type: "error", message: "Ingresa un correo válido." });
      return;
    }
    if (normalizedAdminEmails.includes(email)) {
      setFeedback({ type: "error", message: "Ese correo ya es administrador." });
      return;
    }
    setAdminEmails((prev) => [...prev, email]);
    setNewAdminEmail("");
    setFeedback(null);
  };

  const removeAdminEmail = (email: string) => {
    setAdminEmails((prev) => prev.filter((item) => item.trim().toLowerCase() !== email));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setFeedback({ type: "error", message: validationError });
      return;
    }
    if (adminEmailChanged) {
      setConfirmOpen(true);
      return;
    }
    void performSave();
  };

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-coffee-200 sm:p-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-coffee-900">
          Configuración
        </h2>
        <p className="mt-1 text-sm text-coffee-700/80">
          Define el link de la pasarela, los administradores del panel y la
          contraseña que usan los operadores en barra.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-coffee-800">Link de pago</span>
          <span className="text-xs text-coffee-700/70">
            URL externa a la que se redirige al cliente al finalizar el pedido
            (ej. PayU, Wompi, Bold).
          </span>
          <input
            type="url"
            value={paymentUrl}
            onChange={(event) => setPaymentUrl(event.target.value)}
            placeholder="https://checkout.tu-pasarela.com/..."
            className="mt-1 rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-coffee-800">Administradores</span>
          <span className="text-xs text-coffee-700/70">
            Cuentas Google autorizadas para entrar al panel admin.
          </span>
          <div className="mt-1 flex gap-2">
            <input
              type="email"
              value={newAdminEmail}
              onChange={(event) => setNewAdminEmail(event.target.value)}
              placeholder="dueno@gmail.com"
              className="min-w-0 flex-1 rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
            />
            <button
              type="button"
              onClick={addAdminEmail}
              className="rounded-full border border-coffee-300 px-4 py-2 text-xs font-semibold text-coffee-800 transition hover:bg-coffee-100"
            >
              Agregar
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {normalizedAdminEmails.length === 0 ? (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-800">
                Sin administradores
              </span>
            ) : (
              normalizedAdminEmails.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-2 rounded-full bg-coffee-100 px-3 py-1 text-xs text-coffee-900"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => removeAdminEmail(email)}
                    className="rounded-full px-1 text-coffee-700 transition hover:bg-coffee-200"
                    aria-label={`Quitar ${email}`}
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
          <span className="text-xs text-coffee-700/70">
            Sesión actual: <span className="font-semibold">{currentEmail}</span>
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-coffee-800">
            Contraseña de operadores
          </span>
          <span className="text-xs text-coffee-700/70">
            La usan los baristas para entrar a <code>/#operadores</code>. Se
            guarda hasheada (SHA-256), nunca en texto plano.
          </span>
          <input
            type="password"
            value={operatorPassword}
            onChange={(event) => setOperatorPassword(event.target.value)}
            placeholder={hasOperatorPassword ? "(definida)" : "Define una contraseña"}
            autoComplete="new-password"
            className="mt-1 rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
          />
          <span className="text-xs text-coffee-700/70">
            {hasOperatorPassword
              ? "Deja vacío para mantener la contraseña actual."
              : "Aún no hay contraseña: el panel de operadores estará bloqueado hasta que definas una."}
          </span>
        </label>

        {feedback && (
          <p
            className={`rounded-lg px-3 py-2 text-sm ${
              feedback.type === "success"
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.message}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-coffee-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800 disabled:opacity-60"
          >
            {submitting ? "Guardando…" : "Guardar configuración"}
          </button>
        </div>
      </form>

      <AdminModal
        open={confirmOpen}
        title="Cambiar administradores"
        size="sm"
        onClose={() => {
          if (!submitting) setConfirmOpen(false);
        }}
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
              className="rounded-full px-4 py-2 text-sm font-medium text-coffee-700 transition hover:bg-coffee-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                void performSave();
              }}
              disabled={submitting}
              className="rounded-full bg-amber-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60"
            >
              {submitting ? "Guardando…" : "Confirmar cambio"}
            </button>
          </>
        }
      >
        <p className="text-sm text-coffee-800">
          Vas a actualizar la lista de administradores del panel.
        </p>
        {willLockOut && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            ⚠️ Tu sesión actual ({currentEmail}) no está en la nueva lista. Si
            confirmas, perderás acceso al panel.
          </p>
        )}
      </AdminModal>
    </section>
  );
}

export default ConfigTab;
