import { Link } from "react-router-dom";
import { IoShieldHalfOutline, IoArrowBackOutline } from "react-icons/io5";

export default function AccessDeniedPage() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <div className="panel page-enter max-w-md p-8 text-center sm:p-10">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-amber-100 bg-amber-50 text-amber-600">
          <IoShieldHalfOutline size={32} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold">Acceso restringido</h1>
        <p className="mt-2 text-sm text-slate-500">Sin permisos para esta sección.</p>
        <Link to="/panel" className="btn btn-primary mt-6">
          <IoArrowBackOutline size={16} /> Ir al inicio
        </Link>
      </div>
    </div>
  );
}
