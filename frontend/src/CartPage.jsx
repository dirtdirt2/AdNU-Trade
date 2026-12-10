import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";
import {
  Navbar,
  Sidebar,
  BottomNav,
  ProductGrid,
  EmptyState,
} from "./market/components.jsx";
import { store } from "./market/store.js";
import { apiRequest } from "./profile/data.js";

const formatProduct = (product) => ({
  ...product,
  name: product.title || "Untitled listing",
  desc: product.description || "",
  price: Number(product.price || 0),
  images: Array.isArray(product.images) ? product.images : [],
  createdAt: product.createdAt || null,
  transactionCount: product._count?.transactions || 0,
});

export default function CartPage() {
  const [products, setProducts] = useState([]);
  const [favs, setFavs] = useState(
    () => store.favs instanceof Set ? store.favs : new Set()
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const loadCart = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/profile/favorites");
      const items = (Array.isArray(data) ? data : []).map(formatProduct);
      const nextFavs = new Set(items.map((item) => item.id));

      setProducts(items);
      setFavs(nextFavs);
      store.favs = nextFavs;
    } catch (err) {
      setError(err.message || "Could not load your cart.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const removeFromCart = async (productId) => {
    const previousProducts = products;
    const previousFavs = favs;
    const nextFavs = new Set(favs);
    nextFavs.delete(productId);

    setProducts((items) => items.filter((item) => item.id !== productId));
    setFavs(nextFavs);
    store.favs = nextFavs;

    try {
      await apiRequest(`/api/profile/favorites/${productId}`, {
        method: "DELETE",
      });
    } catch (err) {
      setProducts(previousProducts);
      setFavs(previousFavs);
      store.favs = previousFavs;
      setError(err.message || "Could not remove this item from your cart.");
    }
  };

  const openItem = (item) => {
    store.open = item;
    window.location.hash = "#/home";
  };

  const nav = (value) => {
    if (value === "saved") return;
    if (value === "messages") {
      window.location.hash = "#/messages";
    } else if (value === "notifications") {
      window.location.hash = "#/notifications";
    } else if (value === "profile") {
      window.location.hash = "#/profile";
    } else {
      window.location.hash = `#/${value}`;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Navbar
        query={query}
        setQuery={setQuery}
        onNav={nav}
      />

      <div className="mx-auto flex max-w-[1500px]">
        <Sidebar view="saved" onNav={nav} />

        <main className="min-w-0 flex-1 px-4 pb-28 pt-8 sm:px-8 lg:pb-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="mb-7">
              <h1 className="text-3xl font-semibold tracking-tight">
                Cart
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Products you've added to your cart.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                <span>{error}</span>
                <button
                  onClick={loadCart}
                  className="shrink-0 font-semibold underline"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Loading your cart...
              </div>
            ) : products.length ? (
              <ProductGrid
                items={products}
                favs={favs}
                onFav={removeFromCart}
                onOpen={openItem}
              />
            ) : (
              <EmptyState
                icon={ShoppingCart}
                title="Your Cart Is Empty"
                text="Add products from the marketplace and they will appear here."
                action="Browse Marketplace"
                onAction={() => {
                  window.location.hash = "#/home";
                }}
              />
            )}
          </div>
        </main>
      </div>

      <BottomNav view="saved" onNav={nav} />
    </div>
  );
}
