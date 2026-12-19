import { useCallback, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { IoMenuOutline, IoLogOutOutline, IoChevronForwardOutline, IoCalendarClearOutline } from "react-icons/io5";
import Sidebar from "./Sidebar";
import AssistantWidget from "../assistant/AssistantWidget";
import Notice from "../ui/Notice";
import { useAuth } from "../../context/AuthContext";
import { navigation } from "../../config/navigation";

const roleLabels = { admin: "Administrador", cashier: "Cajero", warehouse: "Almacén" };

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, business } = session;
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const currentPage = navigation.find(item => item.path !== "/panel" && pathname.startsWith(item.path)) || navigation[0];
  const date = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Lima" }).format(new Date());
  const PageIcon = currentPage.icon;

  async function handleLogout() {
    try {
      setLogoutError("");
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("No se pudo cerrar la sesión.");
    }
  }

  return <div className="min-h-screen">
    <a href="#main-content" className="skip-link">Ir al contenido</a>
    <Sidebar open={sidebarOpen} onClose={closeSidebar} />
    <div className="flex min-h-screen min-w-0 flex-col lg:ml-64">
      <header className="app-topbar sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 px-4 md:px-7">
        <div className="flex min-w-0 items-center gap-2.5">
          <button type="button" aria-label="Abrir menú" aria-expanded={sidebarOpen} aria-controls="main-sidebar" onClick={() => setSidebarOpen(true)} className="icon-button lg:hidden"><IoMenuOutline size={20} /></button>
          <nav aria-label="Ruta actual" className="flex min-w-0 items-center gap-2 text-xs">
            <Link to="/panel" title={business.name} className="hidden items-center gap-1.5 text-slate-400 hover:text-brand-700 sm:flex"><IoChevronForwardOutline size={12} className="rotate-180" /><span className="max-w-36 truncate">{business.name}</span></Link>
            <IoChevronForwardOutline size={12} className="hidden text-slate-300 sm:block" />
            <span className="flex items-center gap-1.5 truncate font-bold text-slate-700"><PageIcon size={14} className="text-brand-600" />{currentPage.label}</span>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2 md:gap-4">
          <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-500 xl:flex"><IoCalendarClearOutline size={14} className="text-brand-600" /><span>{date}</span></div>
          <div className="flex items-center gap-2.5 md:border-l md:border-slate-200 md:pl-4">
            <div className="flex size-8 items-center justify-center rounded-lg bg-ink-800 text-xs font-extrabold text-white">{user.name?.charAt(0)?.toUpperCase() || "U"}</div>
            <div className="hidden sm:block"><p className="max-w-36 truncate text-xs font-bold text-slate-700">{user.name}</p><p className="text-[10px] text-slate-400">{roleLabels[user.role] || user.role}</p></div>
          </div>
          <button type="button" onClick={handleLogout} title="Cerrar sesión" aria-label="Cerrar sesión" className="icon-button border-transparent bg-transparent hover:border-rose-100 hover:bg-rose-50 hover:text-rose-600"><IoLogOutOutline size={17} /></button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1536px] flex-1 p-4 outline-none sm:p-6 xl:p-7">
        <Notice message={logoutError} />
        {user.publicDemo && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
          <span className="rounded-md bg-amber-200/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">Demo</span>
          Datos ficticios y compartidos · Configuración y usuarios protegidos.
        </div>}
        <div key={pathname} className="page-enter"><Outlet /></div>
      </main>
    </div>
    <AssistantWidget />
  </div>;
}
