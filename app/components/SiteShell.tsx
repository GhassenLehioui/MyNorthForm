'use client';

import Link from 'next/link';
import { ArrowUpRight, LayoutDashboard, Languages, Menu, ShoppingBag } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const { locale, setLocale, t, dir } = useI18n();
  return <div dir={dir} className="min-h-screen">
    <div className="announcement">{t.announcement}</div>
    <header className="site-header">
      <div className="shell nav-inner">
        <Link href="/" className="brand" aria-label="NORTHFORM home">
          <span className="brand-mark">N/F</span>
          <span><strong>NORTHFORM</strong><small>MEN’S GOODS</small></span>
        </Link>
        <nav className="desktop-nav"><Link href="/">{t.home}</Link><a href="/#collection">{t.shop}</a></nav>
        <div className="nav-actions">
          <button className="language-button" onClick={() => setLocale(locale === 'fr' ? 'ar' : 'fr')} aria-label="Change language">
            <Languages size={16}/><span>{locale === 'fr' ? 'العربية' : 'Français'}</span>
          </button>
          <Link href="/admin" className="admin-link"><LayoutDashboard size={16}/><span>{t.admin}</span></Link>
          <a href="/#collection" className="bag-link" aria-label="Collection"><ShoppingBag size={18}/></a>
        </div>
      </div>
    </header>
    {children}
    <footer className="site-footer"><div className="shell footer-inner"><div className="brand footer-brand"><span className="brand-mark">N/F</span><span><strong>NORTHFORM</strong><small>MEN’S GOODS</small></span></div><p>{t.footer}</p><span>© {new Date().getFullYear()} NORTHFORM</span></div></footer>
  </div>;
}
