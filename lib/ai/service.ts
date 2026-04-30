import OpenAI from "openai";
import type { ConfidenceLevel, RiskLevel, ScenarioType } from "@prisma/client";
import { confidenceLabel, scenarioLabel } from "@/lib/utils";
import { env } from "@/lib/env";

export const AI_PROMPT_VERSION = "archex-report-v2.1";

export type ProfileMetric = { name: string; percent: number; group: string; rank: number };
export type TraitMetric = { label: string; score: number; level: string };
export type RiskMetric = { label: string; level: RiskLevel; why: string; action: string };

export type ReportInput = {
  scenario: ScenarioType;
  aiRequest: string;
  context: string;
  person: { name: string; age?: number | null; gender: string; notes?: string[] };
  owner?: { name?: string | null; profile?: ProfileMetric[]; traits?: TraitMetric[] } | null;
  profile: ProfileMetric[];
  traits: TraitMetric[];
  risks: RiskMetric[];
  confidenceLevel: ConfidenceLevel;
};

export type PersonReportSections = {
  summary: string;
  verdict: string;
  answer_to_request: string;
  strengths: string[];
  risks: string[];
  pressure_behavior: string;
  communication: string[];
  motivation: string[];
  demotivation: string[];
  dont_do: string[];
  best_tasks: string[];
  avoid_tasks: string[];
  red_flags: string[];
  green_flags: string[];
  confidence: string;
  disclaimer: string;
  fitScore: number;
  riskLevel: RiskLevel;
};

export type ComparisonSections = {
  summary: string;
  compatibilityScore: number;
  matches: string[];
  differences: string[];
  friction: string[];
  misinterpretations: string[];
  task_setting: string[];
  feedback: string[];
  conflict_talk: string[];
  agreements: string[];
  weak_patterns: string[];
  practical_advice: string[];
  riskLevel: RiskLevel;
  disclaimer: string;
};

export type InterviewKitSections = {
  verdict: "подходит" | "подходит с условиями" | "есть риски" | "не рекомендуется для этой роли";
  interview_questions: string[];
  cases: string[];
  probation_checks: string[];
  red_flags: string[];
  green_flags: string[];
  role_recommendations: string[];
  disclaimer: string;
};

const ETHICAL_DISCLAIMER =
  "Это не медицинская диагностика и не оценка личности как хорошей или плохой. Выводы описывают вероятные поведенческие паттерны по ответам теста и контексту запроса.";

export async function generatePersonReport(input: ReportInput): Promise<PersonReportSections> {
  return structuredJson<PersonReportSections>({
    task: "person_report",
    input,
    schema: personReportSchema(),
    fallback: () => fallbackPersonReport(input)
  });
}

export async function generateComparisonReport(input: ReportInput): Promise<ComparisonSections> {
  return structuredJson<ComparisonSections>({
    task: "comparison_report",
    input,
    schema: comparisonSchema(),
    fallback: () => fallbackComparison(input)
  });
}

export async function generateInterviewKit(input: ReportInput): Promise<InterviewKitSections> {
  return structuredJson<InterviewKitSections>({
    task: "interview_kit",
    input,
    schema: interviewSchema(),
    fallback: () => fallbackInterviewKit(input)
  });
}

export async function summarizeProfile(input: ReportInput) {
  const topPsychotypes = input.profile.filter((item) => item.group === "psychotype").slice(0, 3);
  const topArchetype = input.profile.find((item) => item.group === "archetype");
  return `${input.person.name}: ${topPsychotypes.map((item) => item.name).join(", ")}; ведущий архетип: ${topArchetype?.name ?? "не выражен"}.`;
}

export async function answerProfileChat(params: {
  question: string;
  input: ReportInput;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}) {
  const fallback = () => fallbackChatAnswer(params.question, params.input);
  if (!hasOpenAI()) return fallback();

  try {
    const client = new OpenAI({ apiKey: env.openAiKey });
    const response = await (client.responses.create as any)({
      model: env.openAiModel,
      input: [
        {
          role: "system",
          content:
            `Ты этичный бизнес-аналитик поведенческих профилей. Prompt version: ${AI_PROMPT_VERSION}. Отвечай на русском, строго по данным теста, traits, рискам, контексту и заметкам. Не ставь диагнозы, не делай категоричных утверждений, обозначай неопределенность.`
        },
        {
          role: "user",
          content: JSON.stringify({
            profile_context: params.input,
            history: params.history.slice(-8),
            question: params.question
          })
        }
      ]
    });
    return extractText(response) || fallback();
  } catch (error) {
    console.error("OpenAI chat failed", error);
    return fallback();
  }
}

export async function generateDynamicsReport(params: {
  previous: ReportInput;
  current: ReportInput;
}) {
  const previousTop = params.previous.profile.slice(0, 3).map((item) => `${item.name} ${Math.round(item.percent)}%`);
  const currentTop = params.current.profile.slice(0, 3).map((item) => `${item.name} ${Math.round(item.percent)}%`);
  return {
    summary: "Динамика показывает, как меняется выраженность паттернов между прохождениями. Интерпретируйте изменения как сигнал для разговора, а не как окончательный вывод.",
    previousTop,
    currentTop,
    interpretation:
      "Смотрите на устойчивые сдвиги больше 10-15 процентных пунктов и связывайте их с контекстом: нагрузкой, ролью, отношениями и ожиданиями."
  };
}

async function structuredJson<T>(params: {
  task: string;
  input: ReportInput;
  schema: Record<string, unknown>;
  fallback: () => T;
}) {
  if (!hasOpenAI()) return params.fallback();

  try {
    const client = new OpenAI({ apiKey: env.openAiKey });
    const response = await (client.responses.create as any)({
      model: env.openAiModel,
      input: [
        {
          role: "system",
          content:
            `Ты продуктовый AI-аналитик для private SaaS по этичному психологическому профайлингу. Prompt version: ${AI_PROMPT_VERSION}. Пиши на русском. Запрещено: диагнозы, ярлыки, утверждения о человеке как о плохом/опасном. Используй формулировки: паттерн, риск взаимодействия, вероятно, стоит проверить. Возвращай только JSON по схеме.`
        },
        {
          role: "user",
          content: JSON.stringify({ task: params.task, data: params.input })
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: params.task,
          strict: true,
          schema: params.schema
        }
      }
    });
    const text = extractText(response);
    return JSON.parse(text) as T;
  } catch (error) {
    console.error(`OpenAI ${params.task} failed`, error);
    return params.fallback();
  }
}

function hasOpenAI() {
  return Boolean(env.openAiKey && env.aiReportMode !== "fallback");
}

function extractText(response: any) {
  if (typeof response?.output_text === "string") return response.output_text;
  const chunks = response?.output?.flatMap((item: any) => item?.content ?? []) ?? [];
  return chunks.map((chunk: any) => chunk?.text ?? "").join("\n").trim();
}

function fallbackPersonReport(input: ReportInput): PersonReportSections {
  const topPsychotypes = input.profile.filter((item) => item.group === "psychotype").slice(0, 3);
  const topArchetype = input.profile.find((item) => item.group === "archetype");
  const highRisks = input.risks.filter((risk) => risk.level === "high").slice(0, 3);
  const fitScore = calculateFitScore(input);
  const riskLevel = aggregateRisk(input.risks);

  return {
    summary: `${input.person.name} показывает профиль ${topPsychotypes.map((item) => item.name).join(", ")}. Ведущий архетип: ${topArchetype?.name ?? "не выражен"}.`,
    verdict: fitScore >= 70 ? "Профиль выглядит релевантным запросу при корректной постановке ожиданий." : fitScore >= 45 ? "Есть рабочий потенциал, но условия взаимодействия нужно зафиксировать заранее." : "Профиль требует осторожной проверки в контексте задачи.",
    answer_to_request: `По запросу «${input.aiRequest || scenarioLabel(input.scenario)}» лучше опираться на сильные стороны профиля и отдельно проверить зоны риска: ${highRisks.map((risk) => risk.label).join(", ") || "критичных рисков не выделено"}.`,
    strengths: [
      `Сильнее всего выражены: ${topPsychotypes.map((item) => `${item.name} ${Math.round(item.percent)}%`).join(", ")}.`,
      `Ведущий архетип ${topArchetype?.name ?? "не выражен"} задает привычный стиль поведения в роли.`,
      "Профиль можно использовать как карту вопросов для разговора и проверки гипотез."
    ],
    risks: highRisks.length ? highRisks.map((risk) => `${risk.label}: ${risk.why}`) : ["Высоких рисков по базовой модели не выявлено."],
    pressure_behavior: "Под давлением вероятно усилятся самые выраженные паттерны профиля. Лучше заранее договориться о правилах коммуникации и критериях результата.",
    communication: [
      "Говорите через факты, ожидания и конкретный следующий шаг.",
      "Сначала обозначайте цель разговора, затем обсуждайте детали.",
      "Проверяйте понимание договоренностей письменно."
    ],
    motivation: [
      "Связывайте задачу с понятным результатом и зоной ответственности.",
      "Давайте обратную связь регулярно, но по делу.",
      "Показывайте, как вклад человека влияет на общий контекст."
    ],
    demotivation: [
      "Размытые ожидания и внезапная смена правил.",
      "Критика личности вместо обсуждения поведения.",
      "Отсутствие понятных критериев успеха."
    ],
    dont_do: [
      "Не используйте отчет как ярлык или окончательный приговор.",
      "Не обсуждайте чувствительные выводы публично.",
      "Не принимайте кадровое решение только на основании теста."
    ],
    best_tasks: ["Задачи с ясной целью", "Роли, где можно использовать сильные паттерны профиля", "Коммуникации с заранее заданными рамками"],
    avoid_tasks: ["Задачи без владельца результата", "Сценарии с неясной ответственностью", "Среда, где риски профиля будут постоянно провоцироваться"],
    red_flags: input.risks.filter((risk) => risk.level !== "low").map((risk) => `${risk.label}: ${risk.action}`).slice(0, 5),
    green_flags: topPsychotypes.map((item) => `Стабильно выраженный паттерн «${item.name}» можно использовать как ресурс.`),
    confidence: `Уверенность анализа: ${confidenceLabel(input.confidenceLevel)}. Она зависит от полноты ответов, выраженности лидирующих категорий и однотипности ответов.`,
    disclaimer: ETHICAL_DISCLAIMER,
    fitScore,
    riskLevel
  };
}

function fallbackComparison(input: ReportInput): ComparisonSections {
  const ownerTop = input.owner?.profile?.slice(0, 3).map((item) => item.name) ?? [];
  const personTop = input.profile.filter((item) => item.group === "psychotype").slice(0, 3).map((item) => item.name);
  const overlap = personTop.filter((item) => ownerTop.includes(item));
  const score = input.owner ? Math.max(35, Math.min(92, 58 + overlap.length * 10 - input.risks.filter((risk) => risk.level === "high").length * 6)) : 50;

  return {
    summary: input.owner
      ? `Сравнение показывает ${overlap.length ? "точки совпадения" : "разные способы реагирования"} между владельцем и ${input.person.name}.`
      : "Для сравнения нужен завершенный собственный профиль владельца.",
    compatibilityScore: score,
    matches: overlap.length ? overlap.map((item) => `Общий акцент на паттерне «${item}».`) : ["Явных совпадений в топ-паттернах мало."],
    differences: personTop.filter((item) => !ownerTop.includes(item)).map((item) => `У человека сильнее выражен «${item}», это может менять ожидания к темпу и стилю общения.`),
    friction: input.risks.filter((risk) => risk.level !== "low").slice(0, 4).map((risk) => `${risk.label}: ${risk.action}`),
    misinterpretations: ["Владелец может счесть иной темп решения несогласием или низкой мотивацией, хотя это может быть просто другой способ снижать риск."],
    task_setting: ["Формулируйте результат, срок, критерии качества и допустимую автономию.", "Отдельно проговаривайте, где нужна инициатива, а где точное следование процессу."],
    feedback: ["Начинайте с наблюдаемого факта.", "Разделяйте оценку результата и отношение к человеку.", "Завершайте договоренностью о следующем действии."],
    conflict_talk: ["Не спорьте о мотивах.", "Возвращайтесь к фактам и влиянию на задачу.", "Фиксируйте договоренность письменно."],
    agreements: ["Зоны ответственности", "Критерии готовности", "Формат отчетности", "Правила эскалации конфликтов"],
    weak_patterns: ["Микроконтроль без объяснения цели.", "Резкая критика при неопределенных ожиданиях.", "Смена правил после старта задачи."],
    practical_advice: ["Дайте человеку короткий тестовый цикл.", "Проверьте реакцию на обратную связь.", "Согласуйте рабочий ритм до старта."],
    riskLevel: aggregateRisk(input.risks),
    disclaimer: ETHICAL_DISCLAIMER
  };
}

function fallbackInterviewKit(input: ReportInput): InterviewKitSections {
  const report = fallbackPersonReport(input);
  const verdict =
    report.fitScore >= 75 ? "подходит" : report.fitScore >= 58 ? "подходит с условиями" : report.fitScore >= 40 ? "есть риски" : "не рекомендуется для этой роли";
  return {
    verdict,
    interview_questions: [
      "Расскажите о ситуации, где вам пришлось принимать решение при нехватке информации.",
      "Как вы обычно реагируете, когда сроки меняются в последний момент?",
      "Какая обратная связь для вас полезна, а какая мешает работать?",
      "Опишите конфликт на работе: что вы сделали и какой вывод вынесли?",
      "Как вы понимаете, что задача выполнена хорошо?"
    ],
    cases: [
      "Кейс на приоритизацию: три срочные задачи и один ограниченный ресурс.",
      "Кейс на конфликт ожиданий с руководителем или партнером.",
      "Кейс на неопределенность: нужно предложить план без полного набора данных."
    ],
    probation_checks: [
      "Скорость входа в задачу и качество уточняющих вопросов.",
      "Реакция на корректирующую обратную связь.",
      "Способность фиксировать договоренности и держать срок.",
      "Уровень самостоятельности без микроконтроля."
    ],
    red_flags: report.red_flags,
    green_flags: report.green_flags,
    role_recommendations: report.best_tasks,
    disclaimer: ETHICAL_DISCLAIMER
  };
}

function fallbackChatAnswer(question: string, input: ReportInput) {
  const risks = input.risks.filter((risk) => risk.level !== "low").slice(0, 3);
  const top = input.profile.slice(0, 4).map((item) => `${item.name} ${Math.round(item.percent)}%`).join(", ");
  return `Коротко по вопросу «${question}»: по данным профиля (${top}) нельзя делать категоричный вывод, но можно сформулировать рабочую гипотезу. Проверьте ее через факты: прошлые кейсы, реакцию на обратную связь и тестовую задачу. Риски, которые стоит учитывать: ${risks.map((risk) => `${risk.label} - ${risk.action}`).join("; ") || "высоких рисков не выделено"}. ${ETHICAL_DISCLAIMER}`;
}

function calculateFitScore(input: ReportInput) {
  const highRisks = input.risks.filter((risk) => risk.level === "high").length;
  const mediumRisks = input.risks.filter((risk) => risk.level === "medium").length;
  const strengths = input.traits.filter((trait) => trait.score >= 65).length;
  return Math.max(15, Math.min(95, 64 + strengths * 4 - highRisks * 9 - mediumRisks * 3));
}

function aggregateRisk(risks: RiskMetric[]): RiskLevel {
  const high = risks.filter((risk) => risk.level === "high").length;
  const medium = risks.filter((risk) => risk.level === "medium").length;
  if (high >= 2) return "high";
  if (high === 1 || medium >= 4) return "medium";
  return "low";
}

function personReportSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: [
      "summary",
      "verdict",
      "answer_to_request",
      "strengths",
      "risks",
      "pressure_behavior",
      "communication",
      "motivation",
      "demotivation",
      "dont_do",
      "best_tasks",
      "avoid_tasks",
      "red_flags",
      "green_flags",
      "confidence",
      "disclaimer",
      "fitScore",
      "riskLevel"
    ],
    properties: stringArraySchema({
      summary: "string",
      verdict: "string",
      answer_to_request: "string",
      pressure_behavior: "string",
      confidence: "string",
      disclaimer: "string",
      fitScore: "number",
      riskLevel: { type: "string", enum: ["low", "medium", "high"] }
    })
  };
}

function comparisonSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: [
      "summary",
      "compatibilityScore",
      "matches",
      "differences",
      "friction",
      "misinterpretations",
      "task_setting",
      "feedback",
      "conflict_talk",
      "agreements",
      "weak_patterns",
      "practical_advice",
      "riskLevel",
      "disclaimer"
    ],
    properties: stringArraySchema({
      summary: "string",
      compatibilityScore: "number",
      riskLevel: { type: "string", enum: ["low", "medium", "high"] },
      disclaimer: "string"
    })
  };
}

function interviewSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["verdict", "interview_questions", "cases", "probation_checks", "red_flags", "green_flags", "role_recommendations", "disclaimer"],
    properties: stringArraySchema({
      verdict: { type: "string", enum: ["подходит", "подходит с условиями", "есть риски", "не рекомендуется для этой роли"] },
      disclaimer: "string"
    })
  };
}

function stringArraySchema(extra: Record<string, unknown>) {
  const arrayKeys = [
    "strengths",
    "risks",
    "communication",
    "motivation",
    "demotivation",
    "dont_do",
    "best_tasks",
    "avoid_tasks",
    "red_flags",
    "green_flags",
    "matches",
    "differences",
    "friction",
    "misinterpretations",
    "task_setting",
    "feedback",
    "conflict_talk",
    "agreements",
    "weak_patterns",
    "practical_advice",
    "interview_questions",
    "cases",
    "probation_checks",
    "role_recommendations"
  ];
  const properties: Record<string, unknown> = {};
  for (const key of arrayKeys) {
    properties[key] = { type: "array", items: { type: "string" } };
  }
  for (const [key, value] of Object.entries(extra)) {
    properties[key] = typeof value === "string" ? { type: value } : value;
  }
  return properties;
}
