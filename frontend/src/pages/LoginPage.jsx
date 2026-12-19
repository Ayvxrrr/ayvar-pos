import { useState } from "react";
import {
  IoArrowForwardOutline, IoLockClosedOutline, IoMailOutline, IoEyeOutline, IoEyeOffOutline,
  IoReloadOutline, IoBagHandleOutline, IoCubeOutline, IoStatsChartOutline, IoShieldCheckmarkOutline,
} from "react-icons/io5";
import Logo from "../components/ui/Logo";
import Notice from "../components/ui/Notice";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, logout, error: sessionError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      await login(email, password);
    } catch (err) {
      if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(err.code)) {
        setFormError("Correo o contraseña incorrectos.");
      } else {
        setFormError("No se pudo iniciar sesión. Inténtalo nuevamente.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Ayvar POS">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <span className="text-xl font-extrabold tracking-tight">ayvar<span className="ml-1.5 rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">POS</span></span>
        </div>
        <div className="my-auto pt-12">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-emerald-200">
            <span className="size-1.5 rounded-full bg-emerald-300" /> Gestión comercial
          </p>
          <h2>Tu negocio,<br /><span>bajo control.</span></h2>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-300">Ventas, inventario y reportes en un solo lugar.</p>

          <div className="login-preview" aria-hidden="true">
            <div className="grid grid-cols-[1fr_1.15fr] gap-3">
              <div className="space-y-2">
                {[[IoBagHandleOutline, "Ventas"], [IoCubeOutline, "Inventario"], [IoStatsChartOutline, "Reportes"]].map(([Icon, label]) =>
                  <div key={label} className="login-preview-row"><Icon size={15} /><span>{label}</span></div>)}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3.5">
                <div className="flex h-24 items-end gap-2">
                  {[34, 48, 40, 66, 58, 82, 100].map((height, i) =>
                    <div key={i} className="illustration-bar" style={{ height: `${height}%`, animationDelay: `${140 + i * 70}ms`, opacity: .55 + i * .06 }} />)}
                </div>
                <div className="mt-3 h-px bg-white/10" />
              </div>
            </div>
          </div>
        </div>
        <p className="flex items-center gap-2 text-[10px] font-medium tracking-wide text-slate-400">
          <IoShieldCheckmarkOutline size={14} className="text-emerald-300" /> Conexión segura
        </p>
      </section>

      <section className="login-form-side">
        <div className="login-form-inner page-enter">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo size={34} /><span className="text-xl font-extrabold tracking-tight text-slate-800">ayvar <span className="text-brand-600">POS</span></span>
          </div>
          <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-ink-800 text-white shadow-lg shadow-slate-900/10"><IoLockClosedOutline size={21} /></div>
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[30px]">Ayvar POS</h1>
          <p className="mt-1.5 mb-7 text-sm text-slate-500">Inicia sesión para continuar.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="field-label mb-1.5">Correo electrónico</label>
              <div className="login-field">
                <IoMailOutline size={18} />
                <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="correo@ejemplo.com" className="field" />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="field-label mb-1.5">Contraseña</label>
              <div className="login-field">
                <IoLockClosedOutline size={18} />
                <input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" placeholder="••••••••" className="field pr-12" />
                <button type="button" aria-label={showPassword ? "Ocultar clave" : "Mostrar clave"} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-brand-600">
                  {showPassword ? <IoEyeOffOutline size={18} /> : <IoEyeOutline size={18} />}
                </button>
              </div>
            </div>

            <Notice message={formError || sessionError} />

            <button type="submit" disabled={submitting} className="btn btn-primary mt-2 min-h-12 w-full justify-between px-4">
              {submitting ? "Ingresando..." : "Iniciar sesión"}
              {submitting ? <IoReloadOutline size={18} className="animate-spin" /> : <IoArrowForwardOutline size={18} />}
            </button>

            {auth.currentUser && sessionError && (
              <button type="button" onClick={() => logout()} className="btn btn-ghost w-full">Cerrar sesión actual</button>
            )}
          </form>

          <p className="mt-6 text-center text-[11px] text-slate-400">Acceso restringido a tu equipo.</p>
        </div>
        <p className="login-footer">© {new Date().getFullYear()} Ayvar POS</p>
      </section>
    </main>
  );
}
