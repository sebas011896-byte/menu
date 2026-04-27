import { useState } from "react";
import type { Category, Product, Settings } from "../../types/product";
import CategoriesTab from "./CategoriesTab";
import ProductsTab from "./ProductsTab";
import ConfigTab from "./ConfigTab";
import OrdersTab from "./OrdersTab";

type TabId = "categories" | "products" | "orders" | "config";

interface AdminLayoutProps {
  email: string;
  categories: Category[];
  products: Product[];
  settings: Settings;
  onSignOut: () => Promise<void>;
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "categories", label: "Categorías", icon: "🏷️" },
  { id: "products", label: "Productos", icon: "🍰" },
  { id: "orders", label: "Órdenes", icon: "🧾" },
  { id: "config", label: "Configuración", icon: "⚙️" },
];

function AdminLayout({
  email,
  categories,
  products,
  settings,
  onSignOut,
}: AdminLayoutProps) {
  const [activeTab, setActiveTab] = useState<TabId>("categories");

  return (
    <div className="min-h-screen bg-coffee-50 text-espresso">
      <header className="sticky top-0 z-30 border-b border-coffee-700 bg-coffee-900 text-cream shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#menu" className="flex items-center gap-2">
            <span className="text-2xl" aria-hidden>
              ☕
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-semibold">
                Ay Ombe Coffee
              </span>
              <span className="text-xs text-coffee-200/80">
                Panel administrador
              </span>
            </div>
          </a>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-coffee-200/80 sm:inline">
              {email}
            </span>
            <button
              type="button"
              onClick={() => {
                onSignOut().catch(() => undefined);
              }}
              className="rounded-full bg-coffee-700 px-4 py-2 text-xs font-semibold text-cream transition hover:bg-coffee-600"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <nav
          className="mb-6 flex gap-2 overflow-x-auto rounded-full bg-white p-1 shadow-sm ring-1 ring-coffee-200"
          aria-label="Secciones del panel"
        >
          {TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-coffee-700 text-white shadow"
                    : "text-coffee-800 hover:bg-coffee-100"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                <span aria-hidden>{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
        </nav>

        <main>
          {activeTab === "categories" && (
            <CategoriesTab categories={categories} products={products} />
          )}
          {activeTab === "products" && (
            <ProductsTab categories={categories} products={products} />
          )}
          {activeTab === "orders" && <OrdersTab />}
          {activeTab === "config" && (
            <ConfigTab settings={settings} currentEmail={email} />
          )}
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
