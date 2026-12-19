import { useEffect, useMemo, useState } from "react";
import {
  IoSearchOutline, IoCubeOutline, IoAddOutline, IoCreateOutline,
  IoRefreshOutline, IoTrashOutline, IoCloseOutline, IoPricetagOutline,
} from "react-icons/io5";
import { useAuth } from "../context/AuthContext";
import { api, centsFromMoney, moneyFromCents } from "../services/api";
import PageHeader from "../components/ui/PageHeader";
import Notice from "../components/ui/Notice";
import EmptyState from "../components/ui/EmptyState";

const emptyForm = { sku: "", name: "", categoryId: "", price: "", cost: "", minStock: "5", initialStock: "0" };
const classes = "field mt-1.5";

export default function ProductsPage() {
  const { session } = useAuth();
  const canEdit = ["admin", "warehouse"].includes(session.user.role);
  const isAdmin = session.user.role === "admin";
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingSku, setEditingSku] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("active");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function reload() {
    const [productsData, categoriesData] = await Promise.all([api("/api/products"), api("/api/categories")]);
    setProducts(productsData.products);
    setCategories(categoriesData.categories);
  }
  useEffect(() => {
    reload().catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);

  function setField(key, value) { setForm(f => ({ ...f, [key]: value })); }
  function cancel() { setEditingSku(null); setForm(emptyForm); setFormOpen(false); }
  function startNew() { cancel(); setError(""); setSuccess(""); setFormOpen(true); }
  function edit(product) {
    setEditingSku(product.sku);
    setForm({
      sku: product.sku, name: product.name, categoryId: product.categoryId,
      price: (product.priceCents / 100).toFixed(2), cost: (product.costCents / 100).toFixed(2),
      minStock: String(product.minStock), initialStock: "0",
    });
    setFormOpen(true); setError(""); setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      const body = {
        name: form.name, categoryId: form.categoryId,
        priceCents: centsFromMoney(form.price), costCents: centsFromMoney(form.cost),
        minStock: Number(form.minStock),
      };
      if (!editingSku) { body.sku = form.sku.trim().toUpperCase(); body.initialStock = Number(form.initialStock); }
      const wasEditing = Boolean(editingSku);
      await api(wasEditing ? `/api/products/${encodeURIComponent(editingSku)}` : "/api/products", {
        method: wasEditing ? "PUT" : "POST", body,
      });
      await reload(); cancel();
      setSuccess(wasEditing ? "Producto actualizado." : "Producto registrado.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function toggle(product) {
    if (!window.confirm(`¿${product.active ? "Desactivar" : "Reactivar"} «${product.name}»?`)) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await api(`/api/products/${encodeURIComponent(product.sku)}${product.active ? "" : "/restore"}`, {
        method: product.active ? "DELETE" : "PATCH",
      });
      await reload(); setSuccess(product.active ? "Producto desactivado." : "Producto reactivado.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const categoryNames = useMemo(() => Object.fromEntries(categories.map(c => [c.id, c.name])), [categories]);
  const filtered = products.filter(p => {
    const matchesStatus = status === "all" || (status === "active" ? p.active : !p.active);
    const haystack = `${p.name} ${p.sku} ${categoryNames[p.categoryId] || ""}`.toLocaleLowerCase("es");
    return matchesStatus && haystack.includes(query.toLocaleLowerCase("es"));
  });
  const activeCategories = categories.filter(c => c.active);

  return (
    <div>
      <PageHeader icon={IoCubeOutline} title="Productos">
        {canEdit && <button type="button" onClick={startNew} className="btn btn-primary"><IoAddOutline size={17} /> Nuevo</button>}
      </PageHeader>
      <Notice message={error} />
      <Notice message={success} type="success" />
      {canEdit && formOpen && <form onSubmit={save} className="panel page-enter mb-5 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="panel-title"><span className="section-icon size-9"><IoCubeOutline size={18} /></span>{editingSku ? `Editar ${editingSku}` : "Nuevo producto"}</h2>
          <button type="button" onClick={cancel} aria-label="Cerrar" className="icon-button size-9"><IoCloseOutline size={17} /></button>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <label className="field-label">SKU *
            <input required value={form.sku} disabled={Boolean(editingSku)} maxLength={40}
              onChange={e => setField("sku", e.target.value.toUpperCase())} placeholder="TEC-001" className={`${classes} disabled:opacity-50`} />
          </label>
          <label className="field-label">Nombre *
            <input required minLength={2} maxLength={120} value={form.name} onChange={e => setField("name", e.target.value)} placeholder="Mouse inalámbrico" className={classes} />
          </label>
          <label className="field-label">Categoría *
            <select required value={form.categoryId} onChange={e => setField("categoryId", e.target.value)} className={classes}>
              <option value="">Seleccionar</option>
              {activeCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field-label">Precio (S/) *
            <input type="text" inputMode="decimal" required value={form.price} onChange={e => setField("price", e.target.value)} placeholder="45.00" className={classes} />
          </label>
          <label className="field-label">Costo (S/) *
            <input type="text" inputMode="decimal" required value={form.cost} onChange={e => setField("cost", e.target.value)} placeholder="28.00" className={classes} />
          </label>
          <label className="field-label">Stock mínimo *
            <input type="number" min="0" max="1000000" step="1" required value={form.minStock} onChange={e => setField("minStock", e.target.value)} className={classes} />
          </label>
          {!editingSku && <label className="field-label">Stock inicial *
            <input type="number" min="0" max="1000000" step="1" required value={form.initialStock} onChange={e => setField("initialStock", e.target.value)} className={classes} />
          </label>}
        </div>
        {activeCategories.length === 0 && <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-amber-700"><IoPricetagOutline size={14} /> Crea una categoría primero.</p>}
        <div className="mt-4 flex gap-2">
          <button disabled={busy || activeCategories.length === 0} className="btn btn-primary">
            {busy ? "Guardando..." : editingSku ? "Guardar cambios" : "Registrar producto"}
          </button>
          <button type="button" onClick={cancel} disabled={busy} className="btn btn-secondary">Cancelar</button>
        </div>
      </form>}

      <section className="panel overflow-hidden">
        <div className="panel-heading">
          <h2 className="panel-title"><IoCubeOutline size={17} /> Catálogo <span className="badge badge-neutral">{filtered.length}</span></h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <select aria-label="Estado de productos" value={status} onChange={e => setStatus(e.target.value)} className="field w-auto min-h-9 py-1.5 text-xs">
              <option value="active">Activos</option><option value="inactive">Inactivos</option><option value="all">Todos</option>
            </select>
            <label className="search-field">
              <IoSearchOutline size={16} /><input aria-label="Buscar productos" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar..." className="w-36 sm:w-44" />
            </label>
          </div>
        </div>
        {loading ? <EmptyState loading title="Cargando..." /> : filtered.length === 0
          ? <EmptyState icon={IoCubeOutline} title="Sin productos" />
          : <div className="overflow-x-auto"><table className="data-table min-w-[760px]">
            <thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Estado</th>{canEdit && <th>Acciones</th>}</tr></thead>
            <tbody>{filtered.map(p => <tr key={p.id}>
              <td><div className="flex items-center gap-2.5"><span className="section-icon size-8 rounded-lg"><IoCubeOutline size={15} /></span><div>{p.name}<p className="mt-0.5 text-[10px] font-medium text-slate-400">{p.sku}</p></div></div></td>
              <td className="text-slate-500">{categoryNames[p.categoryId] || p.categoryId}</td>
              <td>{moneyFromCents(p.priceCents)}</td>
              <td className={`font-semibold ${p.stock <= p.minStock ? "text-amber-700" : "text-brand-700"}`}>{p.stock} {p.stock <= p.minStock && <span className="badge badge-warning ml-1">Bajo</span>}</td>
              <td><span className={`badge ${p.active ? "badge-success" : "badge-warning"}`}><span className="size-1.5 rounded-full bg-current" />{p.active ? "Activo" : "Inactivo"}</span></td>
              {canEdit && <td><div className="flex gap-1.5">
                {p.active && <button onClick={() => edit(p)} aria-label={`Editar ${p.name}`} title="Editar" className="text-brand-600"><IoCreateOutline size={17} /></button>}
                {isAdmin && <button disabled={busy} onClick={() => toggle(p)} aria-label={`${p.active ? "Desactivar" : "Reactivar"} ${p.name}`}
                  title={p.active ? "Desactivar" : "Reactivar"} className="text-slate-400 hover:text-rose-600">
                  {p.active ? <IoTrashOutline size={17} /> : <IoRefreshOutline size={17} />}</button>}
              </div></td>}
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
