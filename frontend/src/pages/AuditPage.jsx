import { useEffect, useMemo, useState } from "react";
import { IoDocumentTextOutline, IoSearchOutline } from "react-icons/io5";
import { api } from "../services/api";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const descriptions = {
  "team.invited": "Invitó a un trabajador",
  "team.invite_resent": "Reenvió una invitación",
  "team.role_changed": "Cambió un rol",
  "team.disabled": "Desactivó una cuenta",
  "team.enabled": "Reactivó una cuenta",
  "business.settings_updated": "Actualizó el negocio",
};

export default function AuditPage() {
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    api("/api/audit").then(r => { if (alive) setEvents(r.events); })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  const filtered = useMemo(() => events.filter(e =>
    `${e.action} ${e.actorId} ${e.targetId}`.toLowerCase().includes(query.toLowerCase())
  ), [query, events]);
  const dateFmt = value => value ? new Date(value).toLocaleString("es-PE", { timeZone: "America/Lima" }) : "—";

  return <div className="space-y-5">
    <PageHeader icon={IoDocumentTextOutline} title="Auditoría" />
    <Notice message={error} />
    <section className="panel overflow-hidden">
      <div className="panel-heading">
        <h2 className="panel-title"><IoDocumentTextOutline size={17} /> Eventos <span className="badge badge-neutral">{filtered.length}</span></h2>
        <label className="search-field w-full sm:w-64"><IoSearchOutline size={16} />
          <input aria-label="Filtrar eventos" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar..." className="w-full" />
        </label>
      </div>
      <div className="overflow-x-auto"><table className="data-table min-w-[700px]">
        <thead><tr><th>Fecha (Perú)</th><th>Acción</th><th>Responsable</th><th>Destino</th></tr></thead>
        <tbody>{filtered.map(e => <tr key={e.id} className="align-top">
          <td className="whitespace-nowrap text-xs font-medium text-slate-500">{dateFmt(e.createdAt)}</td>
          <td className="font-medium">{descriptions[e.action] || e.action}</td>
          <td className="text-xs text-slate-500"><span className="badge badge-neutral">{e.actorRole}</span><p className="mt-1.5 font-mono text-[10px]">{e.actorId?.slice(0, 14)}...</p></td>
          <td className="text-xs text-slate-500"><p className="break-all">{e.targetType} · {e.targetId}</p>
            {Object.keys(e.details || {}).length > 0 && <p className="mt-1.5 break-all rounded-lg bg-slate-50 p-2 font-mono text-[10px]">{JSON.stringify(e.details)}</p>}
          </td>
        </tr>)}</tbody>
      </table></div>
      {loading && <EmptyState loading title="Cargando..." />}
      {!loading && filtered.length === 0 && <EmptyState icon={IoDocumentTextOutline} title="Sin eventos" />}
    </section>
  </div>;
}
