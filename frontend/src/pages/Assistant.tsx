import { useEffect, useRef, useState } from "react";
import { errorMessage, useChatMutation, useGetHealthQuery } from "../app/api";
import { useAppDispatch } from "../app/store";
import { ChatMarkdown } from "../components/ChatMarkdown";
import { pushToast } from "../features/toastSlice";

interface Msg {
  role: "user" | "assistant";
  content: string;
  toolsUsed?: string[];
}

const SUGGESTIONS = [
  "Tengo 35 min y entreno sin pesas, ¿qué me recomendás?",
  "Quiero trabajar pecho sin usar máquinas ni banco",
  "Mostrame las rutinas destacadas para arrancar la semana",
  "Armame algo para principiantes de menos de 45 minutos",
  "¿Qué ejercicios exigentes (dificultad 4 o 5) hay?",
];

const TOOL_LABELS: Record<string, string> = {
  search_exercises: "Ejercicios del catálogo",
  search_routines: "Rutinas publicadas",
  recommend_routine: "Filtro por tiempo y equipo",
};

// Interfaz conversacional: el backend usa un agente LLM con herramientas que consultan la base.
export default function Assistant() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [chat, { isLoading }] = useChatMutation();
  const { data: health } = useGetHealthQuery();
  const dispatch = useAppDispatch();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || isLoading) return;
    const next = [...messages, { role: "user" as const, content: clean }];
    setMessages(next);
    setInput("");
    setError("");
    try {
      const payload = next.map(({ role, content }) => ({ role, content }));
      const { reply, toolsUsed } = await chat({ messages: payload }).unwrap();
      setMessages([...next, { role: "assistant", content: reply, toolsUsed }]);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const copyReply = async (idx: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      dispatch(pushToast("Respuesta copiada", "info"));
      window.setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 1800);
    } catch {
      dispatch(pushToast("No se pudo copiar el texto", "error"));
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 style={{ margin: "0 0 4px" }}>Coach GymTracker</h1>
          <p className="muted small">
            Decile cuánto tiempo tenés, qué grupo muscular querés trabajar o con qué equipo contás.
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn secondary sm" onClick={() => { setMessages([]); setError(""); }}>
            Nueva consulta
          </button>
        )}
      </div>

      {health && !health.features.agent && (
        <div className="alert warning">
          El agente LLM no está configurado en el servidor (falta <code>GEMINI_API_KEY</code> o <code>ANTHROPIC_API_KEY</code>).
        </div>
      )}

      <div className="chat-panel">
        <div className="chat">
          {messages.length === 0 && (
            <div className="empty-state">
              <span className="assistant-avatar lg" aria-hidden="true">GT</span>
              <h3 style={{ margin: "4px 0 0" }}>¿Qué querés entrenar hoy?</h3>
              <p className="muted small" style={{ maxWidth: "52ch" }}>
                El coach consulta directamente tus rutinas y ejercicios activos para darte una guía paso a paso.
              </p>
              <div className="pills" style={{ justifyContent: "center", marginTop: 4 }}>
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="pill" onClick={() => void sendMessage(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>
              <div className="bubble-head">
                <span className="row" style={{ gap: 8 }}>
                  {m.role === "assistant" && <span className="assistant-avatar" aria-hidden="true">GT</span>}
                  <strong className="small">{m.role === "assistant" ? "Coach GymTracker" : "Vos"}</strong>
                </span>
                {m.role === "assistant" && (
                  <button
                    type="button"
                    className="btn ghost sm copy-btn"
                    onClick={() => void copyReply(i, m.content)}
                  >
                    {copiedIdx === i ? "✓ Copiado" : "Copiar"}
                  </button>
                )}
              </div>

              {m.role === "assistant" ? <ChatMarkdown content={m.content} /> : <div>{m.content}</div>}

              {m.toolsUsed && m.toolsUsed.length > 0 && (
                <div className="tool-chips">
                  <span className="muted small">Fuentes consultadas:</span>
                  {m.toolsUsed.map((t) => (
                    <span key={t} className="tool-pill" title={t}>
                      {TOOL_LABELS[t] ?? t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="bubble assistant">
              <div className="bubble-head">
                <span className="row" style={{ gap: 8 }}>
                  <span className="assistant-avatar" aria-hidden="true">GT</span>
                  <strong className="small">Coach GymTracker</strong>
                </span>
              </div>
              <div className="row muted small" style={{ gap: 10 }}>
                <span className="typing-dots" aria-hidden="true">
                  <span /><span /><span />
                </span>
                <span>Revisando rutinas y ejercicios…</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && <p className="error">{error}</p>}

        <form className="row" onSubmit={onSubmit}>
          <input
            style={{ flex: 1 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ej: Tengo 30 min para tren superior sin mancuernas…"
            disabled={isLoading}
          />
          <button className="btn" disabled={isLoading || !input.trim()}>Enviar</button>
        </form>
      </div>
    </div>
  );
}
