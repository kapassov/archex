import { describe, expect, it } from "vitest";
import { scoreSession } from "@/lib/domain/scoring";

const psychotype = category(1, "Тревожный", "psychotype");
const maleArchetype = category(9, "Отец", "archetype");
const femaleArchetype = category(17, "Принцесса", "archetype");

describe("scoreSession", () => {
  it("scores only the psychotype and gender-specific archetype blocks", () => {
    const questions = [
      ...questionsFor(161, psychotype, "psychotype_short"),
      ...questionsFor(241, maleArchetype, "male_archetype"),
      ...questionsFor(321, femaleArchetype, "female_archetype")
    ];
    const answers = questions.map((question) => ({ questionId: question.id, value: 1 }));

    const result = scoreSession({
      gender: "male",
      questions,
      answers,
      traitMappings: []
    });

    expect(result.profileResults.map((item) => item.name)).toEqual(["Тревожный", "Отец"]);
    expect(result.profileResults.every((item) => item.percent === 100)).toBe(true);
    expect(result.confidenceLevel).toBe("high");
  });

  it("applies negative trait weights as inverse category contribution", () => {
    const result = scoreSession({
      gender: "male",
      questions: [
        ...questionsFor(161, psychotype, "psychotype_short"),
        ...questionsFor(241, maleArchetype, "male_archetype")
      ],
      answers: [
        ...questionsFor(161, psychotype, "psychotype_short").map((question) => ({ questionId: question.id, value: 1 })),
        ...questionsFor(241, maleArchetype, "male_archetype").map((question) => ({ questionId: question.id, value: 0 }))
      ],
      traitMappings: [
        {
          id: "mapping-1",
          trait: "stress_resilience",
          categoryId: psychotype.id,
          weight: -1,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]
    });

    const stress = result.traitResults.find((item) => item.trait === "stress_resilience");
    expect(stress?.score).toBe(0);
    expect(stress?.level).toBe("low");
  });
});

function category(id: number, name: string, group: "psychotype" | "archetype") {
  return {
    id,
    name,
    group,
    code: name,
    gender: null,
    description: null,
    sortOrder: id,
    createdAt: new Date()
  } as const;
}

function questionsFor(startId: number, item: ReturnType<typeof category>, block: "psychotype_short" | "male_archetype" | "female_archetype") {
  return Array.from({ length: 10 }, (_, index) => ({
    id: startId + index,
    text: `Вопрос ${startId + index}`,
    categoryId: item.id,
    block,
    gender: null,
    sortOrder: startId + index,
    source: "test",
    createdAt: new Date(),
    category: item
  }));
}
