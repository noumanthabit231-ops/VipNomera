import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isRemovalPost, parseChannelPhone, parseChannelPost } from "@/lib/channel-post";

type ChannelPost = { message_id: number; chat: { id: number; type: string; title?: string }; text?: string; caption?: string };

type TelegramUpdate = {
  channel_post?: ChannelPost;
  edited_channel_post?: ChannelPost;
  message?: {
    text?: string;
    chat: { id: number };
    from?: { id: number; first_name: string; username?: string; photo_url?: string };
    contact?: { phone_number: string; user_id?: number };
  };
};

export async function POST(request: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const actual = request.headers.get("x-telegram-bot-api-secret-token");
  if (!expected || actual !== expected) return NextResponse.json({ ok: false }, { status: 401 });

  const update = (await request.json()) as TelegramUpdate;
  const channelPost = update.channel_post ?? update.edited_channel_post;
  if (channelPost) {
    await publishFromChannel(channelPost);
    return NextResponse.json({ ok: true });
  }
  const message = update.message;
  if (!message || !message.from) return NextResponse.json({ ok: true });

  const siteUrl = new URL(request.url).origin;
  const match = message.text?.match(/^\/start\s+([0-9a-f-]{36})$/i);
  if (match) {
    const nonce = match[1];
    const db = supabaseAdmin();
    const { data } = await db.from("telegram_login_requests").select("expires_at,status").eq("nonce", nonce).maybeSingle();
    if (!data || data.status !== "pending" || new Date(data.expires_at).getTime() < Date.now()) {
      await sendTelegram(message.chat.id, "Ссылка устарела. Вернитесь на сайт и начните вход заново.", returnKeyboard(siteUrl));
      return NextResponse.json({ ok: true });
    }

    await db.from("telegram_login_requests").update({
      telegram_id: String(message.from.id),
      first_name: message.from.first_name,
      username: message.from.username ?? null,
      photo_url: message.from.photo_url ?? null,
    }).eq("nonce", nonce).eq("status", "pending");

    await sendTelegram(
      message.chat.id,
      "Подтвердите номер телефона. Telegram отправит боту только ваш номер, после чего мы сравним его с номером, введённым на сайте.",
      {
        keyboard: [[{ text: "Подтвердить номер", request_contact: true }]],
        resize_keyboard: true,
        one_time_keyboard: true,
        input_field_placeholder: "Нажмите кнопку ниже",
      },
    );
    return NextResponse.json({ ok: true });
  }

  if (!message.contact) return NextResponse.json({ ok: true });
  if (message.contact.user_id !== message.from.id) {
    await sendTelegram(message.chat.id, "Нужно отправить именно свой номер через кнопку «Подтвердить номер».");
    return NextResponse.json({ ok: true });
  }

  const db = supabaseAdmin();
  const { data } = await db
    .from("telegram_login_requests")
    .select("nonce,phone,expires_at")
    .eq("telegram_id", String(message.from.id))
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) {
    await sendTelegram(message.chat.id, "Запрос входа не найден или устарел. Вернитесь на сайт и начните заново.", returnKeyboard(siteUrl));
    return NextResponse.json({ ok: true });
  }

  if (normalizeKzPhone(message.contact.phone_number) !== normalizeKzPhone(data.phone)) {
    await sendTelegram(
      message.chat.id,
      "Номер Telegram не совпадает с номером, введённым на сайте. Вернитесь на сайт и укажите свой номер.",
      returnKeyboard(siteUrl),
    );
    return NextResponse.json({ ok: true });
  }

  await db.from("telegram_login_requests").update({
    status: "confirmed",
    first_name: message.from.first_name,
    username: message.from.username ?? null,
    photo_url: message.from.photo_url ?? null,
  }).eq("nonce", data.nonce).eq("telegram_id", String(message.from.id));
  await sendTelegram(
    message.chat.id,
    "Готово! Номер подтверждён. Нажмите кнопку ниже — вход на сайте завершится автоматически.",
    returnKeyboard(`${siteUrl}/?login=${data.nonce}`),
  );
  return NextResponse.json({ ok: true });
}

function normalizeKzPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `7${digits}`;
  if (digits.length === 11 && digits.startsWith("8")) return `7${digits.slice(1)}`;
  return digits;
}

function returnKeyboard(url: string) {
  return { inline_keyboard: [[{ text: "Вернуться на сайт", url }]] };
}

async function sendTelegram(chatId: number, text: string, replyMarkup?: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    }),
  });
}

const ADMIN_OWNER_ID = "admin";

// Posts in a channel where the bot is an admin are published on the site on behalf of the administrator.
// Re-posting or editing a post with the same number updates that listing (phone is unique).
async function publishFromChannel(post: ChannelPost) {
  const allowedChannel = process.env.TELEGRAM_CHANNEL_ID;
  if (allowedChannel && String(post.chat.id) !== allowedChannel) return;
  const text = post.text ?? post.caption ?? "";
  const db = supabaseAdmin();

  if (isRemovalPost(text)) {
    const phone = parseChannelPhone(text);
    if (!phone) return;
    const { error } = await db.from("listings").delete().eq("phone", phone).eq("owner_telegram_id", ADMIN_OWNER_ID);
    if (error) console.error("Channel listing removal failed", error);
    return;
  }

  const parsed = parseChannelPost(text);
  if (!parsed) return;

  const { data: existing } = await db.from("listings").select("owner_telegram_id").eq("phone", parsed.phone).maybeSingle();
  if (existing && existing.owner_telegram_id !== ADMIN_OWNER_ID) return; // never take over a user's listing
  await db.from("profiles").upsert(
    { telegram_id: ADMIN_OWNER_ID, first_name: "НомераПлюс" },
    { onConflict: "telegram_id", ignoreDuplicates: true },
  );
  const { error } = await db.from("listings").upsert(
    {
      owner_telegram_id: ADMIN_OWNER_ID,
      phone: parsed.phone,
      contact_phone: parsed.phone,
      title: parsed.title,
      operator: parsed.operator,
      price: parsed.price,
      category: parsed.category,
      status: "published",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "phone" },
  );
  if (error) console.error("Channel listing publish failed", error);
}
