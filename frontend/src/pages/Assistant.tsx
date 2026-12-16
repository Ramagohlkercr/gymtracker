import { useEffect, useRef, useState } from "react";
import { errorMessage, useChatMutation, useGetHealthQuery } from "../app/api";

interface Msg {
  role: "user" | "assistant";
  content: string;
  toolsUsed?: string[];
}

const SUGGESTIONS = [
  "¿Qué ejercicios de pecho sin equipo hay?",
  "¿Cuáles son las rutinas destacadas?",
  "Recomendame una rutina de 35 min o menos sin equipo",
  "Recomendame una rutina principiante de menos de 45 minutos",
  "Listame ejercicios de dificultad 4 o más",
];

// Interfaz conversacional: el backend usa un agente LLM con herramientas que consultan la base.
export default function Assistant() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [chat, { isLoading }] = useChatMutation();
  const { data: health } = useGetHealthQuery();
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

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="stack">
      <div className="row between">
        <div>
          <h1 style={{ margin: "0 0 4px" }}>Asistente de entrenamiento</h1>
          <p className="muted small">Consulta en tiempo real los ejercicios y rutinas cargados en la base de datos.</p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn secondary sm" onClick={() => { setMessages([]); setError(""); }}>
            Limpiar chat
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
              <p className="muted">Probá alguna de estas consultas rápidas:</p>
              <div className="pills" style={{ justifyContent: "center" }}>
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
              <div>{m.content}</div>
              {m.toolsUsed && m.toolsUsed.length > 0 && (
                <div className="tool-chips">
                  <span className="muted small">Herramientas:</span>
                  {m.toolsUsed.map((t) => (
                    <span key={t} className="chip">{t}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
          {isLoading && <div className="bubble assistant muted">Consultando catálogo…</div>}
          <div ref={bottomRef} />
        </div>

        {error && <p className="error">{error}</p>}

        <form className="row" onSubmit={onSubmit}>
          <input
            style={{ flex: 1 }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribí tu consulta sobre rutinas o ejercicios…"
            disabled={isLoading}
          />
          <button className="btn" disabled={isLoading || !input.trim()}>Enviar</button>
        </form>
      </div>
    </div>
  );
}
