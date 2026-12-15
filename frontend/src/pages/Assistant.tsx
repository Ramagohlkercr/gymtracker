import { useState } from "react";
import { errorMessage, useChatMutation } from "../app/api";

interface Msg { role: "user" | "assistant"; content: string }

// Interfaz conversacional: el backend usa un agente LLM con herramientas que consultan la base.
export default function Assistant() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [chat, { isLoading }] = useChatMutation();

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setError("");
    try {
      const { reply } = await chat({ messages: next }).unwrap();
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <h1>Asistente</h1>
      <p className="muted">Preguntale por rutinas y ejercicios. Ej: "¿Qué ejercicios de pecho sin equipo hay?"</p>
      <div className="chat">
        {messages.map((m, i) => <div key={i} className={`bubble ${m.role}`}>{m.content}</div>)}
        {isLoading && <div className="bubble assistant">Pensando…</div>}
      </div>
      {error && <p className="error">{error}</p>}
      <form className="row" onSubmit={send}>
        <input style={{ flex: 1 }} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribí tu consulta…" />
        <button className="btn" disabled={isLoading}>Enviar</button>
      </form>
    </>
  );
}
