"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { textareaClass } from "@/components/ui/field";

type Message = { role: "user" | "assistant"; content: string };

export function ChatPanel({ personId, initialMessages, threadId }: { personId: string; initialMessages: Message[]; threadId?: string }) {
  const [messages, setMessages] = useState(initialMessages);
  const [currentThreadId, setCurrentThreadId] = useState(threadId);
  const [question, setQuestion] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-4">
      <div className="grid min-h-[26rem] gap-3 rounded-lg border bg-white p-4">
        {messages.length ? (
          messages.map((message, index) => (
            <div key={index} className={message.role === "user" ? "justify-self-end rounded-lg bg-teal-700 px-4 py-3 text-sm text-white" : "justify-self-start rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-800"}>
              {message.content}
            </div>
          ))
        ) : (
          <div className="self-center justify-self-center text-sm text-muted-foreground">Задайте вопрос по профилю, отчету или сравнению.</div>
        )}
      </div>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!question.trim()) return;
          const asked = question.trim();
          setMessages((items) => [...items, { role: "user", content: asked }]);
          setQuestion("");
          startTransition(async () => {
            const response = await fetch("/api/profile-chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ personId, threadId: currentThreadId, question: asked })
            });
            const payload = await response.json();
            if (payload.ok) {
              setCurrentThreadId(payload.threadId);
              setMessages((items) => [...items, { role: "assistant", content: payload.answer }]);
            } else {
              setMessages((items) => [...items, { role: "assistant", content: payload.error ?? "Не удалось получить ответ." }]);
            }
          });
        }}
      >
        <textarea className={textareaClass} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Например: подойдет ли он на роль операционного директора?" />
        <Button className="justify-self-end" disabled={pending}>
          <Send className="size-4" />
          {pending ? "Думаю..." : "Отправить"}
        </Button>
      </form>
    </div>
  );
}
