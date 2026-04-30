import { prisma } from "@/lib/db/prisma";
import { canAccessPerson } from "@/lib/auth/session";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChatPanel } from "@/components/chat-panel";

export default async function PersonChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await canAccessPerson(id);
  const person = await prisma.person.findUniqueOrThrow({
    where: { id },
    include: {
      chatThreads: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        include: { messages: { orderBy: { createdAt: "asc" }, take: 30 } }
      }
    }
  });
  const thread = person.chatThreads[0];

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-normal">AI-чат: {person.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ответы строятся только на профиле, traits, исходном запросе, контексте, заметках и сравнении.</p>
      </div>
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Вопросы по профилю</h2>
        </CardHeader>
        <CardContent>
          <ChatPanel
            personId={person.id}
            threadId={thread?.id}
            initialMessages={(thread?.messages ?? [])
              .filter((message) => message.role !== "system")
              .map((message) => ({ role: message.role as "user" | "assistant", content: message.content }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
