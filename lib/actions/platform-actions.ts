"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Gender, ScenarioType } from "@prisma/client";
import { requireWorkspace } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { completeTestSession, generateArtifactsForPerson, parseAnswers } from "@/lib/domain/workflows";

const linkSchema = z.object({
  title: z.string().min(3),
  scenario: z.enum(["hiring", "partnership", "employee", "client", "personal", "self_knowledge", "other"]),
  aiRequest: z.string().min(5),
  context: z.string().min(5),
  compareWithOwner: z.coerce.boolean().default(false),
  expiresAt: z.string().optional(),
  maxSubmissions: z.coerce.number().int().positive().optional(),
  allowParticipantSummary: z.coerce.boolean().default(false),
  privacy: z.enum(["private", "workspace"]).default("private"),
  tags: z.string().optional()
});

export async function submitSelfTestAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace();
  const name = String(formData.get("name") ?? "").trim();
  const roleTitle = String(formData.get("roleTitle") ?? "").trim();
  const gender = String(formData.get("gender") ?? "male") as Gender;
  const answers = parseAnswers(formData);

  if (!name || !["male", "female"].includes(gender)) {
    throw new Error("Заполните имя и гендер.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name, roleTitle, onboardingCompleted: true }
  });

  const session = await prisma.testSession.create({
    data: {
      workspaceId: workspace.id,
      ownerUserId: user.id,
      subjectType: "owner",
      gender,
      status: "started",
      metadata: { source: "onboarding" }
    }
  });

  await completeTestSession(session.id, answers);

  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "onboarding_completed",
      entityType: "TestSession",
      entityId: session.id
    }
  });

  revalidatePath("/app");
  redirect("/app/my-profile");
}

export async function createAssessmentLinkAction(formData: FormData) {
  const { user, workspace } = await requireWorkspace();
  const raw = Object.fromEntries(formData.entries());
  const parsed = linkSchema.parse({
    ...raw,
    compareWithOwner: formData.get("compareWithOwner") === "on",
    allowParticipantSummary: formData.get("allowParticipantSummary") === "on",
    maxSubmissions: raw.maxSubmissions ? raw.maxSubmissions : undefined
  });

  const token = crypto.randomBytes(24).toString("base64url");
  const link = await prisma.assessmentLink.create({
    data: {
      workspaceId: workspace.id,
      createdById: user.id,
      token,
      title: parsed.title,
      scenario: parsed.scenario,
      aiRequest: parsed.aiRequest,
      context: parsed.context,
      compareWithOwner: parsed.compareWithOwner,
      expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      maxSubmissions: parsed.maxSubmissions,
      allowParticipantSummary: parsed.allowParticipantSummary,
      privacy: parsed.privacy,
      tags: parsed.tags
        ? parsed.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
        : []
    }
  });

  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "assessment_link_created",
      entityType: "AssessmentLink",
      entityId: link.id
    }
  });

  revalidatePath("/app/links");
  redirect(`/app/links/${link.id}`);
}

export async function disableAssessmentLinkAction(linkId: string) {
  const { workspace } = await requireWorkspace();
  await prisma.assessmentLink.update({
    where: { id: linkId, workspaceId: workspace.id },
    data: { status: "disabled" }
  });
  revalidatePath("/app/links");
}

export async function updatePersonStatusAction(personId: string, formData: FormData) {
  const { user, workspace } = await requireWorkspace();
  const status = String(formData.get("status") ?? "new") as any;
  await prisma.person.update({
    where: { id: personId, workspaceId: workspace.id },
    data: { status }
  });
  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "person_updated",
      entityType: "Person",
      entityId: personId,
      metadata: { status }
    }
  });
  revalidatePath(`/app/people/${personId}`);
  revalidatePath("/app/people");
}

export async function addPersonNoteAction(personId: string, formData: FormData) {
  const { user, workspace } = await requireWorkspace();
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;

  await prisma.personNote.create({
    data: {
      personId,
      authorId: user.id,
      body
    }
  });
  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "note_created",
      entityType: "Person",
      entityId: personId
    }
  });
  revalidatePath(`/app/people/${personId}`);
}

export async function addPersonTagAction(personId: string, formData: FormData) {
  const { workspace } = await requireWorkspace();
  const name = String(formData.get("tag") ?? "").trim();
  if (!name) return;
  const tag = await prisma.tag.upsert({
    where: { workspaceId_name: { workspaceId: workspace.id, name } },
    update: {},
    create: { workspaceId: workspace.id, name }
  });
  await prisma.personTag.upsert({
    where: { personId_tagId: { personId, tagId: tag.id } },
    update: {},
    create: { personId, tagId: tag.id }
  });
  revalidatePath(`/app/people/${personId}`);
  revalidatePath("/app/people");
}

export async function exportWorkspaceDataAction() {
  const { user, workspace } = await requireWorkspace();
  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "data_exported",
      entityType: "Workspace",
      entityId: workspace.id
    }
  });
  revalidatePath("/app/settings");
}

export async function deletePersonDataAction(personId: string) {
  const { user, workspace } = await requireWorkspace();
  await prisma.person.update({
    where: { id: personId, workspaceId: workspace.id },
    data: {
      deletedAt: new Date(),
      name: "Удаленные данные",
      email: null,
      phone: null,
      avatarUrl: null,
      aiSummary: null
    }
  });
  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      action: "data_deleted",
      entityType: "Person",
      entityId: personId
    }
  });
  revalidatePath("/app/people");
  redirect("/app/people");
}

export async function regenerateReportAction(personId: string) {
  const { workspace } = await requireWorkspace();
  const session = await prisma.testSession.findFirst({
    where: { personId, workspaceId: workspace.id, status: "completed" },
    orderBy: { completedAt: "desc" }
  });
  if (!session) throw new Error("Нет завершенного теста.");
  await generateArtifactsForPerson(personId, session.id);
  revalidatePath(`/app/people/${personId}/report`);
}

export async function createManualInterviewKitAction(personId: string) {
  const { workspace } = await requireWorkspace();
  const person = await prisma.person.findFirstOrThrow({
    where: { id: personId, workspaceId: workspace.id },
    include: { sessions: { where: { status: "completed" }, orderBy: { completedAt: "desc" }, take: 1 } }
  });
  if (!person.sessions[0]) throw new Error("Нет завершенной сессии.");
  await generateArtifactsForPerson(personId, person.sessions[0].id);
  revalidatePath(`/app/people/${personId}/report`);
}

export type LinkScenario = ScenarioType;
