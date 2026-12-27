'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Languages, Menu, ShoppingBag } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const { locale, setLocale, t, dir } = useI18n();
  const [open, setOpen] = useState(false);
  return <div dir={dir} className="min-h-screen">
    <div className="announcement">{t.announcement}</div>
    <header className="site-header">
      <div className="shell nav-inner">
        <Link href="/" className="brand" aria-label="NORTHFORM home">
          <span className="brand-mark">N/F</span>
          <span><strong>NORTHFORM</strong><small>MEN’S GOODS</small></span>
        </Link>
        <nav className="desktop-nav"><Link href="/">{t.home}</Link><Link href="/#collection">{t.shop}</Link></nav>
        <div className="nav-actions">
          <button type="button" className="menu-button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={20}/></button>
          <button className="language-button" onClick={() => setLocale(locale === 'fr' ? 'ar' : 'fr')} aria-label="Change language">
            <Languages size={16}/><span>{locale === 'fr' ? 'العربية' : 'Français'}</span>
          </button>
          <Link href="/#collection" className="bag-link" aria-label="Collection"><ShoppingBag size={18}/></Link>
        </div>
      </div>
      {open && <nav className="mobile-nav" onClick={() => setOpen(false)}><Link href="/">{t.home}</Link><Link href="/#collection">{t.shop}</Link></nav>}
    </header>
    {children}
    <footer className="site-footer"><div className="shell footer-inner"><div className="brand footer-brand"><span className="brand-mark">N/F</span><span><strong>NORTHFORM</strong><small>MEN’S GOODS</small></span></div><p>{t.footer}</p><span>© {new Date().getFullYear()} NORTHFORM</span></div></footer>
  </div>;
}
