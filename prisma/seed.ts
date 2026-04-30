import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient, type Gender, type QuestionBlock } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { CATEGORY_SEED, FEMALE_ARCHETYPES, MALE_ARCHETYPES, PSYCHOTYPES, TRAIT_MAPPINGS } from "../lib/domain/config";

const adapter = new PrismaPg({ connectionString: `${process.env.DATABASE_URL}` });
const prisma = new PrismaClient({ adapter });

async function main() {
  for (const category of CATEGORY_SEED) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: category,
      create: category
    });
  }

  for (const mapping of TRAIT_MAPPINGS) {
    await prisma.traitMapping.upsert({
      where: { trait_categoryId: { trait: mapping.trait, categoryId: mapping.categoryId } },
      update: { weight: mapping.weight },
      create: mapping
    });
  }

  const sourcePath = path.join(process.cwd(), "afd.txt");
  const sourceQuestions = fs
    .readFileSync(sourcePath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const questionRows = [
    ...buildQuestionRows({
      startId: 161,
      texts: sourceQuestions.slice(0, 80),
      categoryIds: range(1, 8),
      block: "psychotype_short",
      gender: null,
      source: "afd.txt"
    }),
    ...buildQuestionRows({
      startId: 241,
      texts: sourceQuestions.slice(80, 160),
      categoryIds: range(9, 16),
      block: "male_archetype",
      gender: "male",
      source: "afd.txt"
    }),
    ...buildQuestionRows({
      startId: 321,
      texts: buildFallbackFemaleQuestions(),
      categoryIds: range(17, 24),
      block: "female_archetype",
      gender: "female",
      source: "generated_placeholder_pending_source"
    })
  ];

  for (const question of questionRows) {
    await prisma.question.upsert({
      where: { id: question.id },
      update: question,
      create: question
    });
  }

  if (process.env.SEED_DEMO_USER === "true" || process.env.NODE_ENV !== "production") {
    await seedDemoUser();
  }

  console.log(`Seed complete: ${CATEGORY_SEED.length} categories, ${questionRows.length} questions, ${TRAIT_MAPPINGS.length} trait mappings.`);
  if (sourceQuestions.length < 240) {
    console.warn(
      `afd.txt contains ${sourceQuestions.length} questions. Existing texts were preserved exactly; missing female archetype questions are marked as generated_placeholder_pending_source.`
    );
  }
}

function buildQuestionRows(params: {
  startId: number;
  texts: string[];
  categoryIds: number[];
  block: QuestionBlock;
  gender: Gender | null;
  source: string;
}) {
  const rows: Array<{
    id: number;
    text: string;
    categoryId: number;
    block: QuestionBlock;
    gender: Gender | null;
    sortOrder: number;
    source: string;
  }> = [];

  for (let categoryIndex = 0; categoryIndex < params.categoryIds.length; categoryIndex++) {
    for (let offset = 0; offset < 10; offset++) {
      const localIndex = categoryIndex * 10 + offset;
      rows.push({
        id: params.startId + localIndex,
        text: params.texts[localIndex] ?? fallbackQuestion(params.categoryIds[categoryIndex], offset),
        categoryId: params.categoryIds[categoryIndex],
        block: params.block,
        gender: params.gender,
        sortOrder: localIndex + 1,
        source: params.texts[localIndex] ? params.source : "generated_placeholder_pending_source"
      });
    }
  }

  return rows;
}

function buildFallbackFemaleQuestions() {
  return FEMALE_ARCHETYPES.flatMap((name) =>
    Array.from({ length: 10 }, (_, index) => {
      const prompts = [
        `Бывает ли, что в важных ситуациях у вас проявляется стратегия архетипа «${name}»?`,
        `Легко ли вам узнавать в себе поведенческие черты архетипа «${name}»?`,
        `Часто ли вы выбираете решения, похожие на стиль архетипа «${name}»?`,
        `Замечают ли окружающие в вас проявления архетипа «${name}»?`,
        `Проявляется ли архетип «${name}» в том, как вы строите отношения и договариваетесь?`,
        `Когда возникает давление, усиливаются ли у вас черты архетипа «${name}»?`,
        `Помогает ли вам архетип «${name}» получать желаемый результат?`,
        `Может ли архетип «${name}» влиять на ваши ожидания от других людей?`,
        `Есть ли ситуации, где архетип «${name}» становится вашим привычным способом действия?`,
        `Считаете ли вы, что архетип «${name}» заметно описывает часть вашего поведения?`
      ];
      return prompts[index];
    })
  );
}

function fallbackQuestion(categoryId: number, index: number) {
  const name =
    PSYCHOTYPES[categoryId - 1] ??
    MALE_ARCHETYPES[categoryId - 9] ??
    FEMALE_ARCHETYPES[categoryId - 17] ??
    "категории";
  return `Вопрос ${index + 1} для категории «${name}» ожидает методологический текст.`;
}

function range(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

async function seedDemoUser() {
  const email = "demo@archex.local";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return;

  const passwordHash = await bcrypt.hash("demo12345", 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: "Демо Владелец",
      roleTitle: "entrepreneur",
      onboardingCompleted: false
    }
  });
  const workspace = await prisma.workspace.create({
    data: {
      name: "Личный workspace",
      type: "personal",
      members: { create: { userId: user.id, role: "owner" } },
      subscription: { create: { status: "trialing", plan: "private" } }
    }
  });
  await prisma.user.update({ where: { id: user.id }, data: { personalWorkspaceId: workspace.id } });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
