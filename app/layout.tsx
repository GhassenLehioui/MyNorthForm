import type { Metadata } from 'next';
import './globals.css';
import { I18nProvider } from './lib/i18n';
import SiteShell from './components/SiteShell';

export const metadata: Metadata = {
  title: 'NORTHFORM — Men’s Goods',
  description: 'A considered wardrobe for modern men. Une sélection de vêtements masculins.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr" dir="ltr" suppressHydrationWarning>
    <body>
      <I18nProvider><SiteShell>{children}</SiteShell></I18nProvider>
    </body>
  </html>;
}
