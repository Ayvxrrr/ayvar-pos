import { useState } from "react";
import {
  IoArrowForwardOutline, IoLockClosedOutline, IoMailOutline, IoEyeOutline, IoEyeOffOutline,
  IoReloadOutline, IoBagHandleOutline, IoCubeOutline, IoStatsChartOutline, IoPeopleOutline,
  IoShieldCheckmarkOutline, IoCheckmarkCircleOutline,
} from "react-icons/io5";
import Logo from "../components/ui/Logo";
import Notice from "../components/ui/Notice";
import LoginBackdrop from "../components/auth/LoginBackdrop";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

const features = [
  { icon: IoBagHandleOutline, label: "Ventas" },
  { icon: IoCubeOutline, label: "Inventario" },
  { icon: IoPeopleOutline, label: "Clientes" },
  { icon: IoStatsChartOutline, label: "Reportes" },
];
const chartBars = [0.42, 0.58, 0.5, 0.72, 0.62, 0.86, 0.98];
const chartDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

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
      <LoginBackdrop />

      <section className="login-story" aria-label="Kaja+">
        <div className="login-brand">
          <Logo size={44} />
          <span className="login-brand-text">Kaja<span>+</span></span>
        </div>

        <div className="login-main">
          <p className="login-badge"><span className="login-badge-dot" /> Gestión comercial</p>
          <h2>Tu negocio,<br /><span>bajo control.</span></h2>
          <p className="login-lead">Ventas, inventario, clientes y reportes en un solo lugar.</p>

          <div className="login-showcase">
            <div className="login-preview" aria-hidden="true">
              <div className="login-preview-head">
                <div>
                  <p className="login-preview-kicker"><span className="login-live" /> Panel en vivo</p>
                  <p className="login-preview-title">Resumen de hoy</p>
                </div>
                <div className="login-window-dots"><i /><i /><i /></div>
              </div>

              <div className="login-metrics">
                <div className="login-metric"><span>Ventas</span><strong>S/ 4,280</strong><em>+12.4%</em></div>
                <div className="login-metric"><span>Tickets</span><strong>38</strong><em>+8 hoy</em></div>
                <div className="login-metric"><span>Stock bajo</span><strong>4</strong><em className="warn">Revisar</em></div>
              </div>

              <div className="login-chart">
                <div className="login-chart-bars">
                  {chartBars.map((height, i) => (
                    <span key={i} style={{ "--h": height, animationDelay: `${i * 180}ms` }} />
                  ))}
                </div>
                <div className="login-chart-labels">
                  {chartDays.map(day => <span key={day}>{day}</span>)}
                </div>
              </div>

              <div className="login-features">
                {features.map(({ icon: Icon, label }) => (
                  <span key={label} className="login-feature"><Icon size={15} />{label}</span>
                ))}
              </div>
            </div>

            <div className="login-float login-float-a" aria-hidden="true">
              <span className="login-float-icon"><IoCheckmarkCircleOutline size={19} /></span>
              <span><small>Venta registrada</small><strong>S/ 129.90</strong></span>
            </div>
            <div className="login-float login-float-b" aria-hidden="true">
              <span className="login-float-icon"><IoCubeOutline size={19} /></span>
              <span><small>Inventario</small><strong>Stock actualizado</strong></span>
            </div>
          </div>
        </div>

        <p className="login-trust">
          <IoShieldCheckmarkOutline size={16} /> Conexión segura y cifrada
        </p>
      </section>

      <section className="login-form-side">
        <div className="login-form-wrap">
          <div className="login-card page-enter">
            <div className="login-card-brand">
              <Logo size={40} />
              <span>Kaja<span>+</span></span>
            </div>

            <div className="login-card-head">
              <span className="login-lock" aria-hidden="true"><IoLockClosedOutline size={24} /></span>
              <div>
                <h1>Kaja<span>+</span></h1>
                <p className="login-card-sub">Inicia sesión para continuar.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="field-label mb-2">Correo electrónico</label>
                <div className="login-field">
                  <IoMailOutline size={20} />
                  <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="correo@ejemplo.com" className="field" />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="field-label mb-2">Contraseña</label>
                <div className="login-field">
                  <IoLockClosedOutline size={20} />
                  <input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" placeholder="••••••••" className="field pr-12" />
                  <button type="button" aria-label={showPassword ? "Ocultar clave" : "Mostrar clave"} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}
                    className="login-password-toggle">
                    {showPassword ? <IoEyeOffOutline size={19} /> : <IoEyeOutline size={19} />}
                  </button>
                </div>
              </div>

              <Notice message={formError || sessionError} />

              <button type="submit" disabled={submitting} className="btn btn-primary login-submit w-full justify-between">
                {submitting ? "Ingresando..." : "Iniciar sesión"}
                {submitting ? <IoReloadOutline size={19} className="animate-spin" /> : <IoArrowForwardOutline size={19} />}
              </button>

              {auth.currentUser && sessionError && (
                <button type="button" onClick={() => logout()} className="btn btn-ghost w-full">Cerrar sesión actual</button>
              )}
            </form>

            <p className="login-card-foot">
              <IoShieldCheckmarkOutline size={16} /> Acceso restringido a tu equipo
            </p>
          </div>
          <p className="login-footer">© {new Date().getFullYear()} Kaja+</p>
        </div>
      </section>
    </main>
  );
}
