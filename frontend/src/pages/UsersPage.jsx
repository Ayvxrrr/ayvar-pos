import { useCallback, useEffect, useMemo, useState } from "react";
import {
  IoShieldCheckmarkOutline, IoPersonAddOutline, IoSearchOutline, IoRefreshOutline,
  IoShieldOutline, IoPaperPlaneOutline, IoBanOutline, IoCheckmarkCircleOutline,
} from "react-icons/io5";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const input = "field";
const roles = { admin: "Administrador", cashier: "Cajero", warehouse: "Almacén" };
const initial = { name: "", email: "", role: "cashier" };

export default function UsersPage() {
  const { session } = useAuth();
  const publicDemo = session.user.publicDemo === true;
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initial);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const reload = useCallback(async () => {
    const result = await api("/api/team");
    setUsers(result.users);
  }, []);

  useEffect(() => {
    let alive = true;
    api("/api/team").then(r => { if (alive) setUsers(r.users); })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => users.filter(u =>
    `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(query.toLowerCase())
  ), [query, users]);

  async function invite(e) {
    e.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      await api("/api/team/invite", { method: "POST", body: form });
      setSuccess("Invitación enviada."); setOpen(false); setForm(initial);
    } catch (e) { setError(e.message); }
    finally { await reload().catch(() => {}); setBusy(false); }
  }

  async function changeRole(user, role) {
    if (user.role === role) return;
    if (!window.confirm(`¿Cambiar rol de ${user.name} a ${roles[role]}?`)) return;
    setError(""); setSuccess(""); setBusy(true);
    try {
      await api(`/api/team/${encodeURIComponent(user.uid)}/role`, { method: "PATCH", body: { role } });
      setSuccess("Rol actualizado."); await reload();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function changeStatus(user) {
    const next = !user.active;
    if (!window.confirm(`¿${next ? "Reactivar" : "Desactivar"} a ${user.name}?`)) return;
    setError(""); setSuccess(""); setBusy(true);
    try {
      await api(`/api/team/${encodeURIComponent(user.uid)}/status`, { method: "PATCH", body: { active: next } });
      setSuccess("Usuario actualizado.");
    } catch (e) { setError(e.message); }
    finally { await reload().catch(() => {}); setBusy(false); }
  }

  async function resend(user) {
    if (!window.confirm(`¿Reenviar invitación a ${user.email}?`)) return;
    setError(""); setSuccess(""); setBusy(true);
    try {
      await api(`/api/team/${encodeURIComponent(user.uid)}/resend`, { method: "POST" });
      setSuccess("Invitación reenviada.");
    } catch (e) { setError(e.message); }
    finally { await reload().catch(() => {}); setBusy(false); }
  }

  return <div className="space-y-5">
    <PageHeader icon={IoShieldCheckmarkOutline} title="Usuarios">
      <button disabled={publicDemo} onClick={() => { setOpen(v => !v); setError(""); }} className="btn btn-primary" aria-expanded={open}>
        <IoPersonAddOutline size={17} /> Invitar
      </button>
    </PageHeader>
    <Notice message={error} /><Notice message={success} type="success" />

    {open && <section className="panel page-enter p-5">
      <h2 className="panel-title mb-4"><span className="section-icon size-9"><IoPaperPlaneOutline size={17} /></span>Invitar trabajador</h2>
      <form onSubmit={invite} className="grid gap-3.5 md:grid-cols-3">
        <label className="field-label space-y-1.5">Nombre
          <input required minLength={2} maxLength={100} className={input} value={form.name} onChange={e => setForm(v => ({ ...v, name: e.target.value }))} />
        </label>
        <label className="field-label space-y-1.5">Correo
          <input required type="email" maxLength={254} className={input} value={form.email} onChange={e => setForm(v => ({ ...v, email: e.target.value }))} />
        </label>
        <label className="field-label space-y-1.5">Rol
          <select className={input} value={form.role} onChange={e => setForm(v => ({ ...v, role: e.target.value }))}>
            <option value="cashier">Cajero</option><option value="warehouse">Almacén</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-2 md:col-span-3">
          <button disabled={busy} className="btn btn-primary"><IoPaperPlaneOutline size={16} /> {busy ? "Enviando..." : "Enviar invitación"}</button>
          <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary">Cancelar</button>
        </div>
      </form>
    </section>}

    <section className="panel overflow-hidden">
      <div className="panel-heading">
        <h2 className="panel-title"><IoShieldCheckmarkOutline size={17} /> Usuarios <span className="badge badge-neutral">{users.length}</span></h2>
        <label className="search-field w-full sm:w-64">
          <IoSearchOutline size={16} />
          <input className="w-full" aria-label="Buscar usuarios" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar..." />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="data-table min-w-[760px]">
          <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Invitación</th><th className="text-right">Acciones</th></tr></thead>
          <tbody>
            {filtered.map(user => {
              const protectedUser = publicDemo || user.role === "admin" || user.uid === session.user.uid;
              return <tr key={user.uid}>
                <td><div className="flex items-center gap-2.5"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold text-brand-700">{user.name?.charAt(0)?.toUpperCase()}</span><div><p className="font-semibold">{user.name}</p><p className="text-[10px] font-normal text-slate-400">{user.email}</p></div></div></td>
                <td>{protectedUser ? <span className="badge badge-neutral"><IoShieldOutline size={12} />{roles[user.role] || user.role}</span> :
                  <select disabled={busy || !user.active} aria-label={`Rol de ${user.name}`} className="field min-h-8 w-auto py-1 text-xs"
                    value={user.role} onChange={e => changeRole(user, e.target.value)}>
                    <option value="cashier">Cajero</option><option value="warehouse">Almacén</option>
                  </select>}
                </td>
                <td><span className={`badge ${user.active ? "badge-success" : "badge-danger"}`}>{user.active ? "Activo" : "Inactivo"}</span></td>
                <td className="text-xs text-slate-400">{user.hasSignedIn ? "Ingresó" : user.inviteStatus === "sent" ? "Enviada" : user.inviteStatus === "delivery_failed" ? "Error" : "—"}</td>
                <td><div className="flex justify-end gap-1.5">
                  {!protectedUser && user.active && !user.hasSignedIn && ["pending", "sent", "delivery_failed"].includes(user.inviteStatus) &&
                    <button title="Reenviar invitación" aria-label={`Reenviar a ${user.name}`} disabled={busy} onClick={() => resend(user)} className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50"><IoRefreshOutline size={17} /></button>}
                  {!protectedUser && <button title={user.active ? "Desactivar" : "Reactivar"} aria-label={`${user.active ? "Desactivar" : "Reactivar"} ${user.name}`}
                    disabled={busy} onClick={() => changeStatus(user)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                    {user.active ? <IoBanOutline size={17} /> : <IoCheckmarkCircleOutline size={17} />}
                  </button>}
                </div></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      {!loading && filtered.length === 0 && <EmptyState icon={IoShieldCheckmarkOutline} title="Sin usuarios" />}
      {loading && <EmptyState loading title="Cargando..." />}
    </section>
  </div>;
}
