import Link from "next/link";
import { company, informationLinks } from "@/lib/company";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-heading"><Link href="/">НомераПлюс</Link><span lang="ru">Русский · KZT ₸</span></div>
      <p>Площадка объявлений о мобильных номерах Казахстана. Все цены указаны в тенге.</p>
      <nav aria-label="Информация о сервисе">{informationLinks.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}</nav>
      {company.name && <p>{company.name}{company.taxId && ` · ИИН/БИН ${company.taxId}`}</p>}
      {company.phone && <a href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}>{company.phone}</a>}
      {company.email && <a className="footer-email" href={`mailto:${company.email}`}>{company.email}</a>}
    </footer>
  );
}
