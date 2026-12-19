export default function PageHeader({ icon: Icon, title, description, children }) {
  return (
    <div className="page-header">
      <div className="page-header-main">
        {Icon && <span className="page-header-icon"><Icon size={22} /></span>}
        <div className="min-w-0">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
