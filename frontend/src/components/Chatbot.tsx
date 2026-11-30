import React, { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import api from "../services/api";

type ChatMessage = {
  id: number;
  text: string;
  sender: "bot" | "user";
};

const Chatbot: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      text: "Hi! I can help with your balances, groups, and recent expenses.",
      sender: "bot",
    },
  ]);
  const messageId = useRef(2);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, open]);

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    setMessages((current) => [
      ...current,
      { id: messageId.current++, text, sender: "user" },
    ]);
    setInput("");
    setSending(true);

    try {
      const response = await api.post<{ reply: string }>("/chat", { message: text });
      setMessages((current) => [
        ...current,
        { id: messageId.current++, text: response.data.reply, sender: "bot" },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: messageId.current++,
          text: "Sorry, I could not process that request.",
          sender: "bot",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {open && (
        <section
          className="mb-3 flex h-[420px] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          aria-label="Expense assistant"
        >
          <header className="flex items-center justify-between bg-blue-600 px-4 py-3 text-white">
            <div>
              <h2 className="text-sm font-bold">Expense Assistant</h2>
              <p className="text-xs text-blue-100">Balances and account help</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-white hover:bg-blue-500"
              aria-label="Close chat"
            >
              x
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 overflow-y-auto bg-slate-50 p-3">
            <div className="space-y-2">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${
                      message.sender === "user"
                        ? "rounded-br-md bg-blue-600 text-white"
                        : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 w-fit">
                  Thinking...
                </div>
              )}
            </div>
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={500}
              placeholder="Ask about your expenses..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              aria-label="Chat message"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-14 items-center gap-3 rounded-full border-2 border-blue-400 bg-blue-700 px-4 text-white shadow-[0_10px_30px_rgba(37,99,235,0.35)] hover:bg-blue-600"
          aria-label="Open AI Assistant"
        >
          <span className="flex h-9 w-9 items-center justify-center text-xl" aria-hidden="true">
            ✦
          </span>
          <span className="text-lg font-bold">AI Assistant</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 text-xl" aria-hidden="true">
            →
          </span>
        </button>
      )}
    </div>
  );
};

export default Chatbot;
