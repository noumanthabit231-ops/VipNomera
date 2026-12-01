import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminConfigured, adminCookieOptions, checkAdminCredentials, createAdminToken, isAdminRequest } from "@/lib/admin-session";

export async function GET() {
  return NextResponse.json({ admin: await isAdminRequest(), configured: adminConfigured() });
}

export async function POST(request: Request) {
  if (!adminConfigured()) return NextResponse.json({ error: "Админ-доступ не настроен" }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { login?: string; password?: string };
  if (!checkAdminCredentials(String(body.login ?? ""), String(body.password ?? ""))) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, createAdminToken(), adminCookieOptions);
  return response;
}
