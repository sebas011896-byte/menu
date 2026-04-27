import { useEffect, useRef, useState } from "react";

interface CustomerNameModalProps {
  open: boolean;
  initialValue?: string;
  onClose: () => void;
  onConfirm: (customerName: string) => void;
}

function CustomerNameModal({
  open,
  initialValue = "",
  onClose,
  onConfirm,
}: CustomerNameModalProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setError(null);
      // Focus el input al abrir.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, initialValue]);

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Ingresa tu nombre o número de mesa.");
      return;
    }
    if (trimmed.length > 60) {
      setError("Máximo 60 caracteres.");
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-name-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-cream shadow-2xl">
        <header className="border-b border-coffee-200 px-6 py-4">
          <h2
            id="customer-name-title"
            className="font-display text-2xl font-semibold text-coffee-900"
          >
            ¿Para quién es el pedido?
          </h2>
          <p className="mt-1 text-sm text-coffee-700/80">
            Cuéntanos tu nombre o el número de mesa para que el barista te
            entregue el pedido.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 py-5">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-coffee-800">
              Nombre o número de mesa
            </span>
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                if (error) setError(null);
              }}
              maxLength={60}
              placeholder="Ej: Mesa 4 o Juan"
              className="rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
            />
          </label>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <footer className="mt-1 flex flex-col gap-2">
            <button
              type="submit"
              className="w-full rounded-full bg-coffee-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full px-5 py-2 text-sm font-medium text-coffee-700 transition hover:bg-coffee-100"
            >
              Cancelar
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

export default CustomerNameModal;
