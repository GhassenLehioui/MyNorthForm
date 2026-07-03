// src/app/layout.tsx
import type { Metadata } from "next";
import { Cairo, Playfair_Display } from "next/font/google";
import { Home, LayoutDashboard } from "lucide-react";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic"], weight: ["300", "400", "500", "700"] });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "خمار ملاك | Khimar Malak",
  description: "خمار ملاك - أرقى تصميمات الحجاب العصرية في مصر",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.className} bg-[#fafaf7] text-stone-800 antialiased tracking-wide`}>
        <div className="bg-stone-100/60 border-b border-stone-200/60 text-center py-2 text-xs font-light text-stone-500 tracking-widest">
          شحن مجاني لجميع محافظات مصر  • الدفع عند الاستلام متاح
        </div>

        <header className="sticky top-0 z-50 bg-[#fafaf7]/80 backdrop-blur-md border-b border-stone-200/60 py-4">
          <div className="container mx-auto flex items-center justify-between px-6">
            <a href="/" className="flex flex-col items-center hover:opacity-80 transition">
              <span className="text-2xl font-bold tracking-wide text-stone-900">خمار ملاك</span>
              <span className={`${playfair.className} text-[10px] text-stone-400 tracking-[0.3em] uppercase -mt-1`}>
                Khimar Malak
              </span>
            </a>

            <nav className="flex items-center gap-3 text-sm font-medium">
              <a
                href="/"
                className="flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white px-4 py-2.5 rounded-full transition shadow-sm"
              >
                <Home size={16} strokeWidth={2} />
                <span>الرئيسية</span>
              </a>

              <a
                href="/admin"
                className="flex items-center gap-2 border-2 border-stone-900 text-stone-900 hover:bg-stone-900 hover:text-white px-4 py-2.5 rounded-full transition"
              >
                <LayoutDashboard size={16} strokeWidth={2} />
                <span>لوحة المشرف</span>
              </a>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}