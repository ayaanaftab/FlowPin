"use client";

import { useState, useRef, useEffect } from "react";
import { chatAboutTasks, type ChatMessage } from "./ai-actions";

// Self-contained: its own message history and loading/error state, so a
// failure here never affects the rest of the page. Read-only assistant --
// it can discuss tasks but can't create/edit/delete them (see ai-actions.ts).
export default function TaskChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, isLoading]);

  async function handleSend() {
    const text = input.trim();
    if (!text || isLoading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);
    setError(null);

    const result = await chatAboutTasks(nextMessages);

    if (result.ok) {
      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.reply },
      ]);
    } else {
      setError(result.error);
    }
    setIsLoading(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="mb-6">
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="rounded border border-pin-500 px-3 py-1.5 text-sm font-medium text-pin-500 hover:bg-pin-500/10"
      >
        💬 {isOpen ? "Close assistant" : "Ask about my tasks"}
      </button>

      {isOpen && (
        <div className="mt-3 flex flex-col rounded border border-night-border bg-night-surface">
          <div
            ref={scrollRef}
            className="max-h-72 min-h-[80px] flex-1 space-y-3 overflow-y-auto p-3"
          >
            {messages.length === 0 && (
              <p className="text-sm text-night-muted">
                Ask things like &quot;what should I focus on today?&quot; or
                &quot;do I have too many work tasks?&quot;
              </p>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`text-sm ${
                  m.role === "user" ? "text-right" : "text-left"
                }`}
              >
                <span
                  className={`inline-block rounded px-3 py-1.5 ${
                    m.role === "user"
                      ? "bg-flow-600 text-white"
                      : "bg-night-border text-night-text"
                  }`}
                >
                  {m.content}
                </span>
              </div>
            ))}
            {isLoading && (
              <div className="text-left text-sm text-night-muted">
                Thinking...
              </div>
            )}
          </div>

          {error && (
            <div className="border-t border-red-800 bg-red-950/40 p-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex gap-2 border-t border-night-border p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your tasks..."
              title="This assistant only discusses your tasks and this app"
              disabled={isLoading}
              className="flex-1 rounded border border-night-border bg-night-bg px-2 py-1.5 text-sm text-night-text focus:border-flow-400 focus:outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="rounded bg-flow-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-flow-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
