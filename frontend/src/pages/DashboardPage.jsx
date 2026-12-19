import { Link } from "react-router-dom";
import {
  IoCartOutline, IoWalletOutline, IoCubeOutline, IoWarningOutline,
  IoArrowForwardOutline, IoStorefrontOutline, IoGridOutline,
} from "react-icons/io5";
import StatCard from "../components/dashboard/StatCard";
import { navigation } from "../config/navigation";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";

const roleLabels = { admin: "Administrador", cashier: "Cajero", warehouse: "Almacén" };

export default function DashboardPage() {
  const { session } = useAuth();
  const { user, business } = session;

  const metrics = [
    { title: "Ventas de hoy", value: "—", icon: IoCartOutline, color: "blue" },
    { title: "Ingresos del día", value: "—", icon: IoWalletOutline, color: "green" },
    { title: "Productos activos", value: "—", icon: IoCubeOutline, color: "purple" },
    { title: "Alertas de stock", value: "—", icon: IoWarningOutline, color: "orange" },
  ];

  const quickLinks = navigation.filter(item => item.path !== "/panel" && item.roles.includes(user.role));

  return (
    <div className="space-y-5">
      <PageHeader icon={IoGridOutline} title={`Hola, ${user.name}`} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(metric => <StatCard key={metric.title} {...metric} />)}
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="panel xl:col-span-2">
          <div className="panel-heading"><h2 className="panel-title">Resumen de ventas</h2><span className="badge badge-neutral">Sin datos</span></div>
          <div className="flex min-h-52 items-center justify-center p-4">
            <EmptyState icon={IoCartOutline} title="Sin estadísticas todavía" />
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="panel-title">Negocio</h2>
          <div className="mt-4 flex items-center gap-3">
            <span className="section-icon"><IoStorefrontOutline size={20} /></span>
            <p className="min-w-0 truncate text-sm font-bold text-slate-800">{business.name}</p>
          </div>
          <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-xs">
            <div className="flex justify-between gap-3"><span className="text-slate-400">Moneda</span><span className="font-semibold text-slate-700">{business.currency}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Rol</span><span className="font-semibold text-slate-700">{roleLabels[user.role] || user.role}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Estado</span><span className="badge badge-success"><span className="size-1.5 rounded-full bg-current" />Activo</span></div>
          </div>
        </section>
      </div>

      {quickLinks.length > 0 && <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Accesos</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.slice(0, 4).map(item => <Link key={item.path} to={item.path} className="quick-link group">
            <span className="flex items-center gap-2.5 text-[13px] font-semibold"><item.icon size={18} className="text-brand-600" />{item.label}</span>
            <IoArrowForwardOutline size={16} className="text-slate-300 group-hover:translate-x-0.5 group-hover:text-brand-600" />
          </Link>)}
        </div>
      </section>}
    </div>
  );
}
