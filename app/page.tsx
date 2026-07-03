// src/app/page.tsx
import { getProducts } from './data';
import ProductGrid from './components/ProductGrid';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const allProducts = await getProducts();

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-extrabold text-stone-800 sm:text-4xl">تشكيلتنا الأحدث</h2>
        <p className="mt-3 text-stone-500 max-w-md mx-auto">اكتشفي أرقى تصميمات الحجاب العصرية من خمار ملاك، توصيل لجميع محافظات مصر.</p>
      </div>

      <ProductGrid initialProducts={allProducts} />
    </div>
  );
}