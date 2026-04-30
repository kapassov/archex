import type {
  Category,
  ConfidenceLevel,
  DerivedTrait,
  Gender,
  Question,
  RiskLevel,
  TraitMapping
} from "@prisma/client";
import { clamp } from "@/lib/utils";
import { DERIVED_TRAIT_LABELS, questionPlanForGender } from "@/lib/domain/config";

export type AnswerInput = { questionId: number; value: number };
export type CategoryScore = {
  categoryId: number;
  name: string;
  group: "psychotype" | "archetype";
  score: number;
  percent: number;
  rank: number;
};
export type TraitScore = { trait: DerivedTrait; label: string; score: number; level: RiskLevel };
export type RiskItem = { key: string; label: string; level: RiskLevel; why: string; action: string };
export type RiskProfileResult = {
  conflict: RiskLevel;
  burnout: RiskLevel;
  attrition: RiskLevel;
  sabotage: RiskLevel;
  lowIndependence: RiskLevel;
  chaos: RiskLevel;
  toxicCommunication: RiskLevel;
  praiseDependency: RiskLevel;
  controlResistance: RiskLevel;
  ambiguityDifficulty: RiskLevel;
  details: RiskItem[];
};
export type ScoringResult = {
  profileResults: CategoryScore[];
  traitResults: TraitScore[];
  riskProfile: RiskProfileResult;
  confidenceLevel: ConfidenceLevel;
  rawScores: Record<number, number>;
  answeredRatio: number;
};

type ScoreQuestion = Question & { category: Category };

export function scoreSession(params: {
  gender: Gender;
  questions: ScoreQuestion[];
  answers: AnswerInput[];
  traitMappings: TraitMapping[];
}): ScoringResult {
  const expectedBlocks = questionPlanForGender(params.gender);
  const expectedQuestions = params.questions.filter((question) => expectedBlocks.includes(question.block));
  const answerMap = new Map(params.answers.map((answer) => [answer.questionId, answer.value]));
  const rawScores: Record<number, number> = {};
  const categoryNames = new Map<number, string>();
  const categoryGroups = new Map<number, "psychotype" | "archetype">();

  for (const question of expectedQuestions) {
    categoryNames.set(question.categoryId, question.category.name);
    categoryGroups.set(question.categoryId, question.category.group);
    rawScores[question.categoryId] = rawScores[question.categoryId] ?? 0;
    rawScores[question.categoryId] += answerMap.get(question.id) ?? 0;
  }

  const results = Array.from(categoryNames.entries()).map(([categoryId, name]) => {
    const score = rawScores[categoryId] ?? 0;
    return {
      categoryId,
      name,
      group: categoryGroups.get(categoryId) ?? "psychotype",
      score,
      percent: clamp((score / 10) * 100),
      rank: 0
    };
  });

  const profileResults = rankByGroup(results);
  const traitResults = calculateTraits(profileResults, params.traitMappings);
  const riskProfile = calculateRiskProfile(profileResults, traitResults);
  const confidenceLevel = calculateConfidence({
    expectedCount: expectedQuestions.length,
    answers: params.answers,
    profileResults
  });

  return {
    profileResults,
    traitResults,
    riskProfile,
    confidenceLevel,
    rawScores,
    answeredRatio: expectedQuestions.length ? params.answers.length / expectedQuestions.length : 0
  };
}

function rankByGroup(results: CategoryScore[]) {
  const ranked: CategoryScore[] = [];
  for (const group of ["psychotype", "archetype"] as const) {
    ranked.push(
      ...results
        .filter((result) => result.group === group)
        .sort((a, b) => b.percent - a.percent)
        .map((result, index) => ({ ...result, rank: index + 1 }))
    );
  }
  return ranked;
}

function calculateTraits(profileResults: CategoryScore[], mappings: TraitMapping[]) {
  const percentByCategory = new Map(profileResults.map((result) => [result.categoryId, result.percent]));
  const traits = Object.keys(DERIVED_TRAIT_LABELS) as DerivedTrait[];

  return traits.map((trait) => {
    const related = mappings.filter((mapping) => mapping.trait === trait);
    const denominator = related.reduce((sum, mapping) => sum + Math.abs(mapping.weight), 0) || 1;
    const numerator = related.reduce((sum, mapping) => {
      const percent = percentByCategory.get(mapping.categoryId) ?? 50;
      const contribution = mapping.weight >= 0 ? percent : 100 - percent;
      return sum + contribution * Math.abs(mapping.weight);
    }, 0);
    const score = clamp(numerator / denominator);
    return { trait, label: DERIVED_TRAIT_LABELS[trait], score, level: toLevel(score) };
  });
}

function calculateRiskProfile(profileResults: CategoryScore[], traitResults: TraitScore[]): RiskProfileResult {
  const trait = (key: DerivedTrait) => traitResults.find((item) => item.trait === key)?.score ?? 50;
  const cat = (name: string) => profileResults.find((item) => item.name === name)?.percent ?? 0;

  const items: RiskItem[] = [
    {
      key: "conflict",
      label: "Риск конфликта",
      level: toRisk((trait("conflictness") + trait("dominance") + cat("Эпилептоид") * 0.4) / 2.4),
      why: "Учитываются конфликтность, доминантность и потребность в жестких правилах.",
      action: "Фиксируйте правила взаимодействия заранее и разделяйте факты, ожидания и эмоции."
    },
    {
      key: "burnout",
      label: "Риск выгорания",
      level: toRisk((cat("Тревожный") + cat("Депрессивный") + (100 - trait("stress_resilience"))) / 3),
      why: "Смотрим на тревожность, сниженный ресурс и восстановление под нагрузкой.",
      action: "Давайте понятные приоритеты, ограничивайте перегруз и проверяйте ресурсность."
    },
    {
      key: "attrition",
      label: "Риск ухода",
      level: toRisk((100 - trait("loyalty") + trait("risk_tolerance") + trait("ambiguity_work")) / 3),
      why: "Чем ниже лояльность и выше тяга к изменениям, тем важнее смысл и условия.",
      action: "Обсуждайте мотивацию, карьерный горизонт и условия, которые удерживают человека."
    },
    {
      key: "sabotage",
      label: "Риск саботажа",
      level: toRisk((cat("Злодей") + cat("Черный маг") + trait("conflictness")) / 3),
      why: "Риск растет при скрытом сопротивлении, высокой конфликтности и борьбе за влияние.",
      action: "Снижайте пространство для двусмысленности, договаривайтесь письменно и проверяйте выполнение."
    },
    {
      key: "lowIndependence",
      label: "Риск низкой самостоятельности",
      level: toRisk(100 - trait("independence")),
      why: "Опирается на самостоятельность, тревожность решений и потребность во внешнем подтверждении.",
      action: "Разбивайте задачи на этапы, задавайте критерии готовности и постепенно расширяйте автономию."
    },
    {
      key: "chaos",
      label: "Риск хаоса",
      level: toRisk((100 - trait("systemness") + trait("risk_tolerance")) / 2),
      why: "Смотрим на системность, импульсивность и устойчивость к регламентам.",
      action: "Используйте короткие циклы контроля, чек-листы и понятные ограничения."
    },
    {
      key: "toxicCommunication",
      label: "Риск токсичной коммуникации",
      level: toRisk((trait("conflictness") + trait("dominance") + (100 - trait("communication_softness"))) / 3),
      why: "Риск растет при жесткой доминантности и низкой мягкости коммуникации.",
      action: "Держите разговор в деловых рамках, задавайте границы и возвращайте к фактам."
    },
    {
      key: "praiseDependency",
      label: "Риск зависимости от похвалы",
      level: toRisk((cat("Истероид") + cat("Принцесса") + cat("Соблазнительница")) / 3),
      why: "Учитывается потребность в признании и внешнем внимании.",
      action: "Давайте признание за результат, но не подменяйте им критерии качества."
    },
    {
      key: "controlResistance",
      label: "Риск сопротивления контролю",
      level: toRisk((trait("independence") + trait("dominance") + cat("Бродяга")) / 3),
      why: "Сильная автономность может конфликтовать с микроконтролем.",
      action: "Согласуйте рамки результата и точки синхронизации вместо постоянного наблюдения."
    },
    {
      key: "ambiguityDifficulty",
      label: "Риск сложности в неопределенности",
      level: toRisk(100 - trait("ambiguity_work")),
      why: "Показывает, насколько человеку сложно действовать без полного плана.",
      action: "Добавляйте контекст, критерии решения и допустимый уровень ошибки."
    }
  ];

  const byKey = Object.fromEntries(items.map((item) => [item.key, item.level])) as Record<string, RiskLevel>;
  return {
    conflict: byKey.conflict,
    burnout: byKey.burnout,
    attrition: byKey.attrition,
    sabotage: byKey.sabotage,
    lowIndependence: byKey.lowIndependence,
    chaos: byKey.chaos,
    toxicCommunication: byKey.toxicCommunication,
    praiseDependency: byKey.praiseDependency,
    controlResistance: byKey.controlResistance,
    ambiguityDifficulty: byKey.ambiguityDifficulty,
    details: items
  };
}

function calculateConfidence(params: {
  expectedCount: number;
  answers: AnswerInput[];
  profileResults: CategoryScore[];
}): ConfidenceLevel {
  const answeredRatio = params.expectedCount ? params.answers.length / params.expectedCount : 0;
  const values = params.answers.map((answer) => answer.value);
  const mostCommonShare = values.length
    ? Math.max(...[0, 0.5, 1].map((value) => values.filter((item) => item === value).length / values.length))
    : 1;
  const psychotypes = params.profileResults.filter((result) => result.group === "psychotype");
  const archetypes = params.profileResults.filter((result) => result.group === "archetype");
  const topGap = (items: CategoryScore[]) => Math.abs((items[0]?.percent ?? 0) - (items[1]?.percent ?? 0));
  const expressedTop = Math.max(psychotypes[0]?.percent ?? 0, archetypes[0]?.percent ?? 0);
  let score = 0;

  score += answeredRatio >= 1 ? 35 : answeredRatio * 35;
  score += mostCommonShare < 0.85 ? 25 : mostCommonShare < 0.95 ? 12 : 0;
  score += topGap(psychotypes) >= 12 ? 15 : 7;
  score += topGap(archetypes) >= 12 ? 15 : 7;
  score += expressedTop >= 45 ? 10 : 3;

  if (score >= 75) return "high";
  if (score >= 50) return "medium";
  return "low";
}

function toLevel(score: number): RiskLevel {
  if (score >= 67) return "high";
  if (score >= 34) return "medium";
  return "low";
}

function toRisk(score: number): RiskLevel {
  if (score >= 67) return "high";
  if (score >= 40) return "medium";
  return "low";
}
