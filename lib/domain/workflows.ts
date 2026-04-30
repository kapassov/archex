import type { RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { scoreSession, type AnswerInput, type RiskItem } from "@/lib/domain/scoring";
import {
  AI_PROMPT_VERSION,
  answerProfileChat,
  generateComparisonReport,
  generateInterviewKit,
  generatePersonReport,
  summarizeProfile,
  type ReportInput
} from "@/lib/ai/service";
import { questionPlanForGender } from "@/lib/domain/config";
import { env } from "@/lib/env";

export async function completeTestSession(sessionId: string, answers: AnswerInput[]) {
  const session = await prisma.testSession.findUniqueOrThrow({
    where: { id: sessionId }
  });
  const blocks = questionPlanForGender(session.gender);
  const questions = await prisma.question.findMany({
    where: { block: { in: blocks } },
    include: { category: true },
    orderBy: [{ block: "asc" }, { sortOrder: "asc" }]
  });
  const traitMappings = await prisma.traitMapping.findMany();
  const validQuestionIds = new Set(questions.map((question) => question.id));
  const cleanAnswers = answers.filter((answer) => validQuestionIds.has(answer.questionId));
  const scoring = scoreSession({ gender: session.gender, questions, answers: cleanAnswers, traitMappings });

  await prisma.$transaction(async (tx) => {
    await tx.answer.deleteMany({ where: { sessionId } });
    await tx.profileResult.deleteMany({ where: { sessionId } });
    await tx.derivedTraitResult.deleteMany({ where: { sessionId } });
    await tx.riskProfile.deleteMany({ where: { sessionId } });

    await tx.answer.createMany({
      data: cleanAnswers.map((answer) => ({ sessionId, questionId: answer.questionId, value: answer.value }))
    });
    await tx.profileResult.createMany({
      data: scoring.profileResults.map((result) => ({
        sessionId,
        categoryId: result.categoryId,
        score: result.score,
        percent: result.percent,
        rank: result.rank,
        group: result.group
      }))
    });
    await tx.derivedTraitResult.createMany({
      data: scoring.traitResults.map((result) => ({
        sessionId,
        trait: result.trait,
        score: result.score,
        level: result.level
      }))
    });
    await tx.riskProfile.create({
      data: {
        sessionId,
        conflict: scoring.riskProfile.conflict,
        burnout: scoring.riskProfile.burnout,
        attrition: scoring.riskProfile.attrition,
        sabotage: scoring.riskProfile.sabotage,
        lowIndependence: scoring.riskProfile.lowIndependence,
        chaos: scoring.riskProfile.chaos,
        toxicCommunication: scoring.riskProfile.toxicCommunication,
        praiseDependency: scoring.riskProfile.praiseDependency,
        controlResistance: scoring.riskProfile.controlResistance,
        ambiguityDifficulty: scoring.riskProfile.ambiguityDifficulty,
        details: scoring.riskProfile.details as any
      }
    });
    await tx.testSession.update({
      where: { id: sessionId },
      data: {
        status: "completed",
        completedAt: new Date(),
        confidenceLevel: scoring.confidenceLevel,
        rawScores: scoring.rawScores as any,
        metadata: { answeredRatio: scoring.answeredRatio }
      }
    });
  });

  return scoring;
}

export async function generateArtifactsForPerson(personId: string, sessionId: string) {
  const bundle = await buildReportInput(personId, sessionId);
  const personReport = await generatePersonReport(bundle.input);
  const summary = await summarizeProfile(bundle.input);

  const report = await prisma.aIReport.create({
    data: {
      workspaceId: bundle.person.workspaceId,
      personId: bundle.person.id,
      assessmentLinkId: bundle.link?.id,
      sessionId,
      summary: personReport.summary || summary,
      verdict: personReport.verdict,
      fitScore: Math.round(personReport.fitScore),
      riskLevel: personReport.riskLevel,
      confidenceLevel: bundle.session.confidenceLevel ?? "medium",
      sections: personReport as any,
      promptInput: { promptVersion: AI_PROMPT_VERSION, ...bundle.input } as any,
      model: env.openAiKey ? env.openAiModel : "fallback"
    }
  });

  await prisma.person.update({
    where: { id: bundle.person.id },
    data: {
      aiSummary: personReport.summary,
      fitScore: Math.round(personReport.fitScore),
      riskLevel: personReport.riskLevel,
      confidenceLevel: bundle.session.confidenceLevel ?? "medium",
      topPsychotypes: bundle.input.profile.filter((item) => item.group === "psychotype").slice(0, 3) as any,
      topArchetype: bundle.input.profile.find((item) => item.group === "archetype") as any
    }
  });

  if (bundle.link?.compareWithOwner && bundle.ownerSession) {
    const ownerBundle = await buildOwnerInput(bundle.ownerSession.id);
    const comparisonInput = { ...bundle.input, owner: ownerBundle.owner };
    const comparison = await generateComparisonReport(comparisonInput);
    await prisma.comparisonReport.create({
      data: {
        workspaceId: bundle.person.workspaceId,
        personId: bundle.person.id,
        assessmentLinkId: bundle.link.id,
        ownerSessionId: bundle.ownerSession.id,
        personSessionId: sessionId,
        compatibilityScore: Math.round(comparison.compatibilityScore),
        riskLevel: comparison.riskLevel,
        sections: comparison as any,
        promptInput: { promptVersion: AI_PROMPT_VERSION, ...comparisonInput } as any,
        model: env.openAiKey ? env.openAiModel : "fallback"
      }
    });
  }

  if (bundle.link?.scenario === "hiring") {
    const kit = await generateInterviewKit(bundle.input);
    await prisma.interviewKit.create({
      data: {
        workspaceId: bundle.person.workspaceId,
        personId: bundle.person.id,
        assessmentLinkId: bundle.link.id,
        sessionId,
        verdict: kit.verdict,
        sections: kit as any,
        promptInput: { promptVersion: AI_PROMPT_VERSION, ...bundle.input } as any,
        model: env.openAiKey ? env.openAiModel : "fallback"
      }
    });
  }

  await prisma.auditLog.create({
    data: {
      workspaceId: bundle.person.workspaceId,
      action: "report_generated",
      entityType: "Person",
      entityId: bundle.person.id,
      metadata: { reportId: report.id }
    }
  });

  return report;
}

export async function buildReportInput(personId: string, sessionId?: string) {
  const person = await prisma.person.findUniqueOrThrow({
    where: { id: personId },
    include: {
      assessmentLink: true,
      notes: { orderBy: { createdAt: "desc" }, take: 8 },
      sessions: {
        where: sessionId ? { id: sessionId } : { status: "completed" },
        orderBy: { completedAt: "desc" },
        take: 1
      }
    }
  });
  const session = person.sessions[0];
  if (!session) throw new Error("No completed session for person.");
  const [profileResults, traitResults, riskProfile, ownerSession] = await Promise.all([
    prisma.profileResult.findMany({ where: { sessionId: session.id }, include: { category: true }, orderBy: [{ group: "asc" }, { rank: "asc" }] }),
    prisma.derivedTraitResult.findMany({ where: { sessionId: session.id } }),
    prisma.riskProfile.findUnique({ where: { sessionId: session.id } }),
    prisma.testSession.findFirst({
      where: { workspaceId: person.workspaceId, subjectType: "owner", status: "completed" },
      orderBy: { completedAt: "desc" }
    })
  ]);

  const input: ReportInput = {
    scenario: person.scenario,
    aiRequest: person.assessmentLink?.aiRequest ?? "",
    context: person.assessmentLink?.context ?? "",
    person: {
      name: person.name,
      age: person.age,
      gender: person.gender,
      notes: person.notes.map((note) => note.body)
    },
    owner: null,
    profile: profileResults.map((result) => ({
      name: result.category.name,
      percent: result.percent,
      group: result.group,
      rank: result.rank
    })),
    traits: traitResults.map((result) => ({
      label: traitLabel(result.trait),
      score: result.score,
      level: result.level
    })),
    risks: ((riskProfile?.details ?? []) as RiskItem[]).map((item) => ({
      label: item.label,
      level: item.level,
      why: item.why,
      action: item.action
    })),
    confidenceLevel: session.confidenceLevel ?? "medium"
  };

  return { person, session, link: person.assessmentLink, ownerSession, input };
}

export async function buildOwnerInput(sessionId: string) {
  const session = await prisma.testSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: { ownerUser: true }
  });
  const [profileResults, traitResults] = await Promise.all([
    prisma.profileResult.findMany({ where: { sessionId }, include: { category: true }, orderBy: [{ group: "asc" }, { rank: "asc" }] }),
    prisma.derivedTraitResult.findMany({ where: { sessionId } })
  ]);

  return {
    owner: {
      name: session.ownerUser?.name,
      profile: profileResults.map((result) => ({
        name: result.category.name,
        percent: result.percent,
        group: result.group,
        rank: result.rank
      })),
      traits: traitResults.map((result) => ({
        label: traitLabel(result.trait),
        score: result.score,
        level: result.level
      }))
    }
  };
}

export async function answerChatForPerson(params: {
  personId: string;
  threadId?: string;
  question: string;
  userId: string;
}) {
  const { person, session, input } = await buildReportInput(params.personId);
  const thread =
    params.threadId
      ? await prisma.chatThread.findUniqueOrThrow({ where: { id: params.threadId }, include: { messages: { orderBy: { createdAt: "asc" }, take: 20 } } })
      : await prisma.chatThread.create({
          data: {
            workspaceId: person.workspaceId,
            personId: person.id,
            title: `Чат по профилю ${person.name}`
          },
          include: { messages: true }
        });

  const recentUserMessages = await prisma.chatMessage.count({
    where: {
      threadId: thread.id,
      role: "user",
      createdAt: { gte: new Date(Date.now() - 60_000) }
    }
  });
  if (recentUserMessages > 12) {
    throw new Error("Слишком много вопросов за минуту. Подождите немного.");
  }

  const answer = await answerProfileChat({
    question: params.question,
    input,
    history: thread.messages
      .filter((message) => message.role !== "system")
      .map((message) => ({ role: message.role as "user" | "assistant", content: message.content }))
  });

  await prisma.chatMessage.createMany({
    data: [
      { threadId: thread.id, authorId: params.userId, role: "user", content: params.question, metadata: { sessionId: session.id } },
      { threadId: thread.id, role: "assistant", content: answer, metadata: { sessionId: session.id } }
    ]
  });

  return { threadId: thread.id, answer };
}

function traitLabel(trait: string) {
  const labels: Record<string, string> = {
    independence: "Самостоятельность",
    stress_resilience: "Стрессоустойчивость",
    systemness: "Системность",
    empathy: "Эмпатия",
    conflictness: "Конфликтность",
    decision_speed: "Скорость принятия решений",
    leadership: "Лидерство",
    execution: "Исполнительность",
    creativity: "Креативность",
    risk_tolerance: "Рискованность",
    loyalty: "Лояльность",
    control_need: "Потребность в контроле",
    ambiguity_work: "Работа в неопределенности",
    communication_softness: "Коммуникационная мягкость",
    dominance: "Доминантность",
    emotional_sensitivity: "Эмоциональная чувствительность"
  };
  return labels[trait] ?? trait;
}

export function parseAnswers(formData: FormData): Array<{ questionId: number; value: number }> {
  const answers: Array<{ questionId: number; value: number }> = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("answer_")) continue;
    const questionId = Number(key.replace("answer_", ""));
    const numericValue = Number(value);
    if (Number.isFinite(questionId) && [0, 0.5, 1].includes(numericValue)) {
      answers.push({ questionId, value: numericValue });
    }
  }
  return answers;
}

export function riskColor(level?: RiskLevel | null) {
  if (level === "high") return "text-red-700 bg-red-50 border-red-200";
  if (level === "medium") return "text-amber-700 bg-amber-50 border-amber-200";
  return "text-emerald-700 bg-emerald-50 border-emerald-200";
}
