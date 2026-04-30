import { z } from "zod";

export const assessmentLinkSchema = z.object({
  title: z.string().min(3),
  scenario: z.enum(["hiring", "partnership", "employee", "client", "personal", "self_knowledge", "other"]),
  aiRequest: z.string().min(5),
  context: z.string().min(5),
  compareWithOwner: z.coerce.boolean().default(false),
  expiresAt: z.string().optional(),
  maxSubmissions: z.preprocess((value) => (value === "" || value === null ? undefined : value), z.coerce.number().int().positive().optional()),
  allowParticipantSummary: z.coerce.boolean().default(false),
  privacy: z.enum(["private", "workspace"]).default("private"),
  tags: z.string().optional()
});
