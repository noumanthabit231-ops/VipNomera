import type { Metadata } from "next";
import Link from "next/link";
import { InformationPage } from "@/components/information-page";
import { company, detail, legalReady } from "@/lib/company";

export const metadata: Metadata = { title: "Контакты — НомераПлюс", robots: { index: legalReady, follow: true } };

export default function ContactsPage() {
  const phone = company.phone.replace(/[^+\d]/g, "");
  const whatsapp = company.whatsapp.replace(/\D/g, "");
  return <InformationPage title="Контакты" lead="Связь с поддержкой по объявлениям, услугам и обращениям о персональных данных.">
    <div className="contact-grid">
      <section className="info-card"><h2>Телефон и WhatsApp</h2>{phone ? <a href={`tel:${phone}`}>{company.phone}</a> : <p>{detail(company.phone)}</p>}{whatsapp && <a className="contact-action" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">Написать в WhatsApp ↗</a>}</section>
      <section className="info-card"><h2>Электронная почта</h2>{company.email ? <a href={`mailto:${company.email}`}>{company.email}</a> : <p>{detail(company.email)}</p>}<p>Общие вопросы, претензии и запросы об обработке данных.</p></section>
    </div>
    <section><h2>Адрес и время работы</h2><dl className="requisites"><div><dt>Владелец сервиса</dt><dd>{detail(company.name)}</dd></div><div><dt>Юридический адрес</dt><dd>{detail(company.legalAddress)}</dd></div><div><dt>Режим работы</dt><dd>{detail(company.workingHours)}</dd></div></dl></section>
    <section><h2>Как направить обращение</h2><p>Укажите тему, номер объявления или заказа, дату события и удобный способ ответа. Для возврата приложите подтверждение платежа. Не отправляйте пароль, CVV/CVC, SMS-коды или полные данные банковской карты.</p><p>Запросы о доступе, исправлении или удалении персональных данных направляются по указанным выше контактам. Для защиты данных может потребоваться подтверждение личности соразмерным способом.</p><Link href="/company">Реквизиты владельца →</Link></section>
  </InformationPage>;
}
