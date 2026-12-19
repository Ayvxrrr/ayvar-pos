import { useEffect, useState } from "react";
import {
  IoPricetagsOutline, IoAddOutline, IoCreateOutline, IoRefreshOutline,
  IoTrashOutline, IoCloseOutline, IoSearchOutline,
} from "react-icons/io5";
import { api } from "../services/api";
import PageHeader from "../components/ui/PageHeader";
import Notice from "../components/ui/Notice";
import EmptyState from "../components/ui/EmptyState";

const empty = { name: "", description: "" };

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function reload() {
    const data = await api("/api/categories");
    setCategories(data.categories);
  }
  useEffect(() => {
    reload().catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);

  function cancel() { setEditingId(null); setForm(empty); setFormOpen(false); }
  function startNew() { cancel(); setError(""); setSuccess(""); setFormOpen(true); }
  function edit(category) {
    setEditingId(category.id);
    setForm({ name: category.name, description: category.description || "" });
    setFormOpen(true); setError(""); setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      const wasEditing = Boolean(editingId);
      await api(wasEditing ? `/api/categories/${encodeURIComponent(editingId)}` : "/api/categories", {
        method: wasEditing ? "PUT" : "POST", body: form,
      });
      await reload(); cancel();
      setSuccess(wasEditing ? "Categoría actualizada." : "Categoría creada.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function toggle(category) {
    if (!window.confirm(`¿${category.active ? "Desactivar" : "Reactivar"} «${category.name}»?`)) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await api(`/api/categories/${encodeURIComponent(category.id)}${category.active ? "" : "/restore"}`, {
        method: category.active ? "DELETE" : "PATCH",
      });
      await reload(); setSuccess(category.active ? "Categoría desactivada." : "Categoría reactivada.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const visible = categories.filter(c =>
    `${c.name} ${c.description}`.toLocaleLowerCase("es").includes(query.toLocaleLowerCase("es"))
  );

  return (
    <div>
      <PageHeader icon={IoPricetagsOutline} title="Categorías">
        <button type="button" onClick={startNew} className="btn btn-primary"><IoAddOutline size={17} /> Nueva</button>
      </PageHeader>
      <Notice message={error} />
      <Notice message={success} type="success" />
      {formOpen && <form onSubmit={save} className="panel page-enter mb-5 p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="panel-title"><span className="section-icon size-9"><IoPricetagsOutline size={17} /></span>{editingId ? "Editar categoría" : "Nueva categoría"}</h2>
          <button type="button" onClick={cancel} aria-label="Cerrar" className="icon-button size-9"><IoCloseOutline size={17} /></button>
        </div>
        <div className="grid gap-3.5 md:grid-cols-2">
          <label className="field-label">Nombre *
            <input required minLength={2} maxLength={60} value={form.name} onChange={e => setForm(s => ({ ...s, name: e.target.value }))} placeholder="Electrónica" className="field mt-1.5" />
          </label>
          <label className="field-label">Descripción
            <input maxLength={200} value={form.description} onChange={e => setForm(s => ({ ...s, description: e.target.value }))} placeholder="Artículos y accesorios" className="field mt-1.5" />
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <button disabled={busy} className="btn btn-primary">{busy ? "Guardando..." : editingId ? "Guardar cambios" : "Crear categoría"}</button>
          <button type="button" onClick={cancel} disabled={busy} className="btn btn-secondary">Cancelar</button>
        </div>
      </form>}

      <section className="panel overflow-hidden">
        <div className="panel-heading">
          <h2 className="panel-title"><IoPricetagsOutline size={17} /> Categorías <span className="badge badge-neutral">{categories.length}</span></h2>
          <label className="search-field">
            <IoSearchOutline size={16} /><input aria-label="Buscar categorías" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar..." className="w-36 sm:w-44" />
          </label>
        </div>
        {loading ? <EmptyState loading title="Cargando..." /> : visible.length === 0
          ? <EmptyState icon={IoPricetagsOutline} title="Sin categorías" />
          : <div className="overflow-x-auto"><table className="data-table min-w-[600px]">
            <thead><tr><th>Categoría</th><th>Descripción</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>{visible.map(c => <tr key={c.id}>
              <td><div className="flex items-center gap-2.5"><span className="section-icon size-8 rounded-lg"><IoPricetagsOutline size={15} /></span>{c.name}</div></td>
              <td className="text-slate-500">{c.description || "—"}</td>
              <td><span className={`badge ${c.active ? "badge-success" : "badge-warning"}`}>{c.active ? "Activa" : "Inactiva"}</span></td>
              <td><div className="flex gap-1.5">
                {c.active && <button disabled={busy} title="Editar" aria-label={`Editar ${c.name}`} onClick={() => edit(c)} className="text-brand-600"><IoCreateOutline size={17} /></button>}
                <button disabled={busy} title={c.active ? "Desactivar" : "Reactivar"} aria-label={`${c.active ? "Desactivar" : "Reactivar"} ${c.name}`} onClick={() => toggle(c)} className="text-slate-400 hover:text-rose-600">
                  {c.active ? <IoTrashOutline size={17} /> : <IoRefreshOutline size={17} />}</button>
              </div></td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
