import { useMemo, useState } from "react";
import type { Category, Product } from "../../types/product";
import {
  addProduct,
  deleteProduct,
  toggleProductActive,
  updateProduct,
} from "../../lib/firestore";
import { formatCOP } from "../../lib/format";
import AdminModal from "./AdminModal";

interface ProductsTabProps {
  categories: Category[];
  products: Product[];
}

interface FormState {
  name: string;
  description: string;
  price: string;
  emoji: string;
  categoryId: string;
  active: boolean;
}

const EMOJI_PRESETS = [
  "☕",
  "🧋",
  "🥐",
  "🍰",
  "🍪",
  "🍫",
  "🥪",
  "🍹",
  "🧁",
  "🥤",
];

const EMPTY_FORM = (defaultCategoryId: string): FormState => ({
  name: "",
  description: "",
  price: "",
  emoji: "☕",
  categoryId: defaultCategoryId,
  active: true,
});

type ModalState =
  | { mode: "create" }
  | { mode: "edit"; product: Product }
  | { mode: "delete"; product: Product }
  | null;

function ProductsTab({ categories, products }: ProductsTabProps) {
  const [filter, setFilter] = useState<string>("all");
  const [modal, setModal] = useState<ModalState>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM(categories[0]?.id ?? ""));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const categoryById = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    if (filter === "all") return products;
    return products.filter((p) => p.categoryId === filter);
  }, [products, filter]);

  const allInactive =
    filteredProducts.length > 0 && filteredProducts.every((p) => !p.active);

  const openCreate = () => {
    if (categories.length === 0) {
      setError("Crea una categoría antes de añadir productos.");
      setModal(null);
      return;
    }
    setForm(EMPTY_FORM(categories[0].id));
    setModal({ mode: "create" });
    setError(null);
  };

  const openEdit = (product: Product) => {
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      emoji: product.emoji,
      categoryId: product.categoryId,
      active: product.active,
    });
    setModal({ mode: "edit", product });
    setError(null);
  };

  const openDelete = (product: Product) => {
    setModal({ mode: "delete", product });
    setError(null);
  };

  const closeModal = () => {
    if (submitting) return;
    setModal(null);
    setError(null);
  };

  const handleToggle = async (product: Product) => {
    setTogglingId(product.id);
    try {
      await toggleProductActive(product.id, !product.active);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modal || (modal.mode !== "create" && modal.mode !== "edit")) return;
    const name = form.name.trim();
    const description = form.description.trim();
    const parsedPrice = Number(form.price.replace(/[^\d]/g, ""));
    const emoji = form.emoji.trim() || "☕";
    if (!name) {
      setError("El nombre es obligatorio.");
      return;
    }
    if (!description) {
      setError("La descripción es obligatoria.");
      return;
    }
    if (!form.categoryId) {
      setError("Selecciona una categoría.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("El precio debe ser un número mayor a 0.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (modal.mode === "create") {
        const nextOrder = products.length;
        await addProduct({
          name,
          description,
          price: parsedPrice,
          emoji,
          categoryId: form.categoryId,
          active: form.active,
          order: nextOrder,
        });
      } else {
        await updateProduct(modal.product.id, {
          name,
          description,
          price: parsedPrice,
          emoji,
          categoryId: form.categoryId,
          active: form.active,
        });
      }
      setModal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!modal || modal.mode !== "delete") return;
    setSubmitting(true);
    setError(null);
    try {
      await deleteProduct(modal.product.id);
      setModal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-coffee-200 sm:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-coffee-900">
            Productos
          </h2>
          <p className="mt-1 text-sm text-coffee-700/80">
            Gestiona el inventario y la disponibilidad pública.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-coffee-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
        >
          <span aria-hidden>＋</span> Nuevo producto
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            filter === "all"
              ? "bg-coffee-700 text-white"
              : "bg-coffee-100 text-coffee-800 hover:bg-coffee-200"
          }`}
        >
          Todos
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilter(cat.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === cat.id
                ? "bg-coffee-700 text-white"
                : "bg-coffee-100 text-coffee-800 hover:bg-coffee-200"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {allInactive && (
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          ⚠️ Todos los productos de este filtro están inactivos. Los clientes no
          verán ninguno hasta que actives al menos uno.
        </div>
      )}

      {error && !modal && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-coffee-300 bg-coffee-50 p-8 text-center text-sm text-coffee-700/80">
          {products.length === 0
            ? "Aún no hay productos. Crea el primero para llenar el menú."
            : "No hay productos en este filtro."}
        </div>
      ) : (
        <div className="mt-6 -mx-6 overflow-x-auto px-6 sm:mx-0 sm:px-0">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-coffee-100 text-xs uppercase tracking-wide text-coffee-800">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Precio</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coffee-100 bg-white">
              {filteredProducts.map((product) => {
                const category = categoryById.get(product.categoryId);
                return (
                  <tr key={product.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl" aria-hidden>
                          {product.emoji}
                        </span>
                        <div>
                          <p className="font-medium text-coffee-900">
                            {product.name}
                          </p>
                          <p className="line-clamp-2 text-xs text-coffee-700/70">
                            {product.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-coffee-800">
                      {category?.label ?? (
                        <span className="text-red-600">Sin categoría</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-coffee-900">
                      {formatCOP(product.price)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={product.active}
                        onClick={() => handleToggle(product)}
                        disabled={togglingId === product.id}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          product.active ? "bg-green-500" : "bg-coffee-300"
                        } disabled:opacity-50`}
                        aria-label={`${
                          product.active ? "Desactivar" : "Activar"
                        } ${product.name}`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                            product.active ? "translate-x-5" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-coffee-700/70">
                        {product.active ? "Activo" : "Inactivo"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          className="rounded-full border border-coffee-300 px-3 py-1 text-xs font-semibold text-coffee-800 transition hover:bg-coffee-100"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(product)}
                          className="rounded-full border border-red-300 px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal
        open={modal?.mode === "create" || modal?.mode === "edit"}
        title={modal?.mode === "edit" ? "Editar producto" : "Nuevo producto"}
        description="Los productos inactivos no aparecen en el menú público."
        size="lg"
        onClose={closeModal}
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              disabled={submitting}
              className="rounded-full px-4 py-2 text-sm font-medium text-coffee-700 transition hover:bg-coffee-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="product-form"
              disabled={submitting}
              className="rounded-full bg-coffee-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800 disabled:opacity-60"
            >
              {submitting ? "Guardando…" : "Guardar"}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="font-medium text-coffee-800">Nombre</span>
            <input
              type="text"
              value={form.name}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, name: event.target.value }))
              }
              autoFocus
              required
              maxLength={60}
              className="rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="font-medium text-coffee-800">Descripción</span>
            <textarea
              value={form.description}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, description: event.target.value }))
              }
              required
              rows={3}
              maxLength={240}
              className="rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-coffee-800">Precio (COP)</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Ej: 9500"
              value={form.price}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  price: event.target.value.replace(/[^\d]/g, ""),
                }))
              }
              required
              className="rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
            />
            {form.price && (
              <span className="text-xs text-coffee-700/70">
                {formatCOP(Number(form.price || 0))}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-coffee-800">Emoji</span>
            <input
              type="text"
              value={form.emoji}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, emoji: event.target.value }))
              }
              maxLength={8}
              className="rounded-xl border border-coffee-200 px-3 py-2 text-2xl outline-none ring-coffee-400 focus:ring-2"
            />
            <div className="mt-1 flex flex-wrap gap-1.5">
              {EMOJI_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, emoji }))}
                  className={`rounded-lg border px-2 py-1 text-lg transition ${
                    form.emoji === emoji
                      ? "border-coffee-700 bg-coffee-100"
                      : "border-coffee-200 hover:bg-coffee-50"
                  }`}
                  aria-label={`Usar emoji ${emoji}`}
                  title={`Usar ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </label>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="font-medium text-coffee-800">Categoría</span>
            <select
              value={form.categoryId}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, categoryId: event.target.value }))
              }
              required
              className="rounded-xl border border-coffee-200 px-3 py-2 outline-none ring-coffee-400 focus:ring-2"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, active: event.target.checked }))
              }
              className="h-4 w-4 rounded border-coffee-300 text-coffee-700 focus:ring-coffee-500"
            />
            <span className="text-coffee-800">
              Activo (visible en el menú público)
            </span>
          </label>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 sm:col-span-2">
              {error}
            </p>
          )}
        </form>
      </AdminModal>

      <AdminModal
        open={modal?.mode === "delete"}
        title="Eliminar producto"
        description="Esta acción no se puede deshacer."
        size="sm"
        onClose={closeModal}
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              disabled={submitting}
              className="rounded-full px-4 py-2 text-sm font-medium text-coffee-700 transition hover:bg-coffee-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={submitting}
              className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-60"
            >
              {submitting ? "Eliminando…" : "Eliminar"}
            </button>
          </>
        }
      >
        <p className="text-sm text-coffee-800">
          ¿Seguro que quieres eliminar{" "}
          <span className="font-semibold">
            {modal?.mode === "delete" ? modal.product.name : ""}
          </span>
          ? Esto lo retira del menú permanentemente.
        </p>
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}
      </AdminModal>
    </section>
  );
}

export default ProductsTab;
