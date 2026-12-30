import type { Metadata } from "next";
import { InformationPage } from "@/components/information-page";
import { company, detail, legalReady } from "@/lib/company";

export const metadata: Metadata = { title: "Реквизиты — НомераПлюс", robots: { index: legalReady, follow: true } };

export default function CompanyPage() {
  const rows = [["Полное наименование ИП / юридического лица", company.name], ["ИИН", company.taxId], ["Юридический адрес", company.legalAddress], ["Телефон", company.phone], ["E-mail", company.email], ["Режим работы", company.workingHours], ["Банк", company.bank], ["ИИК (IBAN)", company.iban], ["БИК", company.bic], ["КБе", company.kbe]];
  return <InformationPage title="Реквизиты и информация о владельце" lead="Сведения об исполнителе услуг площадки НомераПлюс.">
    <section><h2>Регистрационные и банковские данные</h2><dl className="requisites">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{detail(value)}</dd></div>)}<div><dt>Валюта расчётов</dt><dd>Казахстанский тенге (KZT, ₸)</dd></div></dl></section>
    <section><h2>О сервисе</h2><p>НомераПлюс — площадка объявлений о мобильных номерах Казахстана. Условия услуг самой площадки описаны в публичной оферте. Право пользования номером, порядок переоформления и условия связи определяются договором с соответствующим оператором.</p><p>Если объявление размещено пользователем, условия сделки и переоформления номера согласуются с этим продавцом отдельно. Размещение объявления само по себе не подтверждает полномочия продавца распоряжаться номером.</p></section>
  </InformationPage>;
}
