import type { Metadata } from 'next';
import { Inter, Cairo } from 'next/font/google';
import './globals.css';
import { I18nProvider } from './lib/i18n';
import SiteShell from './components/SiteShell';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const cairo = Cairo({ subsets: ['arabic'], variable: '--font-arabic', weight: ['400','500','600','700'] });

export const metadata: Metadata = {
  title: 'NORTHFORM — Men’s Goods',
  description: 'A considered wardrobe for modern men. Une sélection de vêtements masculins.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr" dir="ltr" suppressHydrationWarning>
    <body className={`${inter.variable} ${cairo.variable}`}>
      <I18nProvider><SiteShell>{children}</SiteShell></I18nProvider>
    </body>
  </html>;
}
