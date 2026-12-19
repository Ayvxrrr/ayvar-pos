import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { IoArrowBackOutline, IoReceiptOutline, IoPersonOutline, IoEyeOutline } from "react-icons/io5";
import { api, moneyFromCents } from "../services/api";
import Notice from "../components/ui/Notice";
import EmptyState from "../components/ui/EmptyState";

export default function CustomerHistoryPage() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    Promise.all([
      api(`/api/customers/${encodeURIComponent(id)}`),
      api(`/api/customers/${encodeURIComponent(id)}/sales`),
    ]).then(([profile, history]) => {
      if (active) { setCustomer(profile.customer); setSales(history.sales); }
    }).catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const listedTotal = useMemo(() => sales.reduce((sum, sale) => sum + sale.totalCents, 0), [sales]);

  return <div className="space-y-5">
    <Link to="/panel/clientes" className="btn btn-secondary"><IoArrowBackOutline size={16} /> Clientes</Link>
    <Notice message={error} />
    {loading ? <div className="panel"><EmptyState loading title="Cargando..." /></div> : customer && <>
      <section className="panel p-5">
        <div className="flex items-start gap-3.5">
          <div className="section-icon size-12 rounded-2xl"><IoPersonOutline size={22} /></div>
          <div className="min-w-0">
            <h1 className="break-words text-xl font-extrabold">{customer.name}</h1>
            <p className="mt-1 text-xs text-slate-500">{customer.documentNumber ? `${customer.documentType.toUpperCase()}: ${customer.documentNumber}` : "Sin documento"}</p>
            {(customer.email || customer.phone) && <p className="mt-0.5 text-xs text-slate-400">{customer.email} {customer.phone}</p>}
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><p className="text-[11px] font-semibold text-slate-500">Compras</p><p className="mt-1 text-2xl font-extrabold tracking-tight">{sales.length}</p></div>
          <div className="rounded-xl border border-brand-100 bg-brand-50 p-4"><p className="text-[11px] font-semibold text-brand-700">Total</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-brand-700">{moneyFromCents(listedTotal)}</p></div>
        </div>
      </section>
      <section className="panel overflow-hidden">
        <div className="panel-heading"><h2 className="panel-title"><IoReceiptOutline size={17} /> Historial</h2></div>
        {sales.length === 0 ? <EmptyState icon={IoReceiptOutline} title="Sin compras" /> :
          <div className="overflow-x-auto"><table className="data-table min-w-[620px]">
            <thead><tr><th>Venta</th><th>Fecha</th><th>Unidades</th><th>Cajero</th><th>Total</th><th></th></tr></thead>
            <tbody>{sales.map(sale => <tr key={sale.id}>
              <td className="font-semibold">#{sale.saleId.slice(0, 8).toUpperCase()}</td>
              <td className="text-xs font-medium text-slate-500">{sale.createdAt ? new Date(sale.createdAt).toLocaleString("es-PE") : "—"}</td>
              <td>{sale.itemCount}</td><td>{sale.cashierName}</td>
              <td className="font-bold text-brand-700">{moneyFromCents(sale.totalCents)}</td>
              <td><Link to={`/panel/ventas/${sale.saleId}`} aria-label="Ver venta" title="Ver" className="text-link inline-flex items-center"><IoEyeOutline size={16} /></Link></td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </>}
  </div>;
}
