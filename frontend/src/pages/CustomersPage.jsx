import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoPeopleOutline, IoAddOutline, IoSearchOutline, IoCreateOutline, IoPersonOutline,
  IoTimeOutline, IoPersonRemoveOutline, IoRefreshOutline, IoCloseOutline,
} from "react-icons/io5";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const empty = { name: "", documentType: "none", documentNumber: "", phone: "", email: "", address: "" };
const inputClass = "field";
const labelClass = "field-label space-y-1.5";

export default function CustomersPage() {
  const { session } = useAuth();
  const isAdmin = session.user.role === "admin";
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function reload() { const result = await api("/api/customers"); setCustomers(result.customers); }
  useEffect(() => {
    let active = true;
    api("/api/customers").then(result => { if (active) setCustomers(result.customers); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => customers.filter(customer =>
    [customer.name, customer.documentNumber, customer.phone, customer.email]
      .join(" ").toLocaleLowerCase("es").includes(query.toLocaleLowerCase("es"))
  ), [customers, query]);

  function startNew() { setForm({ ...empty }); setEditingId(null); setFormOpen(true); setError(""); setNotice(""); }
  function startEdit(customer) {
    setForm({
      name: customer.name || "", documentType: customer.documentType || "none",
      documentNumber: customer.documentNumber || "", phone: customer.phone || "",
      email: customer.email || "", address: customer.address || "",
    });
    setEditingId(customer.id); setFormOpen(true); setError(""); setNotice("");
  }
  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value, ...(field === "documentType" && value === "none" ? { documentNumber: "" } : {}) }));
  }

  async function save(event) {
    event.preventDefault(); setError(""); setNotice(""); setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), documentNumber: form.documentNumber.trim(),
        phone: form.phone.trim(), email: form.email.trim(), address: form.address.trim() };
      if (editingId) await api(`/api/customers/${editingId}`, { method: "PUT", body: payload });
      else await api("/api/customers", { method: "POST", body: payload });
      await reload();
      setNotice(editingId ? "Cliente actualizado." : "Cliente registrado.");
      setFormOpen(false); setEditingId(null); setForm(empty);
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  async function toggleActive(customer) {
    if (!isAdmin) return;
    if (!window.confirm(`¿${customer.active ? "Desactivar" : "Reactivar"} a ${customer.name}?`)) return;
    setError(""); setNotice("");
    try {
      await api(`/api/customers/${customer.id}${customer.active ? "" : "/restore"}`, { method: customer.active ? "DELETE" : "PATCH" });
      await reload();
      setNotice(customer.active ? "Cliente desactivado." : "Cliente reactivado.");
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="space-y-5">
      <PageHeader icon={IoPeopleOutline} title="Clientes">
        <button onClick={startNew} className="btn btn-primary"><IoAddOutline size={17} /> Nuevo</button>
      </PageHeader>
      <Notice message={error} /><Notice message={notice} type="success" />

      {formOpen && <section className="panel page-enter p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="panel-title"><span className="section-icon size-9"><IoPersonOutline size={18} /></span>{editingId ? "Editar cliente" : "Nuevo cliente"}</h2>
          <button aria-label="Cerrar" type="button" disabled={saving} onClick={() => setFormOpen(false)} className="icon-button size-9"><IoCloseOutline size={17} /></button>
        </div>
        <form onSubmit={save} className="grid gap-3.5 sm:grid-cols-2">
          <label className={labelClass}>Nombre *
            <input className={inputClass} maxLength={120} minLength={2} required value={form.name} onChange={e => update("name", e.target.value)} placeholder="Nombre o razón social" />
          </label>
          <label className={labelClass}>Documento
            <select className={inputClass} value={form.documentType} onChange={e => update("documentType", e.target.value)}>
              <option value="none">Sin documento</option><option value="dni">DNI</option><option value="ruc">RUC</option>
            </select>
          </label>
          <label className={labelClass}>Número
            <input className={inputClass} disabled={form.documentType === "none"} inputMode="numeric" maxLength={form.documentType === "dni" ? 8 : 11}
              value={form.documentNumber} onChange={e => update("documentNumber", e.target.value)} placeholder="Opcional" />
          </label>
          <label className={labelClass}>Teléfono
            <input className={inputClass} maxLength={25} value={form.phone} onChange={e => update("phone", e.target.value)} placeholder="Opcional" />
          </label>
          <label className={labelClass}>Correo
            <input className={inputClass} type="email" maxLength={150} value={form.email} onChange={e => update("email", e.target.value)} placeholder="Opcional" />
          </label>
          <label className={labelClass}>Dirección
            <input className={inputClass} maxLength={250} value={form.address} onChange={e => update("address", e.target.value)} placeholder="Opcional" />
          </label>
          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
            <button disabled={saving} className="btn btn-primary">{saving ? "Guardando..." : editingId ? "Guardar cambios" : "Registrar"}</button>
            <button type="button" disabled={saving} onClick={() => setFormOpen(false)} className="btn btn-secondary">Cancelar</button>
          </div>
        </form>
      </section>}

      <section className="panel overflow-hidden">
        <div className="panel-heading">
          <h2 className="panel-title"><IoPeopleOutline size={17} /> Clientes <span className="badge badge-neutral">{filtered.length}</span></h2>
          <label className="search-field">
            <IoSearchOutline size={16} /><input aria-label="Buscar cliente" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar..." className="w-40 sm:w-56" />
          </label>
        </div>
        {loading ? <EmptyState loading title="Cargando..." /> : filtered.length === 0
          ? <EmptyState icon={IoPeopleOutline} title="Sin clientes" />
          : <div className="overflow-x-auto"><table className="data-table min-w-[780px]">
            <thead><tr><th>Cliente</th><th>Documento</th><th>Contacto</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>{filtered.map(customer => <tr key={customer.id}>
              <td><div className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand-700">{customer.name?.charAt(0)?.toUpperCase()}</span>{customer.name}</div></td>
              <td className="text-xs text-slate-500">{customer.documentNumber ? `${customer.documentType.toUpperCase()} ${customer.documentNumber}` : "—"}</td>
              <td className="text-slate-600"><p className="text-xs">{customer.phone || "—"}</p>{customer.email && <p className="mt-0.5 text-[10px] text-slate-400">{customer.email}</p>}</td>
              <td><span className={`badge ${customer.active ? "badge-success" : "badge-warning"}`}>{customer.active ? "Activo" : "Inactivo"}</span></td>
              <td><div className="flex items-center gap-1.5">
                <Link title="Historial" aria-label={`Historial de ${customer.name}`} to={`/panel/clientes/${customer.id}`} className="text-brand-600"><IoTimeOutline size={17} /></Link>
                {customer.active && <button title="Editar" aria-label={`Editar ${customer.name}`} onClick={() => startEdit(customer)} className="text-slate-500 hover:text-brand-700"><IoCreateOutline size={17} /></button>}
                {isAdmin && <button title={customer.active ? "Desactivar" : "Reactivar"} aria-label={`${customer.active ? "Desactivar" : "Reactivar"} ${customer.name}`} onClick={() => toggleActive(customer)} className="text-slate-400 hover:text-rose-600">
                  {customer.active ? <IoPersonRemoveOutline size={17} /> : <IoRefreshOutline size={17} />}</button>}
              </div></td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
