import { useCallback, useEffect, useMemo, useState } from "react";
import type { CartItem, Product } from "./types/product";
import { formatCOP } from "./lib/format";
import { useMenu } from "./hooks/useMenu";
import ProductCard from "./components/ProductCard";
import CartPanel from "./components/CartPanel";
import CheckoutModal from "./components/CheckoutModal";
import CustomerNameModal from "./components/CustomerNameModal";
import OrderConfirmedPage from "./components/OrderConfirmedPage";
import AdminGate from "./components/admin/AdminGate";
import AdminLayout from "./components/admin/AdminLayout";
import OperatorGate from "./components/operators/OperatorGate";
import OperatorLayout from "./components/operators/OperatorLayout";

type Route = "public" | "admin" | "operators" | "orderConfirmed";

interface RouteState {
  route: Route;
  params: URLSearchParams;
}

function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#/, "");
  const [path, search = ""] = raw.split("?");
  const params = new URLSearchParams(search);
  let route: Route = "public";
  if (path === "admin") route = "admin";
  else if (path === "operadores") route = "operators";
  else if (path === "pedido-confirmado") route = "orderConfirmed";
  return { route, params };
}

function App() {
  const { categories, products, settings, loading } = useMenu();
  const [routeState, setRouteState] = useState<RouteState>(parseHash);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  useEffect(() => {
    const onHashChange = () => setRouteState(parseHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  if (routeState.route === "admin") {
    return (
      <AdminGate settings={settings} loading={loading}>
        {({ signOut, email }) => (
          <AdminLayout
            email={email}
            categories={categories}
            products={products}
            settings={settings}
            onSignOut={signOut}
          />
        )}
      </AdminGate>
    );
  }

  if (routeState.route === "operators") {
    return (
      <OperatorGate settings={settings} loading={loading}>
        {({ logout }) => <OperatorLayout onLogout={logout} />}
      </OperatorGate>
    );
  }

  if (routeState.route === "orderConfirmed") {
    return (
      <OrderConfirmedPage
        orderId={routeState.params.get("orderId")}
        status={routeState.params.get("status")}
        onClearCart={clearCart}
      />
    );
  }

  return (
    <PublicSite
      categories={categories}
      products={products}
      settings={settings}
      loading={loading}
      cart={cart}
      cartOpen={cartOpen}
      nameModalOpen={nameModalOpen}
      checkoutOpen={checkoutOpen}
      customerName={customerName}
      activeCategory={activeCategory}
      setCart={setCart}
      setCartOpen={setCartOpen}
      setNameModalOpen={setNameModalOpen}
      setCheckoutOpen={setCheckoutOpen}
      setCustomerName={setCustomerName}
      setActiveCategory={setActiveCategory}
    />
  );
}

interface PublicSiteProps {
  categories: ReturnType<typeof useMenu>["categories"];
  products: ReturnType<typeof useMenu>["products"];
  settings: ReturnType<typeof useMenu>["settings"];
  loading: boolean;
  cart: CartItem[];
  cartOpen: boolean;
  nameModalOpen: boolean;
  checkoutOpen: boolean;
  customerName: string;
  activeCategory: string;
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  setCartOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setNameModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCheckoutOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setCustomerName: React.Dispatch<React.SetStateAction<string>>;
  setActiveCategory: React.Dispatch<React.SetStateAction<string>>;
}

function PublicSite({
  categories,
  products,
  settings,
  loading,
  cart,
  cartOpen,
  nameModalOpen,
  checkoutOpen,
  customerName,
  activeCategory,
  setCart,
  setCartOpen,
  setNameModalOpen,
  setCheckoutOpen,
  setCustomerName,
  setActiveCategory,
}: PublicSiteProps) {
  const activeProducts = useMemo(
    () => products.filter((p) => p.active),
    [products]
  );

  const visibleCategories = useMemo(() => {
    const usedIds = new Set(activeProducts.map((p) => p.categoryId));
    return categories.filter((c) => usedIds.has(c.id));
  }, [categories, activeProducts]);

  useEffect(() => {
    if (activeCategory === "all") return;
    const exists = visibleCategories.some((c) => c.id === activeCategory);
    if (!exists) setActiveCategory("all");
  }, [activeCategory, visibleCategories, setActiveCategory]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "all") return activeProducts;
    return activeProducts.filter((p) => p.categoryId === activeCategory);
  }, [activeProducts, activeCategory]);

  const totalItems = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const totalPrice = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0),
    [cart]
  );

  const quantityById = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((item) => map.set(item.product.id, item.quantity));
    return map;
  }, [cart]);

  const handleAdd = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleIncrease = (productId: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  };

  const handleDecrease = (productId: string) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemove = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClear = () => setCart([]);

  const openCheckout = () => {
    if (cart.length === 0) return;
    setCartOpen(false);
    setNameModalOpen(true);
  };

  const handleConfirmName = (name: string) => {
    setCustomerName(name);
    setNameModalOpen(false);
    setCheckoutOpen(true);
  };

  // El carrito se limpia desde CheckoutModal antes de redirigir a la pasarela.
  const handleCheckoutConfirm = () => {
    setCheckoutOpen(false);
    setCart([]);
  };

  return (
    <div className="min-h-screen bg-cream text-espresso">
      <header className="sticky top-0 z-30 border-b border-coffee-200/70 bg-cream/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#top" className="flex items-center gap-2">
            <span className="text-3xl" aria-hidden>
              ☕
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-lg font-semibold text-coffee-900">
                Ay Ombe Coffee
              </span>
              <span className="text-xs text-coffee-700/70">
                Café costeño, hecho con amor
              </span>
            </div>
          </a>
          <nav className="hidden gap-6 text-sm font-medium text-coffee-800 md:flex">
            <a href="#menu" className="transition hover:text-coffee-600">
              Menú
            </a>
            <a href="#nosotros" className="transition hover:text-coffee-600">
              Nosotros
            </a>
            <a href="#visitanos" className="transition hover:text-coffee-600">
              Visítanos
            </a>
          </nav>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-full bg-coffee-700 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-coffee-800"
          >
            <span aria-hidden>🛒</span>
            <span className="hidden sm:inline">Carrito</span>
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-xs font-bold text-coffee-900 ring-2 ring-cream">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </header>

      <main id="top">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-coffee-100 via-cream to-coffee-200" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:items-center md:py-24">
            <div className="flex flex-col gap-6">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-coffee-700 ring-1 ring-coffee-200">
                <span aria-hidden>✨</span>
                Pide sin esperar mesero
              </span>
              <h1 className="font-display text-4xl font-bold leading-tight text-coffee-900 sm:text-5xl md:text-6xl">
                El sabor del Caribe en cada taza
              </h1>
              <p className="text-base text-coffee-800/80 sm:text-lg">
                En Ay Ombe Coffee preparamos café de origen, panadería artesanal
                y postres caseros. Arma tu pedido desde tu mesa y paga en línea
                de forma segura.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#menu"
                  className="inline-flex items-center gap-2 rounded-full bg-coffee-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coffee-800"
                >
                  Ver menú
                </a>
                <a
                  href="#visitanos"
                  className="inline-flex items-center gap-2 rounded-full border border-coffee-300 bg-white/60 px-6 py-3 text-sm font-semibold text-coffee-800 transition hover:bg-white"
                >
                  Cómo llegar
                </a>
              </div>
              <dl className="grid grid-cols-3 gap-4 pt-2">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-coffee-700/70">
                    Café
                  </dt>
                  <dd className="font-display text-xl font-semibold text-coffee-900">
                    100% origen
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-coffee-700/70">
                    Pedido
                  </dt>
                  <dd className="font-display text-xl font-semibold text-coffee-900">
                    Sin filas
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-coffee-700/70">
                    Pago
                  </dt>
                  <dd className="font-display text-xl font-semibold text-coffee-900">
                    En línea
                  </dd>
                </div>
              </dl>
            </div>
            <div className="relative mx-auto flex aspect-square w-full max-w-md items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-coffee-300/40 blur-3xl" />
              <div className="relative flex h-72 w-72 items-center justify-center rounded-full bg-white text-[10rem] shadow-xl ring-8 ring-coffee-100 sm:h-80 sm:w-80">
                <span aria-hidden>☕</span>
              </div>
            </div>
          </div>
        </section>

        <section id="menu" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-coffee-600">
                Nuestro menú
              </p>
              <h2 className="font-display text-3xl font-semibold text-coffee-900 sm:text-4xl">
                Elige tus favoritos
              </h2>
            </div>
            {!loading && visibleCategories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCategory("all")}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    activeCategory === "all"
                      ? "bg-coffee-700 text-white shadow-sm"
                      : "bg-white text-coffee-800 ring-1 ring-coffee-200 hover:bg-coffee-100"
                  }`}
                >
                  Todo
                </button>
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      activeCategory === cat.id
                        ? "bg-coffee-700 text-white shadow-sm"
                        : "bg-white text-coffee-800 ring-1 ring-coffee-200 hover:bg-coffee-100"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <MenuSkeleton />
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-coffee-300 bg-coffee-50 p-12 text-center">
              <p className="font-display text-xl text-coffee-900">
                Estamos preparando el menú
              </p>
              <p className="mt-2 text-sm text-coffee-700/80">
                Pronto tendremos productos disponibles.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  quantityInCart={quantityById.get(product.id) ?? 0}
                  onAdd={handleAdd}
                />
              ))}
            </div>
          )}
        </section>

        <section id="nosotros" className="bg-coffee-900 text-cream">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:items-center">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-medium uppercase tracking-wide text-coffee-200">
                Nosotros
              </p>
              <h2 className="font-display text-3xl font-semibold sm:text-4xl">
                Pasión por el buen café costeño
              </h2>
              <p className="text-coffee-100/80">
                Somos un espacio para disfrutar del mejor café del Caribe
                colombiano, en un ambiente acogedor donde puedes pedir desde tu
                mesa, ver tu cuenta en tiempo real y pagar de forma segura sin
                tener que llamar al mesero.
              </p>
              <ul className="grid gap-3 text-sm text-coffee-100/80 sm:grid-cols-2">
                <li className="flex items-start gap-2">
                  <span aria-hidden>🌱</span> Granos de origen seleccionados
                </li>
                <li className="flex items-start gap-2">
                  <span aria-hidden>👩‍🍳</span> Panadería artesanal diaria
                </li>
                <li className="flex items-start gap-2">
                  <span aria-hidden>📱</span> Pide y paga desde tu celular
                </li>
                <li className="flex items-start gap-2">
                  <span aria-hidden>💛</span> Atención con sabor caribeño
                </li>
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="aspect-square rounded-2xl bg-coffee-700/60 p-6 text-center text-5xl">
                ☕
              </div>
              <div className="aspect-square rounded-2xl bg-coffee-600/40 p-6 text-center text-5xl">
                🥐
              </div>
              <div className="aspect-square rounded-2xl bg-coffee-600/40 p-6 text-center text-5xl">
                🍰
              </div>
              <div className="aspect-square rounded-2xl bg-coffee-700/60 p-6 text-center text-5xl">
                🧋
              </div>
            </div>
          </div>
        </section>

        <section id="visitanos" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-coffee-200/70 sm:p-12 md:grid-cols-3">
            <div>
              <h3 className="font-display text-xl font-semibold text-coffee-900">
                Visítanos
              </h3>
              <p className="mt-2 text-sm text-coffee-700/80">
                Cra. 10 # 25-30
                <br />
                Centro Histórico
                <br />
                Cartagena, Colombia
              </p>
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-coffee-900">
                Horario
              </h3>
              <p className="mt-2 text-sm text-coffee-700/80">
                Lunes a Viernes: 7:00 am - 9:00 pm
                <br />
                Sábado y Domingo: 8:00 am - 10:00 pm
              </p>
            </div>
            <div>
              <h3 className="font-display text-xl font-semibold text-coffee-900">
                Contacto
              </h3>
              <p className="mt-2 text-sm text-coffee-700/80">
                hola@ayombecoffee.co
                <br />
                +57 300 123 4567
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-coffee-200 bg-coffee-50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 sm:flex-row sm:px-6">
          <p className="text-sm text-coffee-700/80">
            © {new Date().getFullYear()} Ay Ombe Coffee. Todos los derechos
            reservados.
          </p>
          <div className="flex items-center gap-4">
            <p className="text-xs text-coffee-700/70">
              Hecho con cariño en el Caribe colombiano
            </p>
            <a
              href="#operadores"
              className="text-xs text-coffee-300 transition hover:text-coffee-600"
            >
              Operadores
            </a>
            <a
              href="#admin"
              className="text-xs text-coffee-300 transition hover:text-coffee-600"
            >
              Admin
            </a>
          </div>
        </div>
      </footer>

      {totalItems > 0 && !cartOpen && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-coffee-800 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-coffee-900 md:hidden"
        >
          <span>
            {totalItems} {totalItems === 1 ? "producto" : "productos"}
          </span>
          <span className="h-4 w-px bg-white/40" aria-hidden />
          <span>{formatCOP(totalPrice)}</span>
          <span aria-hidden>→</span>
        </button>
      )}

      <CartPanel
        open={cartOpen}
        items={cart}
        total={totalPrice}
        onClose={() => setCartOpen(false)}
        onIncrease={handleIncrease}
        onDecrease={handleDecrease}
        onRemove={handleRemove}
        onClear={handleClear}
        onCheckout={openCheckout}
      />

      <CustomerNameModal
        open={nameModalOpen}
        initialValue={customerName}
        onClose={() => setNameModalOpen(false)}
        onConfirm={handleConfirmName}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        total={totalPrice}
        checkoutUrl={settings.paymentUrl}
        customerName={customerName}
        onClose={() => setCheckoutOpen(false)}
        onConfirm={handleCheckoutConfirm}
      />
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col overflow-hidden rounded-2xl border border-coffee-200/60 bg-white shadow-sm"
        >
          <div className="aspect-[4/3] animate-pulse bg-coffee-100" />
          <div className="flex flex-1 flex-col gap-3 p-5">
            <div className="h-5 w-2/3 animate-pulse rounded bg-coffee-100" />
            <div className="h-3 w-full animate-pulse rounded bg-coffee-100" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-coffee-100" />
            <div className="mt-2 flex items-center justify-between">
              <div className="h-5 w-20 animate-pulse rounded bg-coffee-100" />
              <div className="h-8 w-24 animate-pulse rounded-full bg-coffee-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default App;
