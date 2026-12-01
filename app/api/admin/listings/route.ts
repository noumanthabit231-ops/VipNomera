import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-session";
import { hasSupabaseConfig, supabaseAdmin } from "@/lib/supabase-admin";
import type { Operator } from "@/lib/types";

const operators: Operator[] = ["Beeline", "Tele2", "ALTEL", "activ", "Kcell"];
const categories = ["Обычные", "Красивые", "Бизнес"];

export async function GET() {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  if (!hasSupabaseConfig()) return NextResponse.json({ listings: [] });
  const { data, error } = await supabaseAdmin()
    .from("listings")
    .select("id,phone,contact_phone,title,operator,price,category,status,owner_telegram_id,created_at,profiles(first_name,username)")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Admin listings load failed", error);
    return NextResponse.json({ error: "Не удалось загрузить объявления" }, { status: 500 });
  }
  return NextResponse.json({ listings: data });
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Не указано объявление" }, { status: 400 });
  const { error } = await supabaseAdmin().from("listings").delete().eq("id", id);
  if (error) {
    console.error("Admin listing delete failed", error);
    return NextResponse.json({ error: "Не удалось удалить" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

const SELECT = "id,phone,contact_phone,title,operator,price,category,status,owner_telegram_id,created_at,profiles(first_name,username)";

function parseBody(body: Record<string, unknown>) {
  const digits = String(body.phone ?? "").replace(/\D/g, "").replace(/^[78](?=\d{10}$)/, "");
  const operator = String(body.operator ?? "") as Operator;
  const price = Number(body.price);
  const title = String(body.title ?? "").trim().slice(0, 80);
  const category = String(body.category ?? "");
  if (digits.length !== 10 || !operators.includes(operator) || !categories.includes(category) || !Number.isFinite(price) || price < 1000 || title.length < 2) return null;
  const phone = `+7 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`;
  return { phone, operator, price: Math.round(price), title, category };
}

export async function POST(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const fields = parseBody((await request.json()) as Record<string, unknown>);
  if (!fields) return NextResponse.json({ error: "Проверьте номер, цену, оператора и описание" }, { status: 400 });

  const db = supabaseAdmin();
  await db.from("profiles").upsert({ telegram_id: "admin", first_name: "НомераПлюс" }, { onConflict: "telegram_id", ignoreDuplicates: true });
  const { data, error } = await db
    .from("listings")
    .insert({ ...fields, owner_telegram_id: "admin", contact_phone: fields.phone, status: "published" })
    .select(SELECT)
    .single();
  if (error) {
    console.error("Admin listing create failed", error);
    const duplicate = error.code === "23505";
    return NextResponse.json({ error: duplicate ? "Такой номер уже выставлен" : "Не удалось добавить" }, { status: duplicate ? 409 : 500 });
  }
  return NextResponse.json({ listing: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Нет доступа" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Не указано объявление" }, { status: 400 });

  const body = (await request.json()) as Record<string, unknown>;
  const digits = String(body.phone ?? "").replace(/\D/g, "").replace(/^[78](?=\d{10}$)/, "");
  const operator = String(body.operator ?? "") as Operator;
  const price = Number(body.price);
  const title = String(body.title ?? "").trim().slice(0, 80);
  const category = String(body.category ?? "");
  if (digits.length !== 10 || !operators.includes(operator) || !categories.includes(category) || !Number.isFinite(price) || price < 1000 || title.length < 2) {
    return NextResponse.json({ error: "Проверьте номер, цену, оператора и описание" }, { status: 400 });
  }

  const phone = `+7 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`;
  const { data, error } = await supabaseAdmin()
    .from("listings")
    .update({ phone, operator, price: Math.round(price), title, category, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id,phone,contact_phone,title,operator,price,category,status,owner_telegram_id,created_at,profiles(first_name,username)")
    .maybeSingle();
  if (error) {
    console.error("Admin listing update failed", error);
    const duplicate = error.code === "23505";
    return NextResponse.json({ error: duplicate ? "Такой номер уже выставлен" : "Не удалось сохранить" }, { status: duplicate ? 409 : 500 });
  }
  if (!data) return NextResponse.json({ error: "Объявление не найдено" }, { status: 404 });
  return NextResponse.json({ listing: data });
}
