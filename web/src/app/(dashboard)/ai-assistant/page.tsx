"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User } from "lucide-react";
import type { ChatMessage } from "@/lib/types";

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      setUserId(user.id);
      const { data } = await supabase.from("ai_chat_history")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at")
        .limit(50);
      setMessages(data || []);
    };
    init();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage = input.trim();
    setInput("");

    const tempUserMsg: ChatMessage = {
      id: crypto.randomUUID(),
      user_id: userId,
      role: "user",
      message: userMessage,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const history = messages.slice(-20).map((m) => ({ role: m.role, message: m.message }));
      const res = await supabase.functions.invoke("financial-assistant", {
        body: { message: userMessage, history },
      });

      if (res.data?.reply) {
        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          user_id: userId,
          role: "assistant",
          message: res.data.reply,
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), user_id: userId, role: "assistant", message: "Maaf, terjadi kesalahan. Silakan coba lagi.", created_at: new Date().toISOString() },
      ]);
    }
    setLoading(false);
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <h1 className="mb-4 text-2xl font-bold">AI Asisten Keuangan</h1>
      <Card className="flex-1 flex flex-col">
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Bot size={48} className="text-primary mb-4" />
              <h3 className="text-lg font-medium mb-2">Halo! Saya AI Asisten Keuangan Anda</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Tanyakan tentang pengeluaran, anggaran, tabungan, atau saran keuangan. 
                Saya akan menjawab berdasarkan data keuangan Anda.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 justify-center">
                {["Berapa pengeluaran bulan ini?", "Kategori mana yang paling besar?", "Tips hemat budget?"].map((q) => (
                  <button key={q} onClick={() => setInput(q)} className="rounded-full border px-3 py-1 text-xs hover:bg-muted">{q}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Bot size={16} className="text-primary" />
                </div>
              )}
              <div className={`max-w-[70%] rounded-lg px-4 py-2 text-sm ${
                msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
              }`}>
                <p className="whitespace-pre-wrap">{msg.message}</p>
              </div>
              {msg.role === "user" && (
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted">
                  <User size={16} />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                <Bot size={16} className="text-primary" />
              </div>
              <div className="rounded-lg bg-muted px-4 py-2">
                <div className="flex gap-1">
                  <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: "0ms" }} />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: "150ms" }} />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </CardContent>
        <div className="border-t p-4">
          <div className="flex gap-2">
            <Input
              placeholder="Tanyakan sesuatu tentang keuangan Anda..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              disabled={loading}
            />
            <Button onClick={handleSend} disabled={loading || !input.trim()}>
              <Send size={16} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
