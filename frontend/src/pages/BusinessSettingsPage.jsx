import { useEffect, useState } from "react";
import { IoSaveOutline, IoStorefrontOutline, IoInformationCircleOutline, IoReceiptOutline } from "react-icons/io5";
import { api } from "../services/api";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import { useAuth } from "../context/AuthContext";

const fields = [
  { key: "name", label: "Nombre comercial *", maxLength: 120, required: true },
  { key: "phone", label: "Teléfono", maxLength: 25 },
  { key: "address", label: "Dirección", maxLength: 200 },
  { key: "taxId", label: "RUC", maxLength: 11 },
];
const inputClass = "field";

export default function BusinessSettingsPage() {
  const { session } = useAuth();
  const publicDemo = session.user.publicDemo === true;
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let alive = true;
    api("/api/settings").then(r => { if (alive) setForm(r.settings); })
      .catch(e => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  async function save(e) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const { name, phone, address, taxId, receiptFooter } = form;
      await api("/api/settings", { method: "PUT", body: { name, phone, address, taxId, receiptFooter } });
      setNotice("Cambios guardados.");
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return <div className="space-y-5">
    <PageHeader icon={IoStorefrontOutline} title="Configuración" />
    <Notice message={error} /><Notice message={notice} type="success" />
    {loading && <div className="panel"><EmptyState loading title="Cargando..." /></div>}
    {form && <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <form onSubmit={save} className="panel min-w-0 space-y-5 p-5">
        <h2 className="panel-title"><span className="section-icon size-9"><IoStorefrontOutline size={18} /></span>Datos del negocio</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(field => <label key={field.key} className="field-label space-y-1.5">{field.label}
            <input className={inputClass} disabled={publicDemo} required={field.required} maxLength={field.maxLength}
              value={form[field.key] || ""} onChange={e => setForm(v => ({ ...v, [field.key]: e.target.value }))} />
          </label>)}
          <label className="field-label space-y-1.5">Moneda
            <input className={`${inputClass} opacity-60`} disabled value={form.currency || "PEN"} />
          </label>
        </div>
        <label className="field-label block space-y-1.5 border-t border-slate-100 pt-4">Mensaje para tickets
          <textarea className={inputClass} disabled={publicDemo} rows={2} maxLength={220} value={form.receiptFooter || ""}
            onChange={e => setForm(v => ({ ...v, receiptFooter: e.target.value }))} placeholder="Gracias por su compra" />
        </label>
        <p className="flex items-center gap-1.5 text-[11px] text-slate-400"><IoInformationCircleOutline size={14} className="shrink-0 text-brand-600" /> RUC sin validación SUNAT.</p>
        <button disabled={saving || publicDemo} className="btn btn-primary"><IoSaveOutline size={16} />{saving ? "Guardando..." : publicDemo ? "Solo lectura (demo)" : "Guardar"}</button>
      </form>
      <aside className="panel overflow-hidden">
        <div className="panel-heading"><h2 className="panel-title"><IoReceiptOutline size={17} /> Vista previa</h2></div>
        <div className="bg-slate-50 p-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <IoStorefrontOutline size={24} className="mx-auto mb-2.5 text-brand-600" />
            <p className="break-words text-sm font-extrabold tracking-tight">{form.name || "Tu negocio"}</p>
            <div className="mt-2 space-y-1 text-[10px] leading-relaxed text-slate-500">
              {form.address && <p className="break-words">{form.address}</p>}
              {form.phone && <p>{form.phone}</p>}
              {form.taxId && <p>RUC: {form.taxId}</p>}
            </div>
            <div className="my-4 space-y-2.5 border-y border-dashed border-slate-200 py-3" aria-hidden="true">
              <div className="flex justify-between gap-8"><span className="h-1.5 w-20 rounded bg-slate-100" /><span className="h-1.5 w-7 rounded bg-slate-100" /></div>
              <div className="h-1.5 w-16 rounded bg-slate-100" /><div className="h-1.5 w-24 rounded bg-slate-100" />
            </div>
            <p className="break-words text-[11px] font-semibold text-brand-700">{form.receiptFooter || "Gracias por su compra"}</p>
            <p className="mt-4 text-[7px] tracking-[.16em] text-slate-400">AYVAR POS · TICKET INTERNO</p>
          </div>
        </div>
      </aside>
    </div>}
  </div>;
}
