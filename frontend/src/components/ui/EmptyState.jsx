import { IoFileTrayOutline, IoReloadOutline } from "react-icons/io5";

export default function EmptyState({ icon: Icon = IoFileTrayOutline, title, description, loading = false }) {
  return (
    <div className="empty-state" role={loading ? "status" : undefined}>
      <div className="empty-state-icon">
        {loading ? <IoReloadOutline size={22} className="animate-spin text-brand-600" /> : <Icon size={22} />}
      </div>
      <p className="text-sm font-semibold text-slate-600">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">{description}</p>}
    </div>
  );
}
