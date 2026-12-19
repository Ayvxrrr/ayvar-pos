const colors = {
  blue: "bg-sky-50 text-sky-600 border-sky-100",
  green: "bg-brand-50 text-brand-600 border-brand-100",
  purple: "bg-violet-50 text-violet-600 border-violet-100",
  orange: "bg-amber-50 text-amber-600 border-amber-100",
};
const accents = { blue: "#0284c7", green: "#0e7a61", purple: "#7c3aed", orange: "#d97706" };

export default function StatCard({ title, value, description, icon: Icon, color = "blue" }) {
  return (
    <div className="stat-card" style={{ "--stat-accent": accents[color] }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-500">{title}</p>
          <h3 className="stat-value">{value}</h3>
        </div>
        <div className={`rounded-xl border p-2.5 ${colors[color]}`}>
          <Icon size={19} />
        </div>
      </div>
      {description && <p className="mt-2.5 text-[11px] leading-snug text-slate-400">{description}</p>}
    </div>
  );
}
