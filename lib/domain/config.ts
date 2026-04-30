import type { CategoryGroup, DerivedTrait, Gender, QuestionBlock } from "@prisma/client";

export const PSYCHOTYPES = [
  "Тревожный",
  "Депрессивный",
  "Истероид",
  "Эпилептоид",
  "Паранойял",
  "Шизоид",
  "Гипертим",
  "Эмотив"
] as const;

export const MALE_ARCHETYPES = [
  "Отец",
  "Великан-людоед",
  "Герой",
  "Злодей",
  "Юноша",
  "Бродяга",
  "Трикстер",
  "Черный маг"
] as const;

export const FEMALE_ARCHETYPES = [
  "Принцесса",
  "Соблазнительница",
  "Жрица",
  "Ведьма",
  "Мать",
  "Грозная мать",
  "Амазонка",
  "Охотница"
] as const;

export const CATEGORY_SEED = [
  ...PSYCHOTYPES.map((name, index) => ({
    id: index + 1,
    code: slugifyRu(name),
    name,
    group: "psychotype" as CategoryGroup,
    gender: null as Gender | null,
    sortOrder: index + 1
  })),
  ...MALE_ARCHETYPES.map((name, index) => ({
    id: index + 9,
    code: slugifyRu(name),
    name,
    group: "archetype" as CategoryGroup,
    gender: "male" as Gender,
    sortOrder: index + 9
  })),
  ...FEMALE_ARCHETYPES.map((name, index) => ({
    id: index + 17,
    code: slugifyRu(name),
    name,
    group: "archetype" as CategoryGroup,
    gender: "female" as Gender,
    sortOrder: index + 17
  }))
];

export const DERIVED_TRAIT_LABELS: Record<DerivedTrait, string> = {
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

export const TRAIT_MAPPINGS: Array<{ trait: DerivedTrait; categoryId: number; weight: number }> = [
  { trait: "independence", categoryId: 5, weight: 0.7 },
  { trait: "independence", categoryId: 6, weight: 0.5 },
  { trait: "independence", categoryId: 7, weight: 0.45 },
  { trait: "independence", categoryId: 1, weight: -0.65 },
  { trait: "independence", categoryId: 2, weight: -0.35 },
  { trait: "independence", categoryId: 15, weight: 0.45 },
  { trait: "independence", categoryId: 23, weight: 0.55 },
  { trait: "stress_resilience", categoryId: 7, weight: 0.75 },
  { trait: "stress_resilience", categoryId: 5, weight: 0.45 },
  { trait: "stress_resilience", categoryId: 1, weight: -0.8 },
  { trait: "stress_resilience", categoryId: 2, weight: -0.65 },
  { trait: "stress_resilience", categoryId: 11, weight: 0.5 },
  { trait: "stress_resilience", categoryId: 23, weight: 0.5 },
  { trait: "systemness", categoryId: 4, weight: 0.95 },
  { trait: "systemness", categoryId: 5, weight: 0.55 },
  { trait: "systemness", categoryId: 9, weight: 0.55 },
  { trait: "systemness", categoryId: 21, weight: 0.4 },
  { trait: "systemness", categoryId: 15, weight: -0.45 },
  { trait: "systemness", categoryId: 14, weight: -0.35 },
  { trait: "empathy", categoryId: 8, weight: 0.9 },
  { trait: "empathy", categoryId: 21, weight: 0.65 },
  { trait: "empathy", categoryId: 19, weight: 0.55 },
  { trait: "empathy", categoryId: 12, weight: -0.55 },
  { trait: "empathy", categoryId: 16, weight: -0.45 },
  { trait: "conflictness", categoryId: 4, weight: 0.55 },
  { trait: "conflictness", categoryId: 5, weight: 0.65 },
  { trait: "conflictness", categoryId: 12, weight: 0.75 },
  { trait: "conflictness", categoryId: 22, weight: 0.65 },
  { trait: "conflictness", categoryId: 8, weight: -0.55 },
  { trait: "decision_speed", categoryId: 7, weight: 0.85 },
  { trait: "decision_speed", categoryId: 11, weight: 0.55 },
  { trait: "decision_speed", categoryId: 24, weight: 0.45 },
  { trait: "decision_speed", categoryId: 1, weight: -0.75 },
  { trait: "decision_speed", categoryId: 2, weight: -0.45 },
  { trait: "leadership", categoryId: 5, weight: 0.85 },
  { trait: "leadership", categoryId: 7, weight: 0.55 },
  { trait: "leadership", categoryId: 9, weight: 0.75 },
  { trait: "leadership", categoryId: 11, weight: 0.7 },
  { trait: "leadership", categoryId: 23, weight: 0.7 },
  { trait: "execution", categoryId: 4, weight: 0.75 },
  { trait: "execution", categoryId: 9, weight: 0.55 },
  { trait: "execution", categoryId: 21, weight: 0.45 },
  { trait: "execution", categoryId: 2, weight: -0.45 },
  { trait: "execution", categoryId: 14, weight: -0.35 },
  { trait: "creativity", categoryId: 6, weight: 0.9 },
  { trait: "creativity", categoryId: 3, weight: 0.45 },
  { trait: "creativity", categoryId: 15, weight: 0.75 },
  { trait: "creativity", categoryId: 19, weight: 0.55 },
  { trait: "creativity", categoryId: 20, weight: 0.55 },
  { trait: "risk_tolerance", categoryId: 7, weight: 0.65 },
  { trait: "risk_tolerance", categoryId: 11, weight: 0.65 },
  { trait: "risk_tolerance", categoryId: 14, weight: 0.55 },
  { trait: "risk_tolerance", categoryId: 12, weight: 0.45 },
  { trait: "risk_tolerance", categoryId: 1, weight: -0.65 },
  { trait: "loyalty", categoryId: 8, weight: 0.65 },
  { trait: "loyalty", categoryId: 9, weight: 0.55 },
  { trait: "loyalty", categoryId: 21, weight: 0.55 },
  { trait: "loyalty", categoryId: 14, weight: -0.45 },
  { trait: "loyalty", categoryId: 15, weight: -0.35 },
  { trait: "control_need", categoryId: 4, weight: 0.9 },
  { trait: "control_need", categoryId: 5, weight: 0.75 },
  { trait: "control_need", categoryId: 22, weight: 0.75 },
  { trait: "control_need", categoryId: 16, weight: 0.45 },
  { trait: "ambiguity_work", categoryId: 6, weight: 0.65 },
  { trait: "ambiguity_work", categoryId: 7, weight: 0.65 },
  { trait: "ambiguity_work", categoryId: 15, weight: 0.55 },
  { trait: "ambiguity_work", categoryId: 24, weight: 0.45 },
  { trait: "ambiguity_work", categoryId: 1, weight: -0.7 },
  { trait: "ambiguity_work", categoryId: 4, weight: -0.45 },
  { trait: "communication_softness", categoryId: 8, weight: 0.85 },
  { trait: "communication_softness", categoryId: 19, weight: 0.5 },
  { trait: "communication_softness", categoryId: 21, weight: 0.55 },
  { trait: "communication_softness", categoryId: 4, weight: -0.55 },
  { trait: "communication_softness", categoryId: 5, weight: -0.45 },
  { trait: "communication_softness", categoryId: 12, weight: -0.45 },
  { trait: "dominance", categoryId: 5, weight: 0.8 },
  { trait: "dominance", categoryId: 4, weight: 0.55 },
  { trait: "dominance", categoryId: 9, weight: 0.55 },
  { trait: "dominance", categoryId: 11, weight: 0.65 },
  { trait: "dominance", categoryId: 22, weight: 0.75 },
  { trait: "dominance", categoryId: 23, weight: 0.65 },
  { trait: "emotional_sensitivity", categoryId: 1, weight: 0.75 },
  { trait: "emotional_sensitivity", categoryId: 2, weight: 0.65 },
  { trait: "emotional_sensitivity", categoryId: 3, weight: 0.65 },
  { trait: "emotional_sensitivity", categoryId: 8, weight: 0.75 },
  { trait: "emotional_sensitivity", categoryId: 6, weight: -0.35 }
];

export function questionPlanForGender(gender: Gender): QuestionBlock[] {
  return gender === "female"
    ? ["psychotype_short", "female_archetype"]
    : ["psychotype_short", "male_archetype"];
}

function slugifyRu(name: string) {
  const dict: Record<string, string> = {
    "Тревожный": "anxious",
    "Депрессивный": "depressive",
    "Истероид": "histrionic",
    "Эпилептоид": "epileptoid",
    "Паранойял": "paranoid",
    "Шизоид": "schizoid",
    "Гипертим": "hyperthymic",
    "Эмотив": "emotive",
    "Отец": "father",
    "Великан-людоед": "ogre_giant",
    "Герой": "hero",
    "Злодей": "villain",
    "Юноша": "youth",
    "Бродяга": "wanderer",
    "Трикстер": "trickster",
    "Черный маг": "black_mage",
    "Принцесса": "princess",
    "Соблазнительница": "seductress",
    "Жрица": "priestess",
    "Ведьма": "witch",
    "Мать": "mother",
    "Грозная мать": "formidable_mother",
    "Амазонка": "amazon",
    "Охотница": "huntress"
  };
  return dict[name] ?? name.toLowerCase().replace(/\s+/g, "_");
}
