"use client";

import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  Star,
  Trash2,
  Truck,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatPhp,
  paymentMethodLabel,
} from "@/lib/format";
import type {
  AdminPaymentSummary,
  CollectionTag,
  FulfillmentStatus,
  OrderRecord,
  PaymentMethodConfig,
  PaymentStatus,
  Product,
  ProductReview,
  StoreSettings,
} from "@/lib/types";

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  "Awaiting Payment",
  "Awaiting Receipt",
  "Payment Verification",
  "Payment Confirmed",
  "Payment Rejected",
];

const FULFILLMENT_STATUS_OPTIONS: FulfillmentStatus[] = [
  "Order Placed",
  "Preparing Parcel",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

function StatusBadge({ status }: { status: PaymentStatus }) {
  const cls =
    status === "Payment Confirmed"
      ? "border-emerald-700/60 bg-emerald-950/25 text-emerald-500"
      : status === "Payment Rejected"
        ? "border-red-800/60 bg-red-950/25 text-red-500"
        : status === "Payment Verification"
          ? "border-[#C5A15A]/70 theme-gold-soft theme-gold"
          : "theme-border-strong theme-surface-2 theme-ink-muted";

  return (
    <span
      className={`inline-block px-2.5 py-1 border text-[10px] font-semibold uppercase tracking-[0.16em] ${cls}`}
    >
      {status}
    </span>
  );
}

export function AdminDashboardClient({
  initialAuthenticated,
  initialEmail,
}: {
  initialAuthenticated: boolean;
  initialEmail?: string;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [adminEmail, setAdminEmail] = useState(initialEmail || "");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard tabs
  const [activeTab, setActiveTab] = useState<
    "orders" | "payments" | "products" | "reviews"
  >("orders");

  // Data state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [summary, setSummary] = useState<AdminPaymentSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [fulfillmentDraft, setFulfillmentDraft] =
    useState<FulfillmentStatus>("Order Placed");
  const [courierDraft, setCourierDraft] = useState("");
  const [trackingNumberDraft, setTrackingNumberDraft] = useState("");
  const [trackingUrlDraft, setTrackingUrlDraft] = useState("");
  const [shippingNoteDraft, setShippingNoteDraft] = useState("");
  const [savingOrder, setSavingOrder] = useState(false);

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(
    []
  );
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  const loadOrders = useCallback(async () => {
    const res = await fetch(
      `/api/admin/orders?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(searchQuery)}`
    );
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const json = await res.json();
    if (res.ok) {
      setOrders(json.orders || []);
      setSummary(json.summary || null);
    }
  }, [statusFilter, searchQuery]);

  const loadConfigAndCatalog = useCallback(async () => {
    const [pmRes, setRes, prodRes, revRes] = await Promise.all([
      fetch("/api/admin/payment-methods"),
      fetch("/api/admin/settings"),
      fetch("/api/admin/products"),
      fetch("/api/admin/reviews"),
    ]);
    if (pmRes.ok) {
      const pmJson = await pmRes.json();
      setPaymentMethods(pmJson.paymentMethods || []);
    }
    if (setRes.ok) {
      const setJson = await setRes.json();
      setSettings(setJson.settings || null);
    }
    if (prodRes.ok) {
      const prodJson = await prodRes.json();
      setProducts(prodJson.products || []);
    }
    if (revRes.ok) {
      const revJson = await revRes.json();
      setReviews(revJson.reviews || []);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    const t = setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => clearTimeout(t);
  }, [authenticated, loadOrders]);

  useEffect(() => {
    if (!authenticated) return;
    const t = setTimeout(() => {
      void loadConfigAndCatalog();
    }, 0);
    return () => clearTimeout(t);
  }, [authenticated, loadConfigAndCatalog]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Invalid credentials.");
        setLoggingIn(false);
        return;
      }
      setAuthenticated(true);
      setAdminEmail(json.email);
      setLoginPassword("");
    } catch {
      setLoginError("Login request failed.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthenticated(false);
    setAdminEmail("");
  }

  async function handleUpdateOrderStatus(
    orderRef: string,
    newStatus: PaymentStatus
  ) {
    setSavingOrder(true);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderRef)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentStatus: newStatus,
            adminNotes: notesDraft,
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.order) {
        setSelectedOrder(json.order);
        await loadOrders();
        notify(`Order ${orderRef} updated to ${newStatus}.`);
      }
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleUpdateParcelStatus(
    orderRef: string,
    overrideStatus?: FulfillmentStatus
  ) {
    const nextFulfillment = overrideStatus ?? fulfillmentDraft;
    setSavingOrder(true);
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderRef)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fulfillmentStatus: nextFulfillment,
            courierName: courierDraft,
            trackingNumber: trackingNumberDraft,
            trackingUrl: trackingUrlDraft,
            shippingUpdateNote: shippingNoteDraft,
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.order) {
        setSelectedOrder(json.order);
        setFulfillmentDraft(json.order.fulfillmentStatus);
        await loadOrders();
        notify(`Parcel status for ${orderRef} updated to ${nextFulfillment}.`);
      }
    } finally {
      setSavingOrder(false);
    }
  }

  async function uploadAsset(
    file: File,
    bucket: "qr" | "products" | "editorial"
  ): Promise<string | null> {
    const fd = new FormData();
    fd.append("bucket", bucket);
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || "Upload failed.");
      return null;
    }
    return json.url as string;
  }

  async function handleSavePaymentMethod(method: PaymentMethodConfig) {
    const res = await fetch("/api/admin/payment-methods", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(method),
    });
    if (res.ok) {
      await loadConfigAndCatalog();
      notify(`${method.label} settings saved.`);
    }
  }

  async function handleSaveSettings(nextSettings: StoreSettings) {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextSettings),
    });
    if (res.ok) {
      const json = await res.json();
      setSettings(json.settings);
      notify("Store & Google Form settings saved.");
    }
  }

  async function handleSaveProduct(product: Product) {
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(product),
    });
    const json = await res.json();
    if (res.ok) {
      setEditingProduct(null);
      await loadConfigAndCatalog();
      notify(`Saved ${json.product.name}.`);
    } else {
      notify(json.error || "Failed to save product.");
    }
  }

  async function handleDeleteProduct(id: string) {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadConfigAndCatalog();
      notify("Product removed.");
    }
  }

  async function handleDeleteReview(id: string) {
    const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadConfigAndCatalog();
      notify("Buyer review deleted.");
    }
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen theme-canvas pt-36 pb-24 px-5 flex items-start justify-center">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md border theme-border theme-surface p-8 space-y-6"
        >
          <div className="space-y-2 border-b theme-border pb-4">
            <p className="text-[11px] uppercase tracking-[0.26em] theme-gold">
              SNAG Worldwide &middot; Authorized Personnel
            </p>
            <h1 className="font-display text-4xl font-extrabold uppercase">
              Owner Admin Portal
            </h1>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@snagworldwide.com"
                className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
              />
            </div>
          </div>

          {loginError && (
            <p className="text-xs text-red-500 border border-red-900/50 bg-red-950/20 p-3">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors cursor-pointer"
          >
            {loggingIn ? "Signing In..." : "Sign In to Dashboard"}
          </button>
        </form>
      </div>
    );
  }

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://your-domain.com";

  const appsScriptSnippet = `// Paste inside Extensions -> Apps Script in the Google Sheet linked to your Google Form
function onFormSubmit(e) {
  var nv = e.namedValues || {};
  var pick = function(keys) {
    for (var i = 0; i < keys.length; i++) {
      if (nv[keys[i]] && nv[keys[i]][0]) return nv[keys[i]][0];
    }
    return "";
  };
  var payload = {
    orderRef: pick(["Order Reference Number", "Order Ref", "Order Reference"]),
    transactionRef: pick(["Transaction Reference Number", "Transaction Reference", "Reference Number"]),
    paymentDate: pick(["Payment Date", "Date"]),
    amountPaid: pick(["Amount Paid", "Amount"]),
    receiptUrl: pick(["Payment Receipt Screenshot", "Receipt", "Upload Receipt"])
  };
  UrlFetchApp.fetch("${origin}/api/webhooks/google-form", {
    method: "post",
    contentType: "application/json",
    headers: { "x-snag-webhook-secret": "${settings?.webhookSecret || ""}" },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
}`;

  return (
    <div className="min-h-screen theme-canvas pt-28 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px] space-y-8">
        {/* Top Bar */}
        <div className="border-b theme-border pb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] theme-gold">
              SNAG Worldwide Operations &middot; {adminEmail}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase mt-1">
              Store Owner Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {settings?.googleSheetUrl && (
              <a
                href={settings.googleSheetUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 border border-[#C5A15A]/60 bg-[#15120B] text-[#C5A15A] text-[11px] uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#C5A15A] hover:text-[#080808] transition-colors"
              >
                Open Google Sheet <ExternalLink size={13} />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                loadOrders();
                loadConfigAndCatalog();
              }}
              className="px-4 py-2.5 border theme-border-strong text-xs uppercase tracking-[0.18em] theme-ink-soft hover:opacity-75 inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2.5 border theme-border-strong text-xs uppercase tracking-[0.18em] theme-ink-muted hover:text-red-500 inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 border border-[#C5A15A] theme-surface px-5 py-3 text-xs uppercase tracking-[0.16em] theme-gold shadow-2xl">
            {toast}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b theme-border pb-4">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`px-5 py-3 text-xs uppercase tracking-[0.2em] border flex items-center gap-2 cursor-pointer ${
              activeTab === "orders"
                ? "bg-[#C5A15A] text-[#080808] border-[#C5A15A] font-bold"
                : "theme-surface theme-ink-soft theme-border-strong hover:border-[#C5A15A]/50"
            }`}
          >
            <Package size={15} /> Orders &amp; Payments
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("payments")}
            className={`px-5 py-3 text-xs uppercase tracking-[0.2em] border flex items-center gap-2 cursor-pointer ${
              activeTab === "payments"
                ? "bg-[#C5A15A] text-[#080808] border-[#C5A15A] font-bold"
                : "theme-surface theme-ink-soft theme-border-strong hover:border-[#C5A15A]/50"
            }`}
          >
            <QrCode size={15} /> QR Codes &amp; Google Form
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`px-5 py-3 text-xs uppercase tracking-[0.2em] border flex items-center gap-2 cursor-pointer ${
              activeTab === "products"
                ? "bg-[#C5A15A] text-[#080808] border-[#C5A15A] font-bold"
                : "theme-surface theme-ink-soft theme-border-strong hover:border-[#C5A15A]/50"
            }`}
          >
            <ImageIcon size={15} /> Products &amp; Media
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`px-5 py-3 text-xs uppercase tracking-[0.2em] border flex items-center gap-2 cursor-pointer ${
              activeTab === "reviews"
                ? "bg-[#C5A15A] text-[#080808] border-[#C5A15A] font-bold"
                : "theme-surface theme-ink-soft theme-border-strong hover:border-[#C5A15A]/50"
            }`}
          >
            <MessageSquare size={15} /> Buyer Reviews ({reviews.length})
          </button>
        </div>

        {/* TAB 1: ORDERS & PAYMENT MONITORING */}
        {activeTab === "orders" && (
          <div className="space-y-8">
            {/* 7 Required KPI Cards */}
            {summary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                  { label: "Total Orders", value: summary.totalOrders },
                  { label: "Awaiting Payment", value: summary.awaitingPayment },
                  { label: "Awaiting Receipt", value: summary.awaitingReceipt },
                  {
                    label: "For Verification",
                    value: summary.forVerification,
                    gold: true,
                  },
                  {
                    label: "Confirmed Payments",
                    value: summary.confirmedPayments,
                  },
                  { label: "Rejected Payments", value: summary.rejectedPayments },
                  {
                    label: "Verified Revenue",
                    value: formatPhp(summary.totalVerifiedRevenuePhp),
                    gold: true,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`border p-4 ${
                      kpi.gold
                        ? "border-[#C5A15A]/45 theme-gold-soft"
                        : "theme-border theme-surface"
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted">
                      {kpi.label}
                    </p>
                    <p
                      className={`font-display text-2xl sm:text-3xl font-bold mt-1 ${
                        kpi.gold ? "theme-gold" : "theme-ink"
                      }`}
                    >
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Search & Status Filter */}
            <div className="flex flex-col lg:flex-row gap-4 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 theme-ink-muted"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Order Ref (SNAG-...), name, email, or Txn Ref..."
                  className="w-full theme-input border pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {["ALL", ...PAYMENT_STATUS_OPTIONS].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-2 text-[10px] uppercase tracking-[0.16em] border cursor-pointer ${
                      statusFilter === st
                        ? "border-[#C5A15A] bg-[#C5A15A] text-[#080808] font-bold"
                        : "theme-border-strong theme-surface theme-ink-soft"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="border theme-border theme-surface overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b theme-border theme-surface-2 text-[10px] uppercase tracking-[0.2em] theme-ink-muted">
                  <tr>
                    <th className="py-3.5 px-4">Order Ref</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Items</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Total</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4">Parcel</th>
                    <th className="py-3.5 px-4">Receipt</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y theme-border">
                  {orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="py-14 text-center text-xs uppercase tracking-[0.2em] theme-ink-muted"
                      >
                        No orders found matching the current filter.
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr
                        key={order.id}
                        className="hover:opacity-90 transition-opacity"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs theme-ink">
                          {order.orderRef}
                          <span className="block text-[10px] theme-ink-muted font-sans">
                            {formatDateTime(order.createdAt)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="theme-ink font-medium block">
                            {order.customerName}
                          </span>
                          <span className="text-xs theme-ink-muted">
                            {order.customerEmail}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs theme-ink-soft">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {paymentMethodLabel(order.paymentMethod)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold theme-ink">
                          {formatPhp(order.totalPhp)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="inline-block px-2 py-0.5 border theme-border-strong theme-surface-2 text-[10px] uppercase tracking-wider theme-ink">
                            {order.fulfillmentStatus}
                          </span>
                          {order.trackingNumber && (
                            <span className="block font-mono text-[10px] theme-gold mt-0.5">
                              {order.trackingNumber}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {order.receiptUrl ? (
                            <a
                              href={order.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="theme-gold hover:underline inline-flex items-center gap-1"
                            >
                              View <ExternalLink size={11} />
                            </a>
                          ) : order.receiptTransactionRef ? (
                            <span className="font-mono theme-gold">
                              {order.receiptTransactionRef}
                            </span>
                          ) : (
                            <span className="theme-ink-muted">None</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrder(order);
                              setNotesDraft(order.adminNotes || "");
                              setFulfillmentDraft(order.fulfillmentStatus);
                              setCourierDraft(order.courierName || "");
                              setTrackingNumberDraft(order.trackingNumber || "");
                              setTrackingUrlDraft(order.trackingUrl || "");
                              setShippingNoteDraft(order.shippingUpdateNote || "");
                            }}
                            className="px-3 py-1.5 border border-[#C5A15A]/50 theme-gold text-[10px] uppercase tracking-[0.18em] hover:bg-[#C5A15A] hover:text-[#080808] cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: PAYMENT QR CODES & GOOGLE FORM CONFIG */}
        {activeTab === "payments" && (
          <div className="space-y-10">
            <section className="space-y-5">
              <div>
                <h2 className="font-display text-3xl font-bold uppercase">
                  Payment Methods &amp; Official QR Codes
                </h2>
                <p className="text-xs text-[#9A968E] mt-1">
                  Toggle available Philippine payment methods and upload your
                  actual QR code images. Customers only see real uploaded QR
                  codes.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {paymentMethods.map((method) => (
                  <PaymentMethodEditorCard
                    key={`${method.code}-${method.updatedAt}`}
                    method={method}
                    onUploadQr={(file) => uploadAsset(file, "qr")}
                    onSave={handleSavePaymentMethod}
                  />
                ))}
              </div>
            </section>

            {/* Google Form + Sheet + Shipping Settings */}
            {settings && (
              <StoreSettingsEditor
                key={JSON.stringify(settings)}
                settings={settings}
                appsScriptSnippet={appsScriptSnippet}
                copiedScript={copiedScript}
                onCopyScript={() => {
                  navigator.clipboard.writeText(appsScriptSnippet);
                  setCopiedScript(true);
                  setTimeout(() => setCopiedScript(false), 2000);
                }}
                onSave={handleSaveSettings}
              />
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS & MEDIA MANAGER */}
        {activeTab === "products" && (
          <div className="space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-bold uppercase">
                  Product Catalog &amp; Studio Photography
                </h2>
                <p className="text-xs text-[#9A968E] mt-1">
                  Replace starter studio placeholders with your actual product
                  front, back, detail, and model photos, or add new drops.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    id: "",
                    slug: "",
                    name: "",
                    subtitle: "",
                    category: "t-shirts",
                    collections: ["new-arrivals"],
                    pricePhp: 1890,
                    description: "",
                    details: ["300gsm 100% combed cotton"],
                    sizes: ["S", "M", "L", "XL", "XXL"],
                    colors: [{ name: "Obsidian Black", hex: "#080808" }],
                    images: {
                      front: "/placeholders/tee-front.svg",
                      back: "/placeholders/tee-back.svg",
                      detail: "/placeholders/tee-detail.svg",
                      model: "/placeholders/campaign-look-01.svg",
                    },
                    stock: 15,
                    isPlaceholder: false,
                    featuredOrder: products.length + 1,
                    createdAt: new Date().toISOString(),
                  })
                }
                className="px-5 py-3 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.2em] inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus size={15} /> Add Product
              </button>
            </div>

            {/* Product List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="border theme-border theme-surface p-4 flex gap-4"
                >
                  <img
                    src={prod.images.front}
                    alt={prod.name}
                    className="w-24 h-30 object-cover border theme-border bg-[#141414] shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.2em] theme-gold">
                          {prod.category}
                        </span>
                        {prod.isPlaceholder && (
                          <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 border theme-border-strong theme-ink-muted">
                            Placeholder
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-bold uppercase truncate mt-1">
                        {prod.name}
                      </h3>
                      <p className="text-xs theme-ink-muted">
                        {formatPhp(prod.pricePhp)} &middot; Stock: {prod.stock}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(prod)}
                        className="flex-1 py-2 border theme-border-strong text-[10px] uppercase tracking-[0.18em] theme-ink hover:border-[#C5A15A] cursor-pointer"
                      >
                        Edit / Upload Photos
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.id)}
                        className="p-2 border theme-border-strong theme-ink-muted hover:text-red-500 cursor-pointer"
                        aria-label={`Delete ${prod.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Editorial Campaign Photography Overrides */}
            {settings && (
              <div className="border theme-border theme-surface p-6 space-y-5">
                <h3 className="font-display text-2xl font-bold uppercase border-b theme-border pb-3">
                  Homepage &amp; Editorial Campaign Photography
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(
                    [
                      { key: "heroImageUrl", label: "Hero Banner" },
                      { key: "campaignImage1Url", label: "Campaign Look 01" },
                      { key: "campaignImage2Url", label: "Campaign Look 02" },
                      { key: "aboutImageUrl", label: "About Atelier Image" },
                    ] as const
                  ).map((slot) => (
                    <div
                      key={slot.key}
                      className="border theme-border theme-surface-2 p-3 space-y-3"
                    >
                      <p className="text-[10px] uppercase tracking-[0.2em] theme-gold">
                        {slot.label}
                      </p>
                      <img
                        src={settings[slot.key]}
                        alt={slot.label}
                        className="w-full h-36 object-cover border theme-border bg-[#0C0C0C]"
                      />
                      <label className="block text-center py-2 border theme-border-strong text-[10px] uppercase tracking-[0.18em] theme-ink hover:border-[#C5A15A] cursor-pointer">
                        Upload New Image
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadAsset(f, "editorial");
                            if (url) {
                              await handleSaveSettings({
                                ...settings,
                                [slot.key]: url,
                              });
                            }
                          }}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: BUYER REVIEWS MODERATION */}
        {activeTab === "reviews" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-3xl font-bold uppercase">
                Verified Buyer Reviews &amp; Comments
              </h2>
              <p className="text-xs theme-ink-muted mt-1">
                Review customer feedback, attached photos, and videos. Delete
                any unwanted or inappropriate comments below.
              </p>
            </div>

            {reviews.length === 0 ? (
              <div className="border theme-border theme-surface py-16 text-center text-xs uppercase tracking-[0.2em] theme-ink-muted">
                No buyer reviews submitted yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border theme-border theme-surface p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3 border-b theme-border pb-3">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.18em] theme-gold">
                            {rev.productName || rev.productId}
                          </p>
                          <p className="text-sm font-semibold theme-ink mt-0.5">
                            {rev.reviewerName}
                          </p>
                          <p className="text-[11px] font-mono theme-ink-muted">
                            {rev.orderRef}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-2 border border-red-800/50 text-red-400 hover:bg-red-900/30 cursor-pointer"
                          title="Delete this review"
                          aria-label={`Delete review by ${rev.reviewerName}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {rev.rating !== null ? (
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              size={13}
                              className={
                                n <= rev.rating!
                                  ? "fill-[#C5A15A] text-[#C5A15A]"
                                  : "theme-ink-muted opacity-35"
                              }
                            />
                          ))}
                          <span className="text-xs theme-ink-muted ml-1">
                            ({rev.rating}/5)
                          </span>
                        </div>
                      ) : (
                        <span className="inline-block text-[10px] uppercase tracking-[0.16em] theme-ink-muted border theme-border px-2 py-0.5">
                          No Star Rating
                        </span>
                      )}

                      {rev.comment && (
                        <p className="text-sm theme-ink-soft leading-relaxed">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      )}

                      {rev.imageUrls.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {rev.imageUrls.map((url) => (
                            <a
                              key={url}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="aspect-square border theme-border overflow-hidden bg-black block"
                            >
                              <img
                                src={url}
                                alt="Review attachment"
                                className="w-full h-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}

                      {rev.videoUrl && (
                        <video
                          src={rev.videoUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full max-h-48 border theme-border bg-black"
                        />
                      )}
                    </div>

                    <p className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted border-t theme-border pt-2">
                      {formatDateTime(rev.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ORDER VERIFICATION MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto border theme-border-strong theme-canvas p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between border-b theme-border pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] theme-gold">
                  Order &amp; Payment Verification
                </p>
                <h2 className="font-display text-3xl font-bold uppercase mt-0.5">
                  {selectedOrder.orderRef}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 theme-ink-muted hover:opacity-75 cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="border theme-border theme-surface p-4 space-y-1">
                <p className="text-[10px] uppercase tracking-[0.18em] theme-gold">
                  Customer &amp; Shipping
                </p>
                <p className="font-semibold theme-ink">
                  {selectedOrder.customerName}
                </p>
                <p className="text-xs theme-ink-muted">
                  {selectedOrder.customerEmail} &middot;{" "}
                  {selectedOrder.customerPhone}
                </p>
                <p className="text-xs theme-ink-soft pt-1">
                  {selectedOrder.shippingAddress}, {selectedOrder.shippingCity},{" "}
                  {selectedOrder.shippingProvince}{" "}
                  {selectedOrder.shippingPostal}
                </p>
                {selectedOrder.deliveryNotes && (
                  <p className="text-xs theme-ink-muted italic">
                    Note: {selectedOrder.deliveryNotes}
                  </p>
                )}
              </div>

              <div className="border theme-border theme-surface p-4 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.18em] theme-gold">
                  Payment Information
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs theme-ink-muted">Method</span>
                  <span className="text-xs font-semibold">
                    {paymentMethodLabel(selectedOrder.paymentMethod)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs theme-ink-muted">Order Total</span>
                  <span className="text-sm font-bold theme-gold">
                    {formatPhp(selectedOrder.totalPhp)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs theme-ink-muted">Current Status</span>
                  <StatusBadge status={selectedOrder.paymentStatus} />
                </div>
              </div>
            </div>

            {/* Ordered Items */}
            <div className="border theme-border theme-surface p-4 space-y-2.5">
              <p className="text-[10px] uppercase tracking-[0.18em] theme-gold">
                Ordered Products
              </p>
              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between text-xs border-b theme-border pb-2 last:border-0 last:pb-0"
                >
                  <span>
                    {item.productName} ({item.selectedSize}, {item.selectedColor}
                    ) &times; {item.quantity}
                  </span>
                  <span className="font-semibold">
                    {formatPhp(item.lineTotalPhp)}
                  </span>
                </div>
              ))}
            </div>

            {/* Submitted Receipt Panel */}
            <div className="border theme-border theme-surface p-4 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.18em] theme-gold">
                Submitted Payment Receipt
              </p>
              {selectedOrder.receiptSubmittedAt ? (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="theme-ink-muted block">Source</span>
                      <span className="theme-ink uppercase">
                        {selectedOrder.receiptSource || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="theme-ink-muted block">
                        Transaction Ref
                      </span>
                      <span className="font-mono theme-gold">
                        {selectedOrder.receiptTransactionRef || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="theme-ink-muted block">Payment Date</span>
                      <span className="theme-ink">
                        {selectedOrder.receiptPaymentDate || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="theme-ink-muted block">Amount Paid</span>
                      <span className="theme-ink">
                        {selectedOrder.receiptAmountPaid
                          ? formatPhp(selectedOrder.receiptAmountPaid)
                          : "—"}
                      </span>
                    </div>
                  </div>
                  {selectedOrder.receiptUrl && (
                    <div className="space-y-2">
                      <a
                        href={selectedOrder.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 theme-gold hover:underline"
                      >
                        Open Full Receipt Screenshot / File{" "}
                        <ExternalLink size={12} />
                      </a>
                      {selectedOrder.receiptUrl.startsWith("/api/uploads/") &&
                        !selectedOrder.receiptUrl.endsWith(".pdf") && (
                          <img
                            src={selectedOrder.receiptUrl}
                            alt="Submitted Receipt Screenshot"
                            className="max-h-72 border theme-border-strong object-contain bg-black"
                          />
                        )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs theme-ink-muted">
                  No payment receipt has been submitted for this order yet.
                </p>
              )}
            </div>

            {/* Internal Notes & Verification Actions */}
            <div className="space-y-3">
              <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                Internal Admin Notes
              </label>
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add verification notes, reference checks, or rejection reason..."
                className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
              />

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() =>
                    handleUpdateOrderStatus(
                      selectedOrder.orderRef,
                      "Payment Confirmed"
                    )
                  }
                  className="px-5 py-3 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 size={15} /> Approve &amp; Confirm Payment
                </button>
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() =>
                    handleUpdateOrderStatus(
                      selectedOrder.orderRef,
                      "Payment Rejected"
                    )
                  }
                  className="px-5 py-3 bg-red-800 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center gap-2 cursor-pointer"
                >
                  <XCircle size={15} /> Reject Payment
                </button>
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() =>
                    handleUpdateOrderStatus(
                      selectedOrder.orderRef,
                      selectedOrder.paymentStatus
                    )
                  }
                  className="px-5 py-3 border theme-border-strong text-xs uppercase tracking-[0.18em] theme-ink-soft hover:border-[#C5A15A] cursor-pointer"
                >
                  Save Note Only
                </button>
              </div>
            </div>

            {/* Parcel & Shipping Update Controls */}
            <div className="border-t theme-border pt-6 space-y-4">
              <div className="flex items-center gap-2">
                <Truck size={18} className="theme-gold" />
                <h3 className="font-display text-2xl font-bold uppercase">
                  Parcel &amp; Shipping Update (Visible to Buyer)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Parcel Status
                  </label>
                  <select
                    value={fulfillmentDraft}
                    onChange={(e) =>
                      setFulfillmentDraft(e.target.value as FulfillmentStatus)
                    }
                    className="w-full theme-input border px-3 py-2 text-sm"
                  >
                    {FULFILLMENT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Courier Name (e.g. J&amp;T Express, LBC, Flash)
                  </label>
                  <input
                    type="text"
                    value={courierDraft}
                    onChange={(e) => setCourierDraft(e.target.value)}
                    placeholder="J&T Express"
                    className="w-full theme-input border px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Tracking Number
                  </label>
                  <input
                    type="text"
                    value={trackingNumberDraft}
                    onChange={(e) => setTrackingNumberDraft(e.target.value)}
                    placeholder="780123456789"
                    className="w-full theme-input border px-3 py-2 text-sm font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Tracking URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={trackingUrlDraft}
                    onChange={(e) => setTrackingUrlDraft(e.target.value)}
                    placeholder="https://www.jtexpress.ph/..."
                    className="w-full theme-input border px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                  Customer Parcel Update Message
                </label>
                <textarea
                  rows={2}
                  value={shippingNoteDraft}
                  onChange={(e) => setShippingNoteDraft(e.target.value)}
                  placeholder="Your parcel has been picked up by the courier and is on the way."
                  className="w-full theme-input border px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() => handleUpdateParcelStatus(selectedOrder.orderRef)}
                  className="px-6 py-3 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#D4B475] cursor-pointer"
                >
                  Save Parcel Update
                </button>
                {fulfillmentDraft !== "Shipped" && (
                  <button
                    type="button"
                    disabled={savingOrder}
                    onClick={() =>
                      handleUpdateParcelStatus(
                        selectedOrder.orderRef,
                        "Shipped"
                      )
                    }
                    className="px-5 py-3 border border-[#C5A15A] theme-gold text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#C5A15A] hover:text-[#080808] cursor-pointer"
                  >
                    Mark as Shipped Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <ProductEditorModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onUpload={(file) => uploadAsset(file, "products")}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}

function PaymentMethodEditorCard({
  method,
  onUploadQr,
  onSave,
}: {
  method: PaymentMethodConfig;
  onUploadQr: (file: File) => Promise<string | null>;
  onSave: (m: PaymentMethodConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState(method);
  const [uploading, setUploading] = useState(false);

  return (
    <div className="border theme-border theme-surface p-6 space-y-4">
      <div className="flex items-center justify-between border-b theme-border pb-3">
        <div>
          <h3 className="font-display text-2xl font-bold uppercase">
            {draft.label}
          </h3>
          <span className="text-[10px] uppercase tracking-[0.2em] theme-ink-muted">
            Code: {draft.code}
          </span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
            className="accent-[#C5A15A]"
          />
          <span className="uppercase tracking-[0.16em] text-[11px] theme-gold">
            {draft.enabled ? "Enabled" : "Disabled"}
          </span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted block">
            Account / Store Name
          </label>
          <input
            type="text"
            value={draft.accountName}
            onChange={(e) =>
              setDraft({ ...draft, accountName: e.target.value })
            }
            className="w-full theme-input border px-3 py-2 text-sm focus:outline-none focus:border-[#C5A15A]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted block">
            Account Number (Optional)
          </label>
          <input
            type="text"
            value={draft.accountNumber}
            onChange={(e) =>
              setDraft({ ...draft, accountNumber: e.target.value })
            }
            className="w-full theme-input border px-3 py-2 text-sm focus:outline-none focus:border-[#C5A15A]"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted block">
          Payment Instructions
        </label>
        <textarea
          rows={2}
          value={draft.instructions}
          onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
          className="w-full theme-input border px-3 py-2 text-xs focus:outline-none focus:border-[#C5A15A]"
        />
      </div>

      {draft.requiresQr && (
        <div className="border theme-border theme-surface-2 p-4 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-28 theme-canvas border theme-border-strong flex items-center justify-center shrink-0 overflow-hidden">
            {draft.qrImageUrl ? (
              <img
                src={draft.qrImageUrl}
                alt={`${draft.label} QR`}
                className="w-full h-full object-contain bg-white p-1"
              />
            ) : (
              <span className="text-[10px] text-center theme-ink-muted px-2">
                No QR Uploaded
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2">
            <p className="text-xs theme-ink-soft">
              Upload your official {draft.label} QR code image (PNG/JPG/WEBP).
            </p>
            <div className="flex flex-wrap gap-2">
              <label className="px-4 py-2 border border-[#C5A15A] theme-gold text-[10px] uppercase tracking-[0.18em] hover:bg-[#C5A15A] hover:text-[#080808] cursor-pointer inline-flex items-center gap-1.5">
                <Upload size={12} />
                {uploading ? "Uploading..." : "Upload / Replace QR"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    const url = await onUploadQr(file);
                    setUploading(false);
                    if (url) {
                      const updated = { ...draft, qrImageUrl: url };
                      setDraft(updated);
                      await onSave(updated);
                    }
                  }}
                />
              </label>
              {draft.qrImageUrl && (
                <button
                  type="button"
                  onClick={async () => {
                    const updated = { ...draft, qrImageUrl: "" };
                    setDraft(updated);
                    await onSave(updated);
                  }}
                  className="px-3 py-2 border theme-border-strong text-[10px] uppercase tracking-[0.16em] theme-ink-muted hover:text-red-500 cursor-pointer"
                >
                  Clear QR
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => onSave(draft)}
        className="w-full py-3 theme-surface-2 border theme-border-strong text-xs font-semibold uppercase tracking-[0.2em] theme-ink hover:border-[#C5A15A] cursor-pointer"
      >
        Save {draft.label} Configuration
      </button>
    </div>
  );
}

function StoreSettingsEditor({
  settings,
  appsScriptSnippet,
  copiedScript,
  onCopyScript,
  onSave,
}: {
  settings: StoreSettings;
  appsScriptSnippet: string;
  copiedScript: boolean;
  onCopyScript: () => void;
  onSave: (s: StoreSettings) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);

  return (
    <section className="border theme-border theme-surface p-6 sm:p-8 space-y-6">
      <div className="flex items-center gap-3 border-b theme-border pb-4">
        <Settings size={20} className="theme-gold" />
        <div>
          <h2 className="font-display text-3xl font-bold uppercase">
            Google Form, Google Sheet &amp; Shipping Configuration
          </h2>
          <p className="text-xs theme-ink-muted">
            Connect your Google Form for receipt submissions and link the
            destination Google Sheet for monitoring.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
            Google Form URL (Responder Link)
          </label>
          <input
            type="url"
            value={draft.googleFormUrl}
            onChange={(e) =>
              setDraft({ ...draft, googleFormUrl: e.target.value })
            }
            placeholder="https://docs.google.com/forms/d/e/.../viewform"
            className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
            Linked Google Sheet URL (For Owner Monitoring)
          </label>
          <input
            type="url"
            value={draft.googleSheetUrl}
            onChange={(e) =>
              setDraft({ ...draft, googleSheetUrl: e.target.value })
            }
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
            Flat Shipping Fee (PHP)
          </label>
          <input
            type="number"
            value={draft.shippingFeePhp}
            onChange={(e) =>
              setDraft({ ...draft, shippingFeePhp: Number(e.target.value) })
            }
            className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
            Free Shipping Threshold (PHP)
          </label>
          <input
            type="number"
            value={draft.freeShippingThresholdPhp}
            onChange={(e) =>
              setDraft({
                ...draft,
                freeShippingThresholdPhp: Number(e.target.value),
              })
            }
            className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
          />
        </div>
      </div>

      {/* Prefill Entry IDs */}
      <div className="border theme-border theme-surface-2 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs uppercase tracking-[0.18em] theme-gold font-semibold">
            Google Form Prefill Field IDs (Optional, e.g. entry.123456789)
          </p>
          <label className="inline-flex items-center gap-2 text-xs theme-ink-soft cursor-pointer">
            <input
              type="checkbox"
              checked={draft.googleFormRequiresSignin}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  googleFormRequiresSignin: e.target.checked,
                })
              }
              className="accent-[#C5A15A]"
            />
            Show Google Sign-In Notice for File Upload
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(
            [
              { key: "orderRef", label: "Order Reference Entry" },
              { key: "fullName", label: "Full Name Entry" },
              { key: "email", label: "Email Entry" },
              { key: "paymentMethod", label: "Payment Method Entry" },
              { key: "amountPaid", label: "Amount Paid Entry" },
            ] as const
          ).map((field) => (
            <div key={field.key} className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider theme-ink-muted block">
                {field.label}
              </label>
              <input
                type="text"
                value={draft.googleFormPrefillEntries[field.key]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    googleFormPrefillEntries: {
                      ...draft.googleFormPrefillEntries,
                      [field.key]: e.target.value,
                    },
                  })
                }
                placeholder="entry.12345678"
                className="w-full theme-input border px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#C5A15A]"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Apps Script Webhook Guide */}
      <div className="border theme-border theme-surface-2 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] theme-gold font-semibold">
              Google Sheet &rarr; Store Real-Time Webhook (Apps Script)
            </p>
            <p className="text-xs theme-ink-muted mt-0.5">
              Attach an <code className="theme-ink">onFormSubmit</code> trigger
              in your linked Google Sheet so Google Form submissions
              automatically move orders to{" "}
              <strong className="theme-ink">Payment Verification</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyScript}
            className="px-3.5 py-2 border border-[#C5A15A]/60 theme-gold text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Copy size={12} /> {copiedScript ? "Copied" : "Copy Script"}
          </button>
        </div>
        <pre className="bg-[#080808] text-[#C9C4BA] border border-[#222] p-3 text-[11px] font-mono overflow-x-auto">
          {appsScriptSnippet}
        </pre>
      </div>

      <button
        type="button"
        onClick={() => onSave(draft)}
        className="px-8 py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors cursor-pointer"
      >
        Save Integration &amp; Shipping Settings
      </button>
    </section>
  );
}

function ProductEditorModal({
  product,
  onClose,
  onUpload,
  onSave,
}: {
  product: Product;
  onClose: () => void;
  onUpload: (file: File) => Promise<string | null>;
  onSave: (p: Product) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Product>(product);
  const [saving, setSaving] = useState(false);

  const toggleCollection = (tag: CollectionTag) => {
    const exists = draft.collections.includes(tag);
    setDraft({
      ...draft,
      collections: exists
        ? draft.collections.filter((c) => c !== tag)
        : [...draft.collections, tag],
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto border theme-border-strong theme-canvas p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b theme-border pb-4">
          <h2 className="font-display text-3xl font-bold uppercase">
            {draft.id ? "Edit Product & Media" : "New Product"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="theme-ink-muted hover:opacity-75 cursor-pointer"
          >
            <X size={22} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
              Product Name
            </label>
            <input
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full theme-input border px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
              Subtitle
            </label>
            <input
              type="text"
              value={draft.subtitle}
              onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
              className="w-full theme-input border px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
              Category
            </label>
            <select
              value={draft.category}
              onChange={(e) => {
                const cat = e.target.value === "caps" ? "caps" : "t-shirts";
                setDraft({
                  ...draft,
                  category: cat,
                  sizes:
                    cat === "caps"
                      ? ["One Size (Adjustable)"]
                      : ["S", "M", "L", "XL", "XXL"],
                });
              }}
              className="w-full theme-input border px-3 py-2 text-sm"
            >
              <option value="t-shirts">T-Shirts</option>
              <option value="caps">Caps</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                Price (PHP)
              </label>
              <input
                type="number"
                value={draft.pricePhp}
                onChange={(e) =>
                  setDraft({ ...draft, pricePhp: Number(e.target.value) })
                }
                className="w-full theme-input border px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                Stock
              </label>
              <input
                type="number"
                value={draft.stock}
                onChange={(e) =>
                  setDraft({ ...draft, stock: Number(e.target.value) })
                }
                className="w-full theme-input border px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
            Collections
          </label>
          <div className="flex flex-wrap gap-2">
            {(["new-arrivals", "best-sellers", "limited-drops"] as const).map(
              (col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => toggleCollection(col)}
                  className={`px-3 py-1.5 border text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                    draft.collections.includes(col)
                      ? "border-[#C5A15A] bg-[#C5A15A] text-[#080808] font-bold"
                      : "theme-border-strong theme-ink-muted"
                  }`}
                >
                  {col.replace("-", " ")}
                </button>
              )
            )}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
            Description
          </label>
          <textarea
            rows={3}
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
            className="w-full theme-input border px-3 py-2 text-sm"
          />
        </div>

        {/* 4 Image Slots */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase tracking-[0.18em] theme-gold">
              Product Photography Slots (Front / Back / Detail / Model)
            </label>
            <label className="inline-flex items-center gap-2 text-xs theme-ink-muted cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isPlaceholder}
                onChange={(e) =>
                  setDraft({ ...draft, isPlaceholder: e.target.checked })
                }
                className="accent-[#C5A15A]"
              />
              Mark as Placeholder Slot
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["front", "back", "detail", "model"] as const).map((slot) => (
              <div
                key={slot}
                className="border theme-border theme-surface-2 p-2.5 space-y-2"
              >
                <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                  {slot}
                </span>
                <img
                  src={draft.images[slot]}
                  alt={slot}
                  className="w-full h-28 object-cover border theme-border bg-[#0C0C0C]"
                />
                <label className="block text-center py-1.5 border theme-border-strong text-[10px] uppercase tracking-wider theme-ink hover:border-[#C5A15A] cursor-pointer">
                  Upload
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await onUpload(f);
                      if (url) {
                        setDraft({
                          ...draft,
                          isPlaceholder: false,
                          images: { ...draft.images, [slot]: url },
                        });
                      }
                    }}
                  />
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 border theme-border-strong text-xs uppercase tracking-[0.18em] theme-ink-muted cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onSave(draft);
              setSaving(false);
            }}
            className="px-8 py-3 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.2em] cursor-pointer"
          >
            {saving ? "Saving..." : "Save Product"}
          </button>
        </div>
      </div>
    </div>
  );
}
