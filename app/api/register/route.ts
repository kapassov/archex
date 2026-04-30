import { NextResponse } from "next/server";
import { createUserAccount } from "@/lib/actions/auth-actions";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await createUserAccount(body);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Не удалось зарегистрироваться." },
      { status: 400 }
    );
  }
}
