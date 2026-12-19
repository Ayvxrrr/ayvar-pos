import { IoAlertCircleOutline, IoCheckmarkCircleOutline } from "react-icons/io5";

export default function Notice({ message, type = "error" }) {
  if (!message) return null;
  const Icon = type === "error" ? IoAlertCircleOutline : IoCheckmarkCircleOutline;
  return (
    <div role={type === "error" ? "alert" : "status"}
      className={`mb-4 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-[13px] leading-snug ${type === "error"
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : "border-brand-200 bg-brand-50 text-brand-700"}`}>
      <Icon size={18} className="shrink-0" />
      <span>{message}</span>
    </div>
  );
}
