import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  IoSearchOutline, IoCartOutline, IoAddOutline, IoRemoveOutline, IoTrashOutline,
  IoRefreshOutline, IoCardOutline, IoCashOutline, IoSwapHorizontalOutline,
  IoPhonePortraitOutline, IoArrowForwardOutline, IoReceiptOutline, IoFunnelOutline,
  IoCubeOutline, IoPersonOutline,
} from "react-icons/io5";
import { useAuth } from "../context/AuthContext";
import { api, centsFromMoney, moneyFromCents } from "../services/api";
import PageHeader from "../components/ui/PageHeader";
import Notice from "../components/ui/Notice";
import EmptyState from "../components/ui/EmptyState";

const methods = [
  { id: "cash", title: "Efectivo", icon: IoCashOutline },
  { id: "card", title: "Tarjeta", icon: IoCardOutline },
  { id: "transfer", title: "Transfer.", icon: IoSwapHorizontalOutline },
  { id: "yape", title: "Yape", icon: IoPhonePortraitOutline },
];
const inputClass = "field";
const newKey = () => crypto.randomUUID();

function loadDraft(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (Array.isArray(saved?.cart) && typeof saved?.requestId === "string") {
      return {
        cart: saved.cart.filter(line =>
          typeof line?.sku === "string" && Number.isSafeInteger(line?.quantity) && line.quantity > 0
        ),
        requestId: saved.requestId,
        paymentMethod: methods.some(m => m.id === saved.paymentMethod) ? saved.paymentMethod : "cash",
        cashReceived: typeof saved.cashReceived === "string" ? saved.cashReceived : "",
        customerId: typeof saved.customerId === "string" ? saved.customerId : "",
      };
    }
  } catch { /* Borrador inválido */ }
  return { cart: [], requestId: newKey(), paymentMethod: "cash", cashReceived: "", customerId: "" };
}

export default function SalesPage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const storageKey = `ayvar-pos:checkout:${session.business.id}:${session.user.uid}`;
  const [initialDraft] = useState(() => loadDraft(storageKey));
  const [cart, setCart] = useState(initialDraft.cart);
  const [requestId, setRequestId] = useState(initialDraft.requestId);
  const [paymentMethod, setPaymentMethod] = useState(initialDraft.paymentMethod);
  const [cashReceived, setCashReceived] = useState(initialDraft.cashReceived);
  const [customerId, setCustomerId] = useState(initialDraft.customerId);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const inFlight = useRef(false);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({ cart, requestId, paymentMethod, cashReceived, customerId }));
  }, [cart, requestId, paymentMethod, cashReceived, customerId, storageKey]);

  async function reload() {
    const [productsResult, categoriesResult, customersResult] = await Promise.all([
      api("/api/products"), api("/api/categories"), api("/api/customers"),
    ]);
    setProducts(productsResult.products.filter(p => p.active));
    setCategories(categoriesResult.categories.filter(c => c.active));
    setCustomers(customersResult.customers.filter(c => c.active));
  }
  useEffect(() => {
    reload().catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const bySku = useMemo(() => new Map(products.map(p => [p.sku, p])), [products]);
  const categoryNames = useMemo(() => new Map(categories.map(c => [c.id, c.name])), [categories]);
  const filtered = useMemo(() => products.filter(p => {
    const matchesSearch = `${p.name} ${p.sku} ${categoryNames.get(p.categoryId) || ""}`
      .toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es"));
    return matchesSearch && (categoryId === "all" || p.categoryId === categoryId);
  }), [products, categoryNames, search, categoryId]);
  const cartLines = cart.map(line => ({ ...line, product: bySku.get(line.sku) }));
  const missingProduct = cartLines.some(line => !line.product);
  const totalCents = cartLines.reduce((sum, line) => sum + (line.product?.priceCents || 0) * line.quantity, 0);
  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const parsedReceived = (() => { try { return centsFromMoney(cashReceived); } catch { return null; } })();
  const changeCents = paymentMethod === "cash" && parsedReceived != null ? Math.max(0, parsedReceived - totalCents) : 0;

  function resetOperation() { setRequestId(newKey()); setError(""); setSuccess(""); }
  function addProduct(product) {
    if (busy || product.stock <= 0) return;
    const current = cart.find(line => line.sku === product.sku)?.quantity || 0;
    if (current >= product.stock || current >= 1000) { setError(`Stock máximo de ${product.name}.`); return; }
    setCart(prev => current
      ? prev.map(line => line.sku === product.sku ? { ...line, quantity: line.quantity + 1 } : line)
      : [...prev, { sku: product.sku, quantity: 1 }]);
    resetOperation();
  }
  function updateQuantity(sku, quantity) {
    if (busy || !Number.isSafeInteger(quantity)) return;
    const product = bySku.get(sku);
    if (quantity > Math.min(product?.stock || 0, 1000)) { setError("Cantidad mayor al stock."); return; }
    setCart(prev => quantity <= 0
      ? prev.filter(line => line.sku !== sku)
      : prev.map(line => line.sku === sku ? { ...line, quantity } : line));
    resetOperation();
  }
  function changeMethod(method) {
    if (busy || paymentMethod === method) return;
    setPaymentMethod(method);
    resetOperation();
  }
  function changeReceived(value) {
    if (busy) return;
    setCashReceived(value);
    resetOperation();
  }

  async function checkout() {
    if (inFlight.current || busy) return;
    setError(""); setSuccess("");
    if (customerId && !customers.some(c => c.id === customerId)) { setError("Cliente no disponible."); return; }
    if (cart.length === 0 || missingProduct) { setError("Agrega productos antes de cobrar."); return; }
    if (cart.length > 20) { setError("Máximo 20 productos por venta."); return; }
    let amount = null;
    if (paymentMethod === "cash") {
      try { amount = centsFromMoney(cashReceived); }
      catch (err) { setError(err.message); return; }
      if (amount < totalCents) { setError("Efectivo insuficiente."); return; }
    }
    if (!window.confirm(`¿Confirmar venta por ${moneyFromCents(totalCents)}?`)) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await api("/api/sales", {
        method: "POST",
        body: {
          requestId,
          items: cart.map(({ sku, quantity }) => ({ sku, quantity })),
          expectedTotalCents: totalCents,
          paymentMethod,
          receivedCents: paymentMethod === "cash" ? amount : null,
          customerId: customerId || null,
        },
      });
      setCart([]); setCashReceived(""); setPaymentMethod("cash"); setCustomerId("");
      setRequestId(newKey());
      localStorage.removeItem(storageKey);
      setSuccess(result.repeated ? "Venta ya registrada." : "Venta registrada.");
      try { await reload(); } catch { /* La venta ya quedó guardada */ }
      navigate(`/panel/ventas/${result.sale.id}`);
    } catch (err) {
      setError(`${err.message} Verifica el historial antes de reintentar.`);
      try { await reload(); } catch { /* Mantener error original */ }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={IoCartOutline} title="Punto de venta">
        <Link to="/panel/ventas/historial" className="btn btn-secondary"><IoReceiptOutline size={17} /> Historial</Link>
      </PageHeader>
      <Notice message={error} />
      <Notice message={success} type="success" />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_370px]">
        <section className="min-w-0 space-y-4">
          <div className="panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="panel-title"><IoCubeOutline size={18} /> Catálogo <span className="badge badge-neutral">{filtered.length}</span></h2>
              <button type="button" disabled={busy} onClick={() => reload().catch(e => setError(e.message))}
                aria-label="Actualizar catálogo" title="Actualizar" className="icon-button size-9"><IoRefreshOutline size={16} /></button>
            </div>
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <label className="search-field flex-1">
                <IoSearchOutline size={17} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar producto o SKU" aria-label="Buscar productos" className="w-full" />
              </label>
              <label className="flex min-w-0 items-center gap-2 text-slate-400">
                <IoFunnelOutline size={16} className="shrink-0" />
                <select value={categoryId} onChange={e => setCategoryId(e.target.value)} aria-label="Filtrar por categoría" className={`${inputClass} sm:w-44`}>
                  <option value="all">Todas</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            </div>
          </div>
          {loading ? <div className="panel"><EmptyState loading title="Cargando..." /></div> : filtered.length === 0
            ? <div className="panel"><EmptyState icon={IoCubeOutline} title="Sin productos" /></div>
            : <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
              {filtered.map(product => (
                <article key={product.sku} className="product-card justify-between">
                  <div>
                    <div className="product-art" aria-hidden="true"><IoCubeOutline size={28} /></div>
                    <p className="truncate text-[10px] font-semibold text-slate-400" title={`${product.sku} · ${categoryNames.get(product.categoryId) || "Sin categoría"}`}>{product.sku} · {categoryNames.get(product.categoryId) || "General"}</p>
                    <h3 className="mt-1.5 min-h-10 text-sm leading-5 font-bold">{product.name}</h3>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-lg font-extrabold tracking-tight text-slate-800">{moneyFromCents(product.priceCents)}</p>
                      <span className={`badge ${product.stock > 0 ? "badge-success" : "badge-danger"}`}>{product.stock > 0 ? `${product.stock} uds.` : "Agotado"}</span>
                    </div>
                  </div>
                  <button type="button" disabled={busy || product.stock <= 0} onClick={() => addProduct(product)}
                    className="btn mt-3 w-full border-brand-100 bg-brand-50 px-2 text-xs text-brand-700 hover:border-brand-300 hover:bg-brand-100 disabled:opacity-40">
                    <IoAddOutline size={16} /> Agregar
                  </button>
                </article>
              ))}
            </div>}
        </section>

        <aside className="panel h-fit p-4 xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="panel-title"><IoCartOutline size={18} /> Carrito <span className="badge badge-neutral">{itemCount}</span></h2>
            <button type="button" disabled={busy || cart.length === 0} onClick={() => { setCart([]); resetOperation(); }}
              aria-label="Vaciar carrito" title="Vaciar" className="icon-button size-8 border-transparent bg-transparent hover:border-rose-100 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"><IoTrashOutline size={16} /></button>
          </div>
          <div className="my-3 max-h-64 space-y-2 overflow-y-auto">
            {cart.length === 0 ? <EmptyState icon={IoCartOutline} title="Carrito vacío" />
              : cartLines.map(line => (
                <div key={line.sku} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="text-xs font-bold text-slate-700">{line.product?.name || `No disponible (${line.sku})`}</p><p className="text-[10px] text-slate-400">{line.sku}</p></div>
                    <button type="button" disabled={busy} aria-label={`Quitar ${line.sku}`} onClick={() => updateQuantity(line.sku, 0)} className="flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"><IoTrashOutline size={14} /></button>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button type="button" disabled={busy} aria-label={`Restar ${line.sku}`} onClick={() => updateQuantity(line.sku, line.quantity - 1)} className="icon-button size-7 rounded-lg"><IoRemoveOutline size={14} /></button>
                      <span className="w-6 text-center text-sm font-bold">{line.quantity}</span>
                      <button type="button" disabled={busy} aria-label={`Sumar ${line.sku}`} onClick={() => updateQuantity(line.sku, line.quantity + 1)} className="icon-button size-7 rounded-lg"><IoAddOutline size={14} /></button>
                    </div>
                    <span className="text-xs font-bold">{moneyFromCents((line.product?.priceCents || 0) * line.quantity)}</span>
                  </div>
                </div>
              ))}
          </div>
          <div className="flex items-center justify-between rounded-xl bg-ink-800 px-4 py-3">
            <span className="text-xs font-semibold text-slate-300">Total</span>
            <span className="text-xl font-extrabold tracking-tight text-white" aria-live="polite">{moneyFromCents(totalCents)}</span>
          </div>
          <div className="mt-4 space-y-1.5">
            <label htmlFor="sale-customer" className="field-label flex items-center gap-1.5"><IoPersonOutline size={13} /> Cliente</label>
            <select id="sale-customer" value={customerId} disabled={busy}
              onChange={event => { setCustomerId(event.target.value); resetOperation(); }} className={inputClass}>
              <option value="">Sin cliente</option>
              {customers.map(customer => <option key={customer.id} value={customer.id}>
                {customer.name}{customer.documentNumber ? ` · ${customer.documentNumber}` : ""}
              </option>)}
            </select>
          </div>
          <div className="mt-4 space-y-2">
            <p className="field-label">Pago</p>
            <div className="grid grid-cols-4 gap-1.5">
              {methods.map(m => <button type="button" key={m.id} disabled={busy} onClick={() => changeMethod(m.id)}
                aria-pressed={paymentMethod === m.id} title={m.title} className="payment-option flex-col gap-1 px-1 py-2 text-[10px]">
                <m.icon size={17} /> {m.title}
              </button>)}
            </div>
            {paymentMethod === "cash" && <div>
              <label className="field-label" htmlFor="cash-received">Efectivo recibido</label>
              <input id="cash-received" value={cashReceived} onChange={e => changeReceived(e.target.value)} inputMode="decimal" placeholder="0.00" className={`mt-1.5 ${inputClass}`} />
              <div className="mt-1.5 flex justify-between text-[11px] text-slate-500"><span>Vuelto</span><strong className="text-brand-700">{moneyFromCents(changeCents)}</strong></div>
            </div>}
          </div>
          <button type="button" disabled={busy || cart.length === 0 || missingProduct} onClick={checkout}
            className="btn btn-primary mt-4 min-h-11 w-full justify-between px-4">
            {busy ? "Procesando..." : "Confirmar venta"}<IoArrowForwardOutline size={17} />
          </button>
        </aside>
      </div>
    </div>
  );
}
