import Link from "next/link";
import { Phone } from "lucide-react";
import { legalReady, informationLinks } from "@/lib/company";

export function InformationPage({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <div className="information-shell">
      <header className="information-header"><Link className="brand" href="/"><span className="brand-mark"><Phone size={23} /></span><span><b>НомераПлюс</b><small>Красивые номера Казахстана</small></span></Link><Link className="back-to-catalog" href="/">← В каталог</Link></header>
      <nav className="information-nav" aria-label="Документы и контакты">{informationLinks.map((link) => <Link href={link.href} key={link.href}>{link.label}</Link>)}</nav>
      <main className="information-content">
        <p className="information-kicker">НомераПлюс · Казахстан</p>
        <h1>{title}</h1><p className="information-lead">{lead}</p>
        {!legalReady && <aside className="draft-notice" role="note"><strong>Проект для проверки владельцем</strong><p>Реквизиты, контакты и условия услуг ещё не утверждены. Текст не является действующей офертой или окончательной политикой. До заполнения всех сведений эту версию нельзя использовать для приёма оплаты.</p></aside>}
        {children}
      </main>
    </div>
  );
}
