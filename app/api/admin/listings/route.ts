import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-session";
import { hasSupabaseConfig, supabaseAdmin } from "@/lib/supabase-admin";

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
