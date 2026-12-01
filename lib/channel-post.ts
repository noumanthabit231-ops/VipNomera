import type { Operator } from "@/lib/types";

export type ParsedChannelListing = {
  digits: string; // 10 digits after +7
  phone: string; // "+7 777 123 45 67"
  price: number;
  operator: Operator;
  category: "Обычные" | "Красивые" | "Бизнес";
  title: string;
};

const operatorByCode: Record<string, Operator> = {
  "700": "ALTEL", "708": "ALTEL",
  "701": "Kcell", "702": "Kcell", "775": "Kcell", "778": "Kcell",
  "705": "Beeline", "771": "Beeline", "776": "Beeline", "777": "Beeline",
  "707": "Tele2", "747": "Tele2",
};

export function operatorForDigits(digits: string): Operator {
  return operatorByCode[digits.slice(0, 3)] ?? "Beeline";
}

export function formatKzPhone(digits: string) {
  return `+7 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`;
}

/**
 * Parses a channel post like:
 *   +7 777 123 45 67
 *   450 000тг
 * Optional hashtags: #обычный / #красивый / #бизнес, #beeline / #tele2 / #altel / #activ / #kcell.
 * Any other text lines become the listing description.
 */
export function parseChannelPost(text: string): ParsedChannelListing | null {
  const phoneMatch = text.match(/(?:\+\s*7|(?<!\d)8|(?<!\d)7)[\s\-().]*((?:\d[\s\-().]*){10})/);
  if (!phoneMatch) return null;
  const digits = phoneMatch[1].replace(/\D/g, "").slice(0, 10);
  if (digits.length !== 10) return null;

  const rest = text.replace(phoneMatch[0], "\n");
  let price = 0;
  for (const match of rest.matchAll(/\d[\d\s.,]*\d|\d/g)) {
    const value = Number(match[0].replace(/[\s.,]/g, ""));
    if (Number.isFinite(value) && value > price) price = value;
  }
  if (price < 1000) return null;

  const lower = text.toLowerCase();
  const category = /#бизнес/.test(lower) ? "Бизнес" : /#обычн/.test(lower) ? "Обычные" : "Красивые";
  const tagged = (["Beeline", "Tele2", "ALTEL", "activ", "Kcell"] as Operator[]).find((op) => lower.includes(`#${op.toLowerCase()}`));

  const description = rest
    .split("\n")
    .map((line) => line.replace(/#\S+/g, "").trim())
    .filter((line) => line.replace(/тенге|тг|₸|kzt|tg|цена|[\d\s.,:;—–\-]+/gi, "") !== "")
    .join(" ")
    .slice(0, 80);

  return {
    digits,
    phone: formatKzPhone(digits),
    price: Math.round(price),
    operator: tagged ?? operatorForDigits(digits),
    category,
    title: description.length >= 2 ? description : "Номер от администратора",
  };
}

/** "#продано" / "#продан" / "#удалить" / "#удалено" anywhere in the post removes the number from the site. */
export function isRemovalPost(text: string) {
  return /#(продан|удал|снят)/i.test(text);
}

/** Finds just the phone in a post (no price needed), for removal posts. */
export function parseChannelPhone(text: string): string | null {
  const match = text.match(/(?:\+\s*7|(?<!\d)8|(?<!\d)7)[\s\-().]*((?:\d[\s\-().]*){10})/);
  if (!match) return null;
  const digits = match[1].replace(/\D/g, "").slice(0, 10);
  return digits.length === 10 ? formatKzPhone(digits) : null;
}
