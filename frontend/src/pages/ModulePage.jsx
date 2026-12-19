import { Link } from "react-router-dom";
import { IoArrowBackOutline, IoConstructOutline } from "react-icons/io5";
import PageHeader from "../components/ui/PageHeader";

export default function ModulePage({ title, description }) {
  return (
    <div className="space-y-5">
      <PageHeader title={title} description={description} />
      <div className="panel flex min-h-72 flex-col items-center justify-center p-8 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <IoConstructOutline size={28} />
        </div>
        <h2 className="mt-4 text-lg font-bold">En desarrollo</h2>
        <Link to="/panel" className="btn btn-primary mt-5">
          <IoArrowBackOutline size={16} /> Volver
        </Link>
      </div>
    </div>
  );
}
