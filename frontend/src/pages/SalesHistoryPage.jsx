import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IoSearchOutline, IoRefreshOutline, IoArrowBackOutline, IoEyeOutline, IoReceiptOutline } from "react-icons/io5";
import { api, moneyFromCents } from "../services/api";
import PageHeader from "../components/ui/PageHeader";
import Notice from "../components/ui/Notice";
import EmptyState from "../components/ui/EmptyState";

const paymentLabels = { cash: "Efectivo", card: "Tarjeta", transfer: "Transferencia", yape: "Yape" };

export default function SalesHistoryPage() {
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function reload() {
    setError(""); setLoading(true);
    try {
      const result = await api("/api/sales");
      setSales(result.sales);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { reload(); }, []);
  const filtered = useMemo(() => sales.filter(sale => {
    const terms = [sale.id, sale.cashierName, sale.customerName, sale.paymentMethod,
      ...(sale.items || []).flatMap(item => [item.name, item.sku])].join(" ").toLocaleLowerCase("es");
    return terms.includes(search.toLocaleLowerCase("es"));
  }), [sales, search]);

  return (
    <div className="space-y-5">
      <PageHeader icon={IoReceiptOutline} title="Historial de ventas">
        <Link to="/panel/ventas" className="btn btn-secondary"><IoArrowBackOutline size={16} /> Caja</Link>
      </PageHeader>
      <Notice message={error} />
      <section className="panel overflow-hidden">
        <div className="panel-heading">
          <h2 className="panel-title"><IoReceiptOutline size={17} /> Ventas <span className="badge badge-neutral">{filtered.length}</span></h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="search-field">
              <IoSearchOutline size={16} />
              <input aria-label="Buscar ventas" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar..." className="w-40 sm:w-48" />
            </label>
            <button type="button" disabled={loading} onClick={reload} aria-label="Actualizar" title="Actualizar" className="icon-button size-10"><IoRefreshOutline size={16} className={loading ? "animate-spin" : ""} /></button>
          </div>
        </div>
        {loading ? <EmptyState loading title="Cargando..." /> : filtered.length === 0
          ? <EmptyState icon={IoReceiptOutline} title="Sin ventas" />
          : <div className="overflow-x-auto"><table className="data-table min-w-[920px]">
            <thead><tr><th>Venta</th><th>Fecha</th><th>Cajero</th><th>Cliente</th><th>Ítems</th><th>Pago</th><th>Total</th><th>Detalle</th></tr></thead>
            <tbody>{filtered.map(sale => <tr key={sale.id}>
              <td className="font-semibold text-brand-700">#{sale.id.slice(0, 8).toUpperCase()}</td>
              <td className="text-xs font-medium text-slate-500">{sale.createdAt ? new Date(sale.createdAt).toLocaleString("es-PE") : "—"}</td>
              <td>{sale.cashierName || "—"}</td><td>{sale.customerName || "Consumidor final"}</td>
              <td>{sale.itemCount} und.</td>
              <td><span className="badge badge-neutral">{paymentLabels[sale.paymentMethod] || sale.paymentMethod}</span></td>
              <td className="font-bold text-brand-700">{moneyFromCents(sale.totalCents)}</td>
              <td><Link to={`/panel/ventas/${sale.id}`} aria-label={`Ver venta ${sale.id.slice(0, 8)}`} title="Ver" className="text-link inline-flex items-center gap-1.5"><IoEyeOutline size={16} /></Link></td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </div>
  );
}
