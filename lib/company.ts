// Fill with the owner's verified details before merging this draft into production.
// Public information only: never put bank card numbers or credentials here.
export const company = {
  name: "",
  taxId: "",
  legalAddress: "",
  phone: "",
  email: "",
  whatsapp: "",
  workingHours: "",
  bank: "",
  iban: "",
  bic: "",
};

export const legalPublication = {
  approved: false,
  version: "draft-1",
  listingDuration: "",
  vipDuration: "",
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
