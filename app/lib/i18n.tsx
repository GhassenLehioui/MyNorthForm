'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Locale = 'fr' | 'ar';
const messages = {
  fr: {
    announcement: 'Livraison disponible en Tunisie · Paiement à la livraison',
    home: 'Accueil', admin: 'Administration', shop: 'Collection homme',
    eyebrow: 'LE STYLE, SANS COMPROMIS', heroTitle: 'Le vestiaire masculin,\nréinventé.', heroText: 'Des essentiels soigneusement sélectionnés. Une allure juste, chaque jour.',
    shopNow: 'Découvrir la collection', newArrivals: 'NOUVEAUTÉS', featured: 'Les pièces du moment',
    all: 'Tout voir', categories: 'Explorer par style', shirts: 'Chemises', casual: 'Casual', streetwear: 'Streetwear', formal: 'Élégance',
    add: 'Voir le produit', available: 'Disponible', unavailable: 'Épuisé', price: 'Prix', sizes: 'Tailles',
    description: 'Description', order: 'Commander', name: 'Nom complet', phone: 'Téléphone', city: 'Ville', quantity: 'Quantité',
    placeOrder: 'Confirmer la commande', loading: 'Chargement…', empty: 'Les nouveautés arrivent bientôt.',
    footer: 'Une sélection pensée pour votre quotidien.', currency: 'TND',
  },
  ar: {
    announcement: 'توصيل متاح في تونس · الدفع عند الاستلام',
    home: 'الرئيسية', admin: 'الإدارة', shop: 'مجموعة الرجال',
    eyebrow: 'أناقة بلا تنازل', heroTitle: 'أسلوبك.\nهويتك.', heroText: 'قطع مختارة بعناية. إطلالة متوازنة لكل يوم.',
    shopNow: 'اكتشف المجموعة', newArrivals: 'وصل حديثاً', featured: 'اختياراتنا لهذا الموسم',
    all: 'عرض الكل', categories: 'تسوق حسب الأسلوب', shirts: 'قمصان', casual: 'كاجوال', streetwear: 'ستريت وير', formal: 'أناقة رسمية',
    add: 'عرض المنتج', available: 'متوفر', unavailable: 'نفدت الكمية', price: 'السعر', sizes: 'المقاسات',
    description: 'الوصف', order: 'اطلب الآن', name: 'الاسم الكامل', phone: 'رقم الهاتف', city: 'المدينة', quantity: 'الكمية',
    placeOrder: 'تأكيد الطلب', loading: 'جارٍ التحميل…', empty: 'منتجات جديدة قريباً.',
    footer: 'اختيارات تناسب تفاصيل يومك.', currency: 'د.ت',
  },
};
type I18nValue = { locale: Locale; dir: 'rtl' | 'ltr'; t: typeof messages.fr; setLocale: (locale: Locale) => void };
const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>('fr');
  useEffect(() => {
    const saved = window.localStorage.getItem('market-locale');
    if (saved === 'fr' || saved === 'ar') setLocale(saved);
  }, []);
  useEffect(() => {
    window.localStorage.setItem('market-locale', locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);
  const value = useMemo(() => ({ locale, dir: locale === 'ar' ? 'rtl' as const : 'ltr' as const, t: messages[locale], setLocale }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
