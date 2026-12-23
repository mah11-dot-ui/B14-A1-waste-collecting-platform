"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Leaf, Send, Sparkles, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ChatMarkdown } from "@/components/site/chat-markdown";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Which category does a broken laptop belong to?",
  "How does a pickup request work?",
  "Tips to reduce kitchen waste?",
];

const WELCOME: ChatMessage = {
  role: "assistant",
  content: "Hi, I'm EcoBot 🌱 Your recycling assistant. Ask me about waste categories, how recycling works, or how to request a pickup.",
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    setError("");
    setInput("");
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setLoading(true);
    try {
      const data = await api<{ reply: string }>("/api/ai/chat", {
        method: "POST",
        body: { messages: next.map((m) => ({ role: m.role, content: m.content })) },
      });
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "EcoBot is unavailable right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Launcher */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close EcoBot" : "Chat with EcoBot"}
        className={cn(
          "fixed bottom-5 right-5 z-[80] flex h-14 w-14 items-center justify-center rounded-full shadow-[0_18px_40px_-16px_rgba(15,61,46,0.65)] transition-all duration-300 hover:scale-105",
          open ? "bg-forest text-cream" : "bg-forest text-lime"
        )}
      >
        {open ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
        {!open && <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-lime text-forest"><Sparkles className="h-2.5 w-2.5" /></span>}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-4 z-[80] flex h-[min(32rem,75vh)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-line bg-cream shadow-2xl">
          <div className="flex items-center gap-3 bg-forest px-4 py-3.5 text-cream">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime text-forest"><Leaf className="h-4 w-4" /></span>
            <div>
              <p className="text-sm font-bold leading-tight">EcoBot</p>
              <p className="text-[11px] text-cream/60">Recycling assistant · always on</p>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                    m.role === "user" ? "whitespace-pre-line rounded-br-md bg-forest text-cream" : "rounded-bl-md border border-line bg-white text-ink"
                  )}
                >
                  {m.role === "assistant" ? <ChatMarkdown content={m.content} /> : m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-moss" style={{ animationDelay: `${i * 120}ms` }} />
                  ))}
                </div>
              </div>
            )}
            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>}

            {messages.length === 1 && (
              <div className="space-y-1.5 pt-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => send(prompt)}
                    className="block w-full rounded-xl border border-line bg-white px-3 py-2 text-left text-[12px] text-moss transition hover:border-moss/40 hover:bg-lime-soft/40"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-line bg-white/70 px-3 py-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about recycling..."
              className="h-10 flex-1 rounded-full border border-line bg-white px-4 text-sm outline-none transition focus:border-moss focus:ring-2 focus:ring-moss/15"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-lime transition hover:bg-moss disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
