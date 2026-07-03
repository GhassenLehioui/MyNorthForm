// src/app/components/ProductGrid.tsx
'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { Product } from '../data';

export default function ProductGrid({ initialProducts }: { initialProducts: Product[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14 px-2">
      {initialProducts.map((product) => (
        <div key={product.id} className="group flex flex-col">
          <Link href={`/product/${product.id}`} className="cursor-pointer">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100 rounded-lg border border-stone-200/60">
              <motion.img
                src={product.image}
                alt={product.title}
                className="h-full w-full object-cover"
                whileHover={{ scale: 1.04 }}
                transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
              />
              {!product.available && (
                <div className="absolute inset-0 bg-[#fafaf7]/70 backdrop-blur-[2px] flex items-center justify-center">
                  <span className="text-xs tracking-wider font-medium text-stone-900 bg-white px-4 py-2 border border-stone-200 rounded-full">
                    نفذت الكمية
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-col items-center text-center">
              <h3 className="font-light text-base text-stone-800 tracking-wide group-hover:text-stone-500 transition-colors duration-300">
                {product.title}
              </h3>
              <span className="mt-1.5 text-sm font-semibold text-stone-900">
                {product.price} ج.م
              </span>
              <span className="text-[11px] text-stone-400 mt-1 font-light block">
                {product.available ? 'متوفر الآن' : 'سيتم توفيره قريباً'}
              </span>
            </div>
          </Link>

          {/* زر الشراء الواضح تحت كل منتج */}
          <Link
            href={`/product/${product.id}`}
            className={`mt-4 flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold tracking-wide transition ${
              product.available
                ? 'bg-stone-900 text-white hover:bg-stone-800 shadow-sm'
                : 'bg-stone-100 text-stone-400 pointer-events-none'
            }`}
          >
            <ShoppingBag size={16} strokeWidth={2} />
            <span>{product.available ? 'اشتري الآن' : 'غير متوفر'}</span>
          </Link>
       </div>
      ))}
    </div>
  );
}