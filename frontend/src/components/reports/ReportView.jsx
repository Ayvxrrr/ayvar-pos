import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoStatsChartOutline, IoReceiptOutline, IoWalletOutline, IoCubeOutline, IoWarningOutline,
  IoCalendarClearOutline, IoDownloadOutline, IoDocumentTextOutline, IoRefreshOutline,
  IoBagHandleOutline, IoTrendingUpOutline, IoAddOutline, IoArrowForwardOutline, IoGridOutline,
} from "react-icons/io5";
import {
  ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis,
  Tooltip, BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";
import { moneyFromCents } from "../../services/api";
import { getReport, downloadReport, businessToday, dateMinusDays } from "../../services/reports";
import PageHeader from "../ui/PageHeader";
import StatCard from "../dashboard/StatCard";
import EmptyState from "../ui/EmptyState";
import Notice from "../ui/Notice";

const paymentLabels = { cash: "Efectivo", card: "Tarjeta", transfer: "Transferencia", yape: "Yape" };
const PIE_COLORS = ["#0e7a61", "#4fb4a5", "#8f86c9", "#e0a84f", "#d07a8e"];
const box = "panel chart-panel min-w-0 p-5";
const btn = "btn btn-secondary";

function displayDate(day) {
  const [, month, date] = day.split("-");
  return `${date}/${month}`;
}

export default function ReportView({ mode = "reports" }) {
  const today = businessToday();
  const firstOfMonth = `${today.slice(0, 7)}-01`;
  const [from, setFrom] = useState(mode === "dashboard" ? dateMinusDays(today, 29) : firstOfMonth);
  const [to, setTo] = useState(today);
  const [period, setPeriod] = useState({ from, to });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getReport(period.from, period.to)
      .then(data => { if (active) setReport(data); })
      .catch(err => { if (active) { setReport(null); setError(err.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period, reloadCount]);

  const submit = useCallback((event) => {
    event.preventDefault();
    if (from > to) { setError("La fecha inicial no puede superar la final."); return; }
    const nDays = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1;
    if (nDays > 93) { setError("Máximo 93 días por consulta."); return; }
    setError("");
    setPeriod({ from, to });
    setReloadCount(n => n + 1);
  }, [from, to]);

  function preset(name) {
    const nextToday = businessToday();
    const first = name === "today" ? nextToday : name === "week" ? dateMinusDays(nextToday, 6)
      : name === "month" ? `${nextToday.slice(0, 7)}-01` : dateMinusDays(nextToday, 29);
    setFrom(first); setTo(nextToday);
    setPeriod({ from: first, to: nextToday });
    setReloadCount(n => n + 1);
  }

  async function exportFile(format) {
    try {
      setDownloading(format);
      setError("");
      await downloadReport(period.from, period.to, format);
    } catch (err) { setError(err.message); }
    finally { setDownloading(""); }
  }

  const summary = report?.summary;
  const days = report?.days || [];
  const top = report?.topProducts || [];
  const payments = report?.paymentMethods || [];
  const lowStock = report?.lowStock || [];
  const recent = report?.recentSales || [];
  const isFull = mode === "reports";
  const metricCards = summary ? [
    { title: "Ventas", value: summary.saleCount.toLocaleString("es-PE"), icon: IoReceiptOutline },
    { title: "Ingresos", value: moneyFromCents(summary.revenueCents), icon: IoWalletOutline },
    { title: "Unidades", value: summary.unitsSold.toLocaleString("es-PE"), icon: IoBagHandleOutline },
    { title: "Ticket promedio", value: moneyFromCents(summary.averageTicketCents), icon: IoTrendingUpOutline },
    { title: "Productos activos", value: summary.activeProductCount.toLocaleString("es-PE"), icon: IoCubeOutline },
    { title: "Stock bajo", value: summary.lowStockCount.toLocaleString("es-PE"), icon: IoWarningOutline },
  ] : [];

  return <div className="space-y-5">
    <PageHeader icon={isFull ? IoStatsChartOutline : IoGridOutline} title={isFull ? "Reportes" : "Resumen"}>
      {!isFull && <>
        <Link className={btn} to="/panel/reportes"><IoStatsChartOutline size={15} /> Reportes</Link>
        <Link className="btn btn-primary" to="/panel/ventas"><IoAddOutline size={17} /> Venta</Link>
      </>}
    </PageHeader>

    <form onSubmit={submit} className="panel space-y-3 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="mr-auto hidden items-center gap-2 self-center pr-4 xl:flex">
          <IoCalendarClearOutline size={17} className="text-brand-600" />
          <span className="text-xs font-bold text-slate-700">{period.from} → {period.to}</span>
        </div>
        <label className="field-label flex min-w-32 flex-1 flex-col gap-1.5 xl:max-w-44">Desde
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} required className="field" />
        </label>
        <label className="field-label flex min-w-32 flex-1 flex-col gap-1.5 xl:max-w-44">Hasta
          <input type="date" value={to} onChange={e => setTo(e.target.value)} required className="field" />
        </label>
        <button type="submit" disabled={loading} className="btn btn-primary">Aplicar</button>
        <button type="button" aria-label="Actualizar" disabled={loading} onClick={() => setReloadCount(n => n + 1)} className="icon-button size-10">
          <IoRefreshOutline size={17} className={loading ? "animate-spin" : ""} />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[["Hoy", "today"], ["7 días", "week"], ["30 días", "last30"], ["Este mes", "month"]].map(([label, value]) =>
          <button type="button" key={value} disabled={loading} onClick={() => preset(value)}
            aria-pressed={period.to === today && period.from === (value === "today" ? today : value === "week" ? dateMinusDays(today, 6) : value === "month" ? firstOfMonth : dateMinusDays(today, 29))}
            className="filter-chip">{label}</button>
        )}
        {isFull && <div className="ml-auto flex gap-2">
          <button type="button" aria-label="Exportar CSV" title="Exportar CSV" disabled={!!downloading || loading || !report} onClick={() => exportFile("csv")} className={`${btn} px-3`}>
            <IoDownloadOutline size={16} /> {downloading === "csv" ? "..." : "CSV"}
          </button>
          <button type="button" aria-label="Descargar PDF" title="Descargar PDF" disabled={!!downloading || loading || !report} onClick={() => exportFile("pdf")} className={`${btn} px-3`}>
            <IoDocumentTextOutline size={16} /> {downloading === "pdf" ? "..." : "PDF"}
          </button>
        </div>}
      </div>
    </form>

    <Notice message={error} />
    {loading ? <div role="status" aria-label="Cargando" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => <div key={i} className="panel p-5"><div className="skeleton h-3 w-24" /><div className="skeleton mt-4 h-7 w-32" /></div>)}
    </div> : report && <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Indicadores">
        {metricCards.map((m, i) => <StatCard key={m.title} {...m} color={["blue", "green", "purple", "green", "blue", "orange"][i]} />)}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={box}>
          <div className="flex items-center justify-between">
            <h2 className="panel-title">Ingresos por día</h2>
            <span className="badge badge-success"><span className="size-1.5 rounded-full bg-brand-500" />Ingresos</span>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={days.map(row => ({ ...row, label: displayDate(row.date), revenue: row.revenueCents / 100 }))} margin={{ top: 5, right: 12, bottom: 0, left: 0 }}>
                <defs><linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#189474" stopOpacity={.22} /><stop offset="100%" stopColor="#189474" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#edf1f3" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 11 }} minTickGap={18} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} width={56} />
                <Tooltip formatter={value => [new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value), "Ingresos"]} />
                <Area type="monotone" dataKey="revenue" name="Ingresos" stroke="#0e7a61" fill="url(#revenue-fill)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className={box}>
          <h2 className="panel-title">Más vendidos</h2>
          {top.length ? <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top.slice(0, 7).map(p => ({ ...p, label: p.name.length > 15 ? p.name.slice(0, 15) + "…" : p.name }))} layout="vertical" margin={{ top: 0, right: 18, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#edf1f3" strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" allowDecimals={false} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="label" stroke="#94a3b8" width={105} tick={{ fontSize: 11 }} />
                <Tooltip formatter={value => [value, "Unidades"]} />
                <Bar dataKey="units" fill="#4fb4a5" radius={[0, 5, 5, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div> : <EmptyState icon={IoStatsChartOutline} title="Sin ventas" />}
        </section>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className={box}>
          <h2 className="panel-title">Métodos de pago</h2>
          {payments.length ? <div className="mt-3 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={payments.map(p => ({ ...p, label: paymentLabels[p.method] || p.method, value: p.revenueCents }))} dataKey="value" nameKey="label" innerRadius={58} outerRadius={82} paddingAngle={4} cornerRadius={4}>
                  {payments.map((p, i) => <Cell key={p.method} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={cents => [moneyFromCents(cents), "Total"]} />
                <Legend iconType="circle" iconSize={7} />
              </PieChart>
            </ResponsiveContainer>
          </div> : <EmptyState icon={IoWalletOutline} title="Sin pagos" />}
        </section>
        <section className={box}>
          <div className="flex items-center justify-between">
            <h2 className="panel-title"><IoWarningOutline size={16} className="text-amber-500" /> Stock bajo</h2>
            <Link to="/panel/inventario" aria-label="Ver inventario" className="icon-button size-8 border-transparent"><IoArrowForwardOutline size={15} /></Link>
          </div>
          <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
            {lowStock.length ? lowStock.map(p => <div key={p.sku} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5 text-sm">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600"><IoCubeOutline size={15} /></span>
                <div className="min-w-0"><p className="truncate text-xs font-bold">{p.name}</p><p className="text-[10px] text-slate-400">{p.sku}</p></div>
              </div>
              <div className="shrink-0 text-right"><span className="badge badge-warning">{p.stock} uds.</span><p className="mt-0.5 text-[10px] text-slate-400">Mín. {p.minStock}</p></div>
            </div>) : <EmptyState icon={IoCubeOutline} title="Inventario al día" />}
          </div>
        </section>
      </div>
      <section className="panel overflow-hidden">
        <div className="panel-heading">
          <h2 className="panel-title"><IoReceiptOutline size={17} /> Últimas ventas</h2>
          <Link className="text-link inline-flex items-center gap-1 text-xs" to="/panel/ventas/historial">Historial <IoArrowForwardOutline size={13} /></Link>
        </div>
        <div className="overflow-x-auto"><table className="data-table min-w-[620px]">
          <thead><tr><th>Fecha</th><th>Venta</th><th>Cliente</th><th>Pago</th><th className="text-right">Total</th></tr></thead>
          <tbody>{recent.map(s => <tr key={s.id}>
            <td className="text-xs text-slate-500">{new Date(s.createdAt).toLocaleString("es-PE", { timeZone: "America/Lima" })}</td>
            <td><Link className="text-link text-xs" to={`/panel/ventas/${s.id}`}>#{s.id.slice(0, 8).toUpperCase()}</Link></td>
            <td className="text-xs">{s.customerName}</td>
            <td><span className="badge badge-neutral">{paymentLabels[s.paymentMethod] || s.paymentMethod}</span></td>
            <td className="text-right font-semibold">{moneyFromCents(s.totalCents)}</td>
          </tr>)}</tbody>
        </table></div>
        {!recent.length && <EmptyState icon={IoReceiptOutline} title="Sin ventas en el período" />}
      </section>
    </>}
  </div>;
}
