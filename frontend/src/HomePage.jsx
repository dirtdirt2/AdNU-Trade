import { apiUrl, API_BASE_URL } from "./api.js";
import { useEffect, useMemo, useState } from "react";
import { Plus, SlidersHorizontal, ClipboardList, MessageCircle, User, Package, Info } from "lucide-react";
import { NAVY_LIGHT } from "./ui.jsx";
import { Navbar, Sidebar, BottomNav, CategoryFilter, FilterPanel, ProductGrid, LoadingSkeleton, EmptyState } from "./market/components.jsx";
import { ProductDetails, MessageSeller, SellModal, Modal } from "./market/Details.jsx";
import { PRICES } from "./market/data.js";
import { store } from "./market/store.js";
import AdminPage from "./AdminPage";
import MessagesPage from "./MessagesPage.jsx";
import TransactionPage from "./TransactionPage.jsx";
import { clearListingSubmissionKey } from "./market/listingSubmission.js";

const TITLES = {
  home: ["Discover Items", "Find textbooks, electronics, clothes, and more from fellow AdNU students."],
  listings: ["My Listings", "Items you're selling."],
  transactions: ["Transactions", "Manage your active campus meetup transactions."],
  messages: ["Messages", "Your conversations with buyers and sellers."],
  profile: ["Profile", "Your account details."],
  admin: ["Admin Portal", "Review pending listings and automatic listing-fee assignments."],
  about: ["About AdNU Trade", "Learn more about this independent student-developed project."],
};
const DEFAULT_FILTERS = { price: "any", condition: "Any", sort: "newest" };

// Consistent status colors for buyer and seller transaction cards.
const TRANSACTION_STATUS_BADGES = {
  placed: "border-sky-200 bg-sky-50 text-sky-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  confirmed: "border-blue-200 bg-blue-50 text-blue-700",
  ready: "border-violet-200 bg-violet-50 text-violet-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  cancelled: "border-rose-200 bg-rose-50 text-rose-700",
};
const DEFAULT_TRANSACTION_STATUS_BADGE = "border-slate-200 bg-slate-100 text-slate-600";

// Resolve the signed-in user from the JWT issued by the backend.
// The JWT payload is base64url-encoded and may contain Unicode profile fields.
const getCurrentUserId = () => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  if (!token) return null;

  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return null;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(paddedBase64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));

    return payload.userId || payload.id || payload.sub || null;
  } catch (error) {
    console.error("Unable to read the signed-in user from the session token:", error);
    return null;
  }
};

export default function HomePage() {
  const [view, setView] = useState(() => {
    const hash = window.location.hash.replace(/^#\/?/, "");
    return ["home", "listings", "transactions", "transaction", "messages", "profile", "admin", "about"].includes(hash) ? hash : "home";
  });
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [showFilter, setShowFilter] = useState(false);
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [favs, setFavs] = useState(() => store.favs instanceof Set ? store.favs : new Set());
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(store.open);
  const [chat, setChat] = useState(null); // { item, mode }
  const [sell, setSell] = useState(false);
  const [paymentListing, setPaymentListing] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ walletProvider: "", senderName: "", referenceNumber: "", proof: null });
  const [paymentError, setPaymentError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [guestPrompt, setGuestPrompt] = useState("");
  const [currentUserId, setCurrentUserId] = useState(getCurrentUserId);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    try {
      setShowWelcome(
        localStorage.getItem("adnu_trade_welcome_disclaimer_dismissed_v1") !== "dismissed"
      );
    } catch (error) {
      console.warn("Unable to read welcome-dialogue preference:", error);
    }
  }, []);

  const dismissWelcome = () => {
    try {
      localStorage.setItem("adnu_trade_welcome_disclaimer_dismissed_v1", "dismissed");
    } catch (error) {
      console.warn("Unable to save welcome-dialogue preference:", error);
    }

    setShowWelcome(false);
  };

  useEffect(() => {
    const refreshAuth = () => {
      setCurrentUserId(getCurrentUserId());
    };

    window.addEventListener("adnu-auth-changed", refreshAuth);
    window.addEventListener("storage", refreshAuth);

    return () => {
      window.removeEventListener("adnu-auth-changed", refreshAuth);
      window.removeEventListener("storage", refreshAuth);
    };
  }, []);

  const isAuthenticated = Boolean(currentUserId);

  const requireAuth = (action) => {
    if (isAuthenticated) return true;
    setGuestPrompt(action);
    return false;
  };

  useEffect(() => { store.open = null; }, []);
  useEffect(() => { store.favs = favs; }, [favs]);

  // Saved items are account data now, so restore the user's favorites from MySQL.
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) return () => { active = false; };

    fetch(apiUrl("/api/profile/favorites"), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data.error || 'Could not load saved items.');
        if (active && Array.isArray(data)) {
          const next = new Set(data.map((product) => product.id));
          setFavs(next);
          store.favs = next;
        }
      })
      .catch((error) => console.error('Failed to load saved items:', error));

    return () => { active = false; };
  }, []);

  // Sync hash routing on load and changes
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace(/^#\/?/, "");
      if (["home", "listings", "transactions", "transaction", "messages", "profile", "admin", "about"].includes(hash)) {
        setView(hash);
      }
    };
    window.addEventListener("hashchange", handleHash);
    if (window.location.hash) handleHash();
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  // Fetch products or transactions based on view
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');

        if (view === 'transactions') {
          const res = await fetch(apiUrl("/api/transactions"), {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
          });
          if (res.ok) {
            const data = await res.json();
            setTransactions(data);
          }
        } else if (["home", "listings"].includes(view)) {
          let url = apiUrl("/api/products");
          if (view === 'listings') {
            url = apiUrl("/api/products/my-listings");
          }

          const res = await fetch(url, {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
          });

          if (res.ok) {
            const data = await res.json();
            const formatted = data.map(p => ({
              id: p.id,
              name: p.title,
              desc: p.description,
              price: parseFloat(p.price),
              category: p.category,
              condition: p.condition || 'Good',
              images: Array.isArray(p.images) ? p.images : [],
              seller: p.seller, // Pass the whole seller object or name
              sellerId: p.sellerId || p.userId || p.seller?.id, // Explicitly map seller ID
              userId: p.userId,
              mine: view === 'listings' ? true : false,
              status: p.status,
              listingFeeWaived: Boolean(p.listingFeeWaived),
              listingFeeTier: p.listingFeeTier ?? null,
              approvedPrice: p.approvedPrice ?? null,
              isCompleted: p.status === 'sold' || p.status === 'completed',
              listingFees: p.listingFees || [],
              listingPayments: p.listingPayments || [],
              rejectionReason: p.rejectionReason || "",
              paymentStatus: p.listingPayments?.[0]?.status || null,
              paymentReviewNote: p.listingPayments?.[0]?.reviewNote || null,
              createdAt: p.createdAt
            }));
            setItems(formatted);
          }
        }
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (["home", "listings", "transactions"].includes(view)) {
      fetchData();
    }
  }, [view, category]);

  const toggleFav = async (id) => {
    if (!requireAuth("save items to your account")) return;

    const wasSaved = favs.has(id);
    const previous = favs;
    const next = new Set(favs);
    if (wasSaved) next.delete(id); else next.add(id);
    setFavs(next);
    store.favs = next;

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(apiUrl(`/api/profile/favorites/${id}`), {
        method: wasSaved ? 'DELETE' : 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not update saved items.');
    } catch (error) {
      setFavs(previous);
      store.favs = previous;
      alert(error.message);
    }
  };

  const handleDeleteListing = async (productId) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(apiUrl(`/api/products/${productId}`), {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete listing.");

      setItems((prev) => prev.filter((item) => item.id !== productId));
    } catch (err) {
      alert(err.message);
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const price = PRICES.find((p) => p.id === filters.price);
    let list = items.filter((i) =>
      (view === "listings" ? i.mine : true) &&
      (category === "All" || i.category === category) &&
      price.test(i.price) &&
      (filters.condition === "Any" || i.condition === filters.condition) &&
      (!q || [i.name, i.desc, i.category, i.seller?.fullName, i.seller?.email].filter(Boolean).some((s) => s.toLowerCase().includes(q)))
    );
    if (filters.sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    else if (filters.sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    else list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(new Date(a.createdAt)));
    return list;
  }, [items, view, category, query, filters]);

  // Update URL hash when navigating tabs
  const go = (v) => {
    if (!["home", "about"].includes(v) && !requireAuth("access your account")) return;

    window.location.hash = `#/${v}`;
    setShowFilter(false);
  };

  const reset = () => { setCategory("All"); setQuery(""); setFilters(DEFAULT_FILTERS); };
  const isGrid = ["home", "listings"].includes(view);
  const [title, sub] = TITLES[view] || TITLES.home;

  const emptyFor = {
    listings: !items.length ? ["You haven't listed anything", "Post your first item to start selling to fellow students.", "+ Sell an Item", () => setSell(true)] : null,
    transactions: !transactions.length ? ["No transactions yet", "Active campus meetup purchases will appear here.", "Browse Marketplace", () => go("home")] : null,
  }[view] || ["No items found", "Try searching for something else or choose another category.", "Browse All Items", () => { reset(); go("home"); }];

  const openPaymentModal = async (item) => {
    setPaymentListing(item);
    setPaymentInfo(null);
    setPaymentError("");
    setPaymentForm({ walletProvider: "", senderName: "", referenceNumber: "", proof: null });
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(apiUrl(`/api/listing-payments/${item.id}/instructions`), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load payment instructions.");
      setPaymentInfo(data);
      setPaymentForm((prev) => ({ ...prev, walletProvider: data.instructions?.provider || "" }));
    } catch (err) {
      setPaymentError(err.message);
    }
  };

  const submitListingPayment = async (event) => {
    event.preventDefault();
    if (!paymentListing || !paymentForm.proof || !paymentForm.referenceNumber.trim() || !paymentForm.walletProvider.trim()) {
      setPaymentError("Select your receipt and enter the e-wallet and reference details.");
      return;
    }
    setPaymentLoading(true);
    setPaymentError("");
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const body = new FormData();
      body.append('walletProvider', paymentForm.walletProvider);
      body.append('senderName', paymentForm.senderName);
      body.append('referenceNumber', paymentForm.referenceNumber);
      body.append('proof', paymentForm.proof);
      const res = await fetch(apiUrl(`/api/listing-payments/${paymentListing.id}`), {
        method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit payment proof.");
      setItems((prev) => prev.map((item) => item.id === paymentListing.id ? { ...item, status: 'payment_submitted', paymentStatus: 'submitted' } : item));
      setPaymentListing(null);
      alert("Payment proof submitted. Your listing will become public after admin verification.");
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setPaymentLoading(false);
    }
  };

  // If viewing messages, delegate directly to MessagesPage
  if (view === "messages") {
    return <MessagesPage />;
  }

  // If viewing transaction, delegate directly to TransactionPage
  if (view === "transaction") {
    return <TransactionPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Navbar query={query} setQuery={setQuery} onNav={go} />
      <div className="mx-auto flex max-w-[1500px]">
        <Sidebar view={view} onNav={go} />
        <main className="min-w-0 flex-1 px-4 pb-28 pt-8 sm:px-8 lg:pb-12">
          <div className="mx-auto max-w-[1200px]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
                <p className="mt-1.5 text-sm text-slate-500">{sub}</p>
              </div>
              <button onClick={() => {
                if (requireAuth("sell an item")) setSell(true);
              }} style={{ background: NAVY_LIGHT }}
                className="flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow-md shadow-[#2b47a3]/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2b47a3]/30">
                <Plus size={18} /> Sell an Item
              </button>
            </div>

            {isGrid ? (
              <>
                <div className="mt-7 flex items-start gap-3">
                  <div className="min-w-0 flex-1"><CategoryFilter category={category} setCategory={setCategory} /></div>
                  <div className="relative shrink-0">
                    <button onClick={() => setShowFilter((s) => !s)} aria-expanded={showFilter}
                      className="flex h-[38px] items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm focus:outline-none focus-visible:ring-4 focus-visible:ring-[#2b47a3]/20">
                      <SlidersHorizontal size={16} /> Filter
                      {(filters.price !== "any" || filters.condition !== "Any" || filters.sort !== "newest") && <span className="h-2 w-2 rounded-full" style={{ background: NAVY_LIGHT }} />}
                    </button>
                    {showFilter && <FilterPanel category={category} setCategory={setCategory} filters={filters} setFilters={setFilters} onClose={() => setShowFilter(false)} />}
                  </div>
                </div>
                <p className="mt-5 text-sm text-slate-400" aria-live="polite">{loading ? "Loading…" : `${shown.length} item${shown.length === 1 ? "" : "s"}${query ? ` for “${query}”` : ""}`}</p>
                <div className="mt-3">
                  {loading ? <LoadingSkeleton />
                    : shown.length ? <ProductGrid
                        items={shown}
                        favs={favs}
                        onFav={toggleFav}
                        onOpen={setSelected}
                        onDelete={handleDeleteListing}
                        onPayListing={openPaymentModal}
                      />
                    : <EmptyState title={emptyFor[0]} text={emptyFor[1]} action={emptyFor[2]} onAction={emptyFor[3]} />}
                </div>
              </>
            ) : view === "transactions" ? (
              <div className="mt-8 space-y-4">
                {loading ? (
                  <p className="text-sm text-slate-500 animate-pulse">Loading transactions...</p>
                ) : transactions.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {transactions.map((tx) => {
                      const transactionStatus = String(tx.status || "placed").trim().toLowerCase();
                      const statusBadgeClass = TRANSACTION_STATUS_BADGES[transactionStatus] || DEFAULT_TRANSACTION_STATUS_BADGE;
                      const transactionSellerId = tx.sellerId || tx.seller?.id || tx.product?.sellerId || tx.product?.seller?.id;
                      const isSeller = Boolean(
                        currentUserId &&
                        transactionSellerId &&
                        String(currentUserId) === String(transactionSellerId)
                      );

                      return (
                      <div key={tx.id || tx.trackingCode} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-blue-900 bg-blue-50 px-2.5 py-1 rounded-full">{tx.trackingCode}</span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${statusBadgeClass}`}
                            aria-label={`Transaction status: ${transactionStatus}`}
                          >
                            {transactionStatus.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">{tx.product?.title || "Marketplace Item"}</h3>
                          <p className="text-sm font-bold text-slate-800 mt-0.5">₱{parseFloat(tx.product?.price || 0).toFixed(2)}</p>
                        </div>
                        <p className="text-xs text-slate-500">Meetup: {tx.location || "AdNU Campus"} ({tx.meetupDate || "TBD"})</p>
                        <button
                          onClick={() => {
                            const activeId = tx.id || tx.trackingCode;
                            store.txId = activeId;
                            store.tx = tx.product;
                            store.txStatus = tx.status;
                            localStorage.setItem('adnu_active_txId', activeId);
                            window.location.hash = "#/transaction";
                          }}
                          style={{ background: NAVY_LIGHT }}
                          className="w-full mt-2 h-10 rounded-xl text-xs font-semibold text-white transition hover:brightness-110"
                        >
                          {isSeller ? "View Transaction & Approve" : "View Transaction"}
                        </button>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState icon={Package} title={emptyFor[0]} text={emptyFor[1]} action={emptyFor[2]} onAction={emptyFor[3]} />
                )}
              </div>
            ) : (
              <div className="mt-8">
                {view === "admin" ? (
                  <AdminPage />
                ) : view === "about" ? (
                  <div className="mt-8 space-y-5">
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-900">
                        <Info size={25} />
                      </div>

                      <h2 className="text-xl font-semibold text-slate-900">
                        A marketplace built as a student project.
                      </h2>

                      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                        AdNU Trade is an online marketplace developed as part of ITMC233 academic coursework.
                        It provides a platform where members of the Ateneo de Naga University community can
                        discover items, connect with other users, and arrange transactions.
                      </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                      <h2 className="text-lg font-semibold text-slate-900">
                        An independent academic project
                      </h2>

                      <p className="mt-3 text-sm leading-7 text-slate-600">
                        AdNU Trade is independently developed and operated by its student project team.
                        It is an academic project and is not an official university platform or service.
                      </p>

                      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-900">
                          University affiliation disclaimer
                        </p>
                        <p className="mt-2 text-sm leading-6 text-amber-800">
                          AdNU Trade is not owned, operated, administered, sponsored, endorsed, or
                          affiliated with Ateneo de Naga University. The University's name is used
                          only to describe the intended community.
                        </p>
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                      <h2 className="text-lg font-semibold text-slate-900">
                        What you can do here
                      </h2>

                      <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                        <li>• Discover items listed by other users.</li>
                        <li>• List items you want to sell.</li>
                        <li>• Save products and manage your listings.</li>
                        <li>• Communicate with buyers and sellers.</li>
                        <li>• Arrange transactions with other users.</li>
                      </ul>
                    </section>
                  </div>
                ) : (
                  <EmptyState icon={User} title="Profile coming soon" text="Your student profile page is the next screen to build." action="Back to Home" onAction={() => go("home")} />
                )}
              </div>
            )}
          </div>
        </main>
      </div>
      <BottomNav view={view} onNav={go} />

      {showWelcome && (
        <Modal onClose={dismissWelcome}>
          <div className="p-6 sm:p-7">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-900">
              <Info size={24} />
            </div>

            <h2 className="text-xl font-semibold text-slate-900">
              Welcome to AdNU Trade!
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              AdNU Trade is an independent student-developed academic project created for ITMC233.
            </p>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              It is not owned, operated, administered, sponsored, endorsed, or affiliated with
              Ateneo de Naga University. The University's name is used only to describe the
              community this project is intended to serve.
            </p>

            <button
              onClick={dismissWelcome}
              className="mt-6 h-11 w-full rounded-xl bg-blue-900 font-semibold text-white transition hover:bg-blue-800"
            >
              Got it
            </button>
          </div>
        </Modal>
      )}

      {selected && !chat && (
        <ProductDetails
          item={selected}
          fav={favs.has(selected.id)}
          onFav={() => toggleFav(selected.id)}
          onMessage={(item, mode) => {
            if (!requireAuth(mode === "offer" ? "make an offer" : "message the seller")) return;
            setSelected(null);
            setChat({ item, mode });
          }}
          onBuy={(i) => {
            if (!requireAuth("buy this item")) return;

            localStorage.removeItem('adnu_active_txId');
            store.tx = i;
            store.txId = null;
            store.txStatus = "placed";
            localStorage.setItem('adnu_active_item', JSON.stringify(i));
            window.location.hash = "#/transaction";
          }}
          onClose={() => setSelected(null)}
        />
      )}
      {chat && <MessageSeller item={chat.item} mode={chat.mode} onBack={() => { setSelected(chat.item); setChat(null); }} onClose={() => setChat(null)} />}

      {guestPrompt && (
        <Modal onClose={() => setGuestPrompt("")}>
          <div className="p-6 sm:p-7">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-900">
              <User size={24} />
            </div>

            <h2 className="text-xl font-semibold text-slate-900">
              Join AdNU Trade!
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sign in or create an account to {guestPrompt}.
              You can continue browsing the marketplace without an account.
            </p>

            <div className="mt-6 space-y-3">
              <button
                onClick={() => {
                  setGuestPrompt("");
                  window.location.hash = "#/login";
                }}
                className="h-11 w-full rounded-xl bg-blue-900 font-semibold text-white transition hover:bg-blue-800"
              >
                Log in
              </button>

              <button
                onClick={() => {
                  setGuestPrompt("");
                  window.location.hash = "#/register";
                }}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Create an account
              </button>

              <button
                onClick={() => setGuestPrompt("")}
                className="w-full py-2 text-sm font-medium text-slate-500 hover:text-slate-700"
              >
                Continue browsing
              </button>
            </div>
          </div>
        </Modal>
      )}

      {sell && (
        <SellModal
          onClose={() => setSell(false)}
          onAdd={async (formData, submissionKey) => {
            if (!requireAuth("sell an item")) {
              throw new Error("Please sign in to submit a listing.");
            }

            const token = localStorage.getItem('token') || sessionStorage.getItem('token');

            const res = await fetch(apiUrl("/api/products"), {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Idempotency-Key': submissionKey,
              },
              body: formData,
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
              throw new Error(data.error || 'Failed to submit listing.');
            }

            clearListingSubmissionKey('home', submissionKey);
            setSell(false);
            go("listings");

            return data;
          }}
        />
      )}

      {paymentListing && (
        <Modal onClose={() => setPaymentListing(null)} wide>
          <form onSubmit={submitListingPayment} className="space-y-4 p-6 sm:p-7">
            <h2 className="text-lg font-semibold text-slate-900">Pay your listing fee</h2>
            <p className="text-sm text-slate-500">{paymentListing.name}</p>
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Assigned listing fee</p>
              <p className="mt-1 text-2xl font-bold text-blue-950">₱{Number(paymentInfo?.amount ?? paymentListing.listingFees?.find((fee) => fee.status === 'accepted')?.proposedFee ?? 0).toFixed(2)}</p>{paymentListing.listingFeeTier && <p className="mt-1 text-xs text-blue-800">Automatically assigned · Tier {paymentListing.listingFeeTier}</p>}
              <div className="mt-3 space-y-1 text-sm text-blue-950">
                <p><strong>E-wallet:</strong> {paymentInfo?.instructions?.provider || "Set by school admin"}</p>
                <p><strong>Account name:</strong> {paymentInfo?.instructions?.accountName || "Ask the administrator"}</p>
                <p><strong>Account number:</strong> {paymentInfo?.instructions?.accountNumber || "Not configured yet"}</p>
              </div>
              {!paymentInfo?.instructions?.accountNumber && <p className="mt-2 text-xs text-blue-800">The administrator has not configured the receiving e-wallet details. Please contact the admin before transferring.</p>}
            </div>
            <label className="block text-sm font-medium text-slate-700">E-wallet provider
              <input required value={paymentForm.walletProvider} onChange={(e) => setPaymentForm((p) => ({ ...p, walletProvider: e.target.value }))} placeholder="GCash, Maya, etc." className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Sender/account name (optional)
              <input value={paymentForm.senderName} onChange={(e) => setPaymentForm((p) => ({ ...p, senderName: e.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Transfer reference number
              <input required value={paymentForm.referenceNumber} onChange={(e) => setPaymentForm((p) => ({ ...p, referenceNumber: e.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 px-3" />
            </label>
            <label className="block text-sm font-medium text-slate-700">Transfer receipt / screenshot (max 5 MB)
              <input required type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setPaymentForm((p) => ({ ...p, proof: e.target.files?.[0] || null }))} className="mt-1.5 block w-full text-sm" />
            </label>
            {paymentError && <p className="text-sm text-red-600">{paymentError}</p>}
            <p className="text-xs text-slate-500">Your listing stays private while an admin checks the reference number and transfer proof. Never upload your e-wallet password or OTP.</p>
            <button disabled={paymentLoading || !paymentInfo?.instructions?.accountNumber} className="h-11 w-full rounded-xl bg-blue-900 font-semibold text-white disabled:opacity-50">{paymentLoading ? "Submitting..." : "Submit payment proof"}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}