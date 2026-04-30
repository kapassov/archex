"use server";

import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8)
});

export async function createUserAccount(input: unknown) {
  const data = registerSchema.parse(input);
  const email = data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error("Пользователь с таким email уже существует.");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: data.name,
      memberships: {
        create: {
          role: "owner",
          workspace: {
            create: {
              name: `Workspace ${data.name}`,
              type: "personal",
              subscription: {
                create: {
                  status: "trialing",
                  plan: "private",
                  limits: { links: 50, reports: 250, members: 3 }
                }
              }
            }
          }
        }
      }
    },
    include: { memberships: true }
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { personalWorkspaceId: user.memberships[0]?.workspaceId }
  });

  await prisma.auditLog.create({
    data: {
      workspaceId: user.memberships[0]?.workspaceId,
      userId: user.id,
      action: "register",
      entityType: "User",
      entityId: user.id
    }
  });

  return { id: user.id, email: user.email };
}

export async function createPasswordResetToken(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user) return null;
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 1000 * 60 * 30)
    }
  });
  return token;
}
