import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import { IoCloseOutline, IoStorefrontOutline, IoChevronForwardOutline } from "react-icons/io5";
import { navigation } from "../../config/navigation";
import { useAuth } from "../../context/AuthContext";
import Logo from "../ui/Logo";

const groups = [
  { label: "Operación", paths: ["/panel", "/panel/ventas", "/panel/productos", "/panel/categorias", "/panel/inventario", "/panel/clientes"] },
  { label: "Administración", paths: ["/panel/reportes", "/panel/usuarios", "/panel/auditoria", "/panel/configuracion"] },
];
const roleLabels = { admin: "Administrador", cashier: "Cajero", warehouse: "Almacén" };

export default function Sidebar({ open, onClose }) {
  const { session } = useAuth();
  const sidebar = useRef(null);
  const role = session.user.role;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sidebar.current?.querySelector("button")?.focus();
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const focusable = [...sidebar.current.querySelectorAll("a, button")].filter(el => el.getClientRects().length);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  return <>
    {open && <button type="button" aria-label="Cerrar menú lateral" onClick={onClose}
      className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden" />}
    <aside ref={sidebar} id="main-sidebar" aria-label="Menú del negocio"
      className={`app-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col transition-[transform,visibility] duration-300 ${open ? "visible translate-x-0" : "invisible -translate-x-full"} lg:visible lg:translate-x-0`}>
      <div className="sidebar-brand flex h-16 shrink-0 items-center justify-between px-5">
        <div className="flex items-center gap-2.5">
          <Logo size={32} />
          <p className="text-lg font-extrabold tracking-tight text-white">ayvar<span className="ml-1.5 rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">POS</span></p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar menú" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"><IoCloseOutline size={19} /></button>
      </div>

      <div className="mx-4 mt-4 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-200"><IoStorefrontOutline size={16} /></span>
        <p className="min-w-0 flex-1 truncate text-xs font-bold text-white">{session.business.name}</p>
        <IoChevronForwardOutline size={13} className="shrink-0 text-slate-500" />
      </div>

      <nav aria-label="Navegación principal" className="mt-5 flex-1 space-y-5 overflow-y-auto px-3.5 pb-4">
        {groups.map(group => {
          const items = group.paths.map(path => navigation.find(item => item.path === path)).filter(item => item?.roles.includes(role));
          if (!items.length) return null;
          return <div key={group.label}>
            <p className="mb-1.5 px-2.5 text-[9px] font-bold uppercase tracking-[.18em] text-slate-500">{group.label}</p>
            <div className="space-y-0.5">{items.map(item => <NavLink key={item.path} to={item.path} end={item.path === "/panel"} onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
              <item.icon size={17} /><span>{item.label}</span>
            </NavLink>)}</div>
          </div>;
        })}
      </nav>

      <div className="mx-4 mb-4 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/15 text-xs font-extrabold text-emerald-200">{session.user.name?.charAt(0)?.toUpperCase() || "U"}</span>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-white">{session.user.name}</p>
          <p className="truncate text-[10px] text-slate-400">{roleLabels[role] || role}</p>
        </div>
      </div>
    </aside>
  </>;
}
