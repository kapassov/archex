"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { completeTestSession, generateArtifactsForPerson, parseAnswers } from "@/lib/domain/workflows";

const participantSchema = z.object({
  name: z.string().min(2),
  age: z.preprocess((value) => (value === "" || value === null ? undefined : value), z.coerce.number().int().min(12).max(100).optional()),
  gender: z.enum(["male", "female"]),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  consent: z.literal("on")
});

export async function startAssessmentAction(token: string, formData: FormData) {
  const link = await prisma.assessmentLink.findUnique({ where: { token } });
  if (!link || link.status !== "active") redirect(`/assessment/${token}`);
  if (link.expiresAt && link.expiresAt < new Date()) {
    await prisma.assessmentLink.update({ where: { id: link.id }, data: { status: "expired" } });
    redirect(`/assessment/${token}`);
  }
  if (link.maxSubmissions && link.completedCount >= link.maxSubmissions) redirect(`/assessment/${token}`);

  const data = participantSchema.parse(Object.fromEntries(formData.entries()));
  const person = await prisma.person.create({
    data: {
      workspaceId: link.workspaceId,
      assessmentLinkId: link.id,
      name: data.name,
      age: data.age,
      gender: data.gender,
      email: data.email || null,
      phone: data.phone || null,
      scenario: link.scenario
    }
  });
  const session = await prisma.testSession.create({
    data: {
      workspaceId: link.workspaceId,
      personId: person.id,
      subjectType: "assessment_person",
      gender: data.gender,
      status: "started",
      metadata: { assessmentLinkId: link.id }
    }
  });
  const submission = await prisma.assessmentSubmission.create({
    data: {
      linkId: link.id,
      personId: person.id,
      sessionId: session.id,
      status: "started",
      consentGiven: true,
      startedAt: new Date()
    }
  });
  await prisma.assessmentLink.update({
    where: { id: link.id },
    data: { startedCount: { increment: 1 } }
  });

  redirect(`/assessment/${token}/test?submission=${submission.id}`);
}

export async function submitAssessmentTestAction(token: string, submissionId: string, formData: FormData) {
  const submission = await prisma.assessmentSubmission.findUniqueOrThrow({
    where: { id: submissionId },
    include: { link: true, person: true, session: true }
  });
  if (submission.link.token !== token || !submission.session || !submission.person) {
    redirect(`/assessment/${token}`);
  }
  if (submission.status === "completed") {
    redirect(`/assessment/${token}/complete?submission=${submission.id}`);
  }

  const answers = parseAnswers(formData);
  await completeTestSession(submission.session.id, answers);
  await generateArtifactsForPerson(submission.person.id, submission.session.id);

  await prisma.assessmentSubmission.update({
    where: { id: submission.id },
    data: { status: "completed", completedAt: new Date() }
  });
  await prisma.assessmentLink.update({
    where: { id: submission.link.id },
    data: { completedCount: { increment: 1 } }
  });
  await prisma.auditLog.create({
    data: {
      workspaceId: submission.link.workspaceId,
      action: "assessment_submitted",
      entityType: "AssessmentSubmission",
      entityId: submission.id
    }
  });

  redirect(`/assessment/${token}/complete?submission=${submission.id}`);
}
