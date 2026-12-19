import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  IoSparklesOutline, IoCloseOutline, IoTrashOutline, IoSendOutline,
  IoReloadOutline, IoAlertCircleOutline, IoCartOutline, IoLayersOutline,
  IoShieldCheckmarkOutline, IoStatsChartOutline,
} from "react-icons/io5";
import { api } from "../../services/api";

const suggestions = [
  { icon: IoCartOutline, label: "Vender", question: "¿Cómo registro una venta?" },
  { icon: IoLayersOutline, label: "Stock", question: "¿Cómo ajusto el stock de un producto?" },
  { icon: IoShieldCheckmarkOutline, label: "Roles", question: "¿Qué puede hacer cada rol?" },
  { icon: IoStatsChartOutline, label: "Reportes", question: "¿Cómo exporto un reporte?" },
];

function InlineText({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>
  );
}

function MessageText({ text }) {
  return <div className="space-y-1">{text.split("\n").map((raw, i) => {
    const line = raw.trim();
    if (!line) return <div key={i} className="h-1.5" />;
    const bullet = /^([-*•]|\d+\.)\s+/.exec(line);
    return <p key={i} className="flex gap-1.5 leading-relaxed">
      {bullet && <span className="mt-px shrink-0 text-brand-500">•</span>}
      <span><InlineText text={bullet ? line.slice(bullet[0].length) : line} /></span>
    </p>;
  })}</div>;
}

export default function AssistantWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onKeyDown(event) { if (event.key === "Escape") setOpen(false); }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, error, open]);

  async function ask(text) {
    const question = (text ?? input).trim();
    if (question.length < 2 || busy) return;
    const history = messages.slice(-8).map(({ role, text: content }) => ({ role, text: content }));
    setMessages(prev => [...prev, { role: "user", text: question }]);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const data = await api("/api/assistant", {
        method: "POST",
        body: { message: question, history, page: pathname },
      });
      setMessages(prev => [...prev, { role: "assistant", text: data.reply }]);
    } catch (err) {
      setError(err.message || "No se pudo consultar al asistente.");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function reset() {
    setMessages([]);
    setError("");
    setInput("");
  }

  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} aria-label="Abrir asistente"
      aria-expanded={open} aria-controls="assistant-panel" className="assistant-launcher fixed right-4 bottom-4 z-40">
      <IoSparklesOutline size={20} />
      <span className="hidden sm:inline">Asistente</span>
    </button>
  );

  return (
    <section id="assistant-panel" role="dialog" aria-label="Asistente Ayvar POS"
      className="assistant-panel fixed inset-x-3 bottom-3 z-50 flex h-[min(560px,calc(100svh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[390px]">
      <header className="assistant-header flex shrink-0 items-center justify-between gap-3 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-200"><IoSparklesOutline size={17} /></span>
          <div>
            <p className="text-sm leading-tight font-extrabold">Asistente</p>
            <p className="text-[10px] text-slate-300">Ayvar POS</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && <button type="button" onClick={reset} aria-label="Limpiar conversación" title="Limpiar"
            className="flex size-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><IoTrashOutline size={16} /></button>}
          <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente"
            className="flex size-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><IoCloseOutline size={18} /></button>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4" aria-live="polite">
        {messages.length === 0 && !busy && <div className="flex h-full flex-col items-center justify-center text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><IoSparklesOutline size={23} /></span>
          <p className="mt-3 text-sm font-bold text-slate-700">¿En qué te ayudo?</p>
          <div className="mt-4 grid w-full max-w-xs grid-cols-2 gap-2">
            {suggestions.map(item => <button key={item.label} type="button" onClick={() => ask(item.question)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-xs font-semibold text-slate-600 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700">
              <item.icon size={15} className="shrink-0 text-brand-600" />{item.label}
            </button>)}
          </div>
        </div>}

        {messages.map((message, index) => <div key={index}
          className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          <div className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] ${message.role === "user"
            ? "rounded-br-md bg-ink-800 text-white"
            : "rounded-bl-md border border-slate-200 bg-white text-slate-700 shadow-sm"}`}>
            <MessageText text={message.text} />
          </div>
        </div>)}

        {busy && <div className="flex justify-start">
          <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm" role="status" aria-label="Escribiendo">
            <span className="assistant-dot" /><span className="assistant-dot" /><span className="assistant-dot" />
          </div>
        </div>}

        {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-xs leading-snug text-rose-700">
          <IoAlertCircleOutline size={15} className="mt-px shrink-0" /><span>{error}</span>
        </div>}
      </div>

      <form onSubmit={event => { event.preventDefault(); ask(); }} className="flex shrink-0 items-center gap-2 border-t border-slate-100 bg-white p-3">
        <input ref={inputRef} value={input} onChange={event => setInput(event.target.value)}
          maxLength={1000} aria-label="Pregunta al asistente" placeholder="Pregunta sobre Ayvar POS..."
          className="field min-h-10 flex-1 bg-slate-50" />
        <button type="submit" disabled={busy || input.trim().length < 2} aria-label="Enviar pregunta" title="Enviar"
          className="btn btn-primary min-h-10 w-10 shrink-0 px-0">
          {busy ? <IoReloadOutline size={17} className="animate-spin" /> : <IoSendOutline size={17} />}
        </button>
      </form>
    </section>
  );
}
