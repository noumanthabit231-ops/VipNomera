// Fill with the owner's verified details before merging this draft into production.
// Public information only: never put bank card numbers or credentials here.
export const company = {
  name: "ИП VPN IBRAGIMOV",
  taxId: "910915300916",
  legalAddress: "Карасайский район, Каскелен, улица НҰРЛЫ, дом 18А",
  phone: "+7 707 797 77 67",
  email: "",
  whatsapp: "+7 707 797 77 67",
  workingHours: "",
  bank: 'АО "Kaspi Bank"',
  iban: "KZ68722S000046653193",
  bic: "CASPKZKA",
  kbe: "19",
};

export const legalPublication = {
  approved: false,
  version: "draft-1",
  listingDuration: "",
  vipDuration: "1 месяц",
  dataStorage: "",
  dataRecipients: "",
  retention: "",
};

export const legalReady = legalPublication.approved && Object.values(company).every(Boolean)
  && [legalPublication.listingDuration, legalPublication.vipDuration, legalPublication.dataStorage,
    legalPublication.dataRecipients, legalPublication.retention].every(Boolean);

export function detail(value: string) {
  return value || "Требует заполнения владельцем";
}

export const informationLinks = [
  { href: "/contacts", label: "Контакты" },
  { href: "/company", label: "Реквизиты и информация о владельце" },
  { href: "/offer", label: "Публичная оферта" },
  { href: "/privacy", label: "Политика конфиденциальности" },
];
