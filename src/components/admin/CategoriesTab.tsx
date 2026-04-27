import { useMemo, useState } from "react";
import type { Category, Product } from "../../types/product";
import {
  addCategory,
  deleteCategory,
  updateCategory,
} from "../../lib/firestore";
import AdminModal from "./AdminModal";

interface CategoriesTabProps {
  categories: Category[];
  products: Product[];
}

interface ModalState {
  mode: "create" | "edit" | "delete";
  category?: Category;
}

function CategoriesTab({ categories, products }: CategoriesTabProps) {
  const [modal, setModal] = useState<ModalState | null>(null);
  const [label, setLabel] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, { active: number; total: number }>();
    products.forEach((p) => {
      const entry = map.get(p.categoryId) ?? { active: 0, total: 0 };
      entry.total += 1;
      if (p.active) entry.active += 1;
      map.set(p.categoryId, entry);
    });
    return map;
  }, [products]);

  const openCreate = () => {
    setModal({ mode: "create" });
    setLabel("");
    setError(null);
  };

  const openEdit = (category: Category) => {
    setModal({ mode: "edit", category });
    setLabel(category.label);
    setError(null);
  };

  const openDelete = (category: Category) => {
    setModal({ mode: "delete", category });
    setError(null);
  };

  const closeModal = () => {
    if (submitting) return;
    setModal(null);
    setError(null);
    setLabel("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modal) return;
    const trimmed = label.trim();
    if (!trimmed) {
      setError("El nombre es obligatorio.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (modal.mode === "create") {
        const nextOrder = categories.length;
        await addCategory({ label: trimmed, order: nextOrder });
      } else if (modal.mode === "edit" && modal.category) {
        await updateCategory(modal.category.id, { label: trimmed });
      }
      setModal(null);
      setLabel("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!modal?.category) return;
    setSubmitting(true);
    setError(null);
    try {
      await deleteCategory(modal.category.id);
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
            Categorías
          </h2>
          <p className="mt-1 text-sm text-coffee-700/80">
            Organiza los productos del menú en grupos.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-coffee-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
        >
          <span aria-hidden>＋</span> Nueva categoría
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-coffee-300 bg-coffee-50 p-8 text-center text-sm text-coffee-700/80">
          Aún no hay categorías. Crea la primera para empezar.
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-coffee-100 rounded-2xl border border-coffee-200">
          {categories.map((category) => {
            const counts = productsByCategory.get(category.id) ?? {
              active: 0,
              total: 0,
            };
            const hasProducts = counts.total > 0;
            return (
              <li
                key={category.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-coffee-900">{category.label}</p>
                  <p className="text-xs text-coffee-700/70">
                    {counts.active} activos / {counts.total} totales
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(category)}
                    className="rounded-full border border-coffee-300 px-3 py-1.5 text-xs font-semibold text-coffee-800 transition hover:bg-coffee-100"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => openDelete(category)}
                    disabled={hasProducts}
                    title={
                      hasProducts
                        ? "No puedes eliminar una categoría con productos asociados."
                        : "Eliminar categoría"
                    }
                    className="rounded-full border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AdminModal
        open={modal?.mode === "create" || modal?.mode === "edit"}
        title={modal?.mode === "edit" ? "Editar categoría" : "Nueva categoría"}
        description={
          modal?.mode === "edit"
            ? "Cambia el nombre de la categoría."
            : "Agrega una nueva categoría al menú."
        }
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
              form="category-form"
              disabled={submitting}
              className="rounded-full bg-coffee-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800 disabled:opacity-60"
            >
              {submitting ? "Guardando…" : "Guardar"}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-coffee-800">Nombre</span>
            <input
              type="text"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              autoFocus
              required
              maxLength={40}
              placeholder="Ej: Sandwiches"
              className="rounded-xl border border-coffee-200 px-3 py-2 text-sm outline-none ring-coffee-400 focus:ring-2"
            />
          </label>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
        </form>
      </AdminModal>

      <AdminModal
        open={modal?.mode === "delete"}
        title="Eliminar categoría"
        description={`Esta acción no se puede deshacer.`}
        onClose={closeModal}
        size="sm"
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
          ¿Seguro que quieres eliminar la categoría{" "}
          <span className="font-semibold">{modal?.category?.label}</span>?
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

export default CategoriesTab;
