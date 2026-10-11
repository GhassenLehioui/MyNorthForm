// src/app/product/[id]/page.tsx
'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Product } from '../../data';
import { normalizeTunisianPhone } from '../../lib/phone';

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [country] = useState('تونس');
  const [city, setCity] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then(res => res.json())
      .then(res => {
        if (res) setProduct(res);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <div className="text-center py-32 text-stone-400 text-sm font-light">جاري تحميل تشكيلة خمار ملاك...</div>;
  if (!product) return <div className="text-center py-32 text-stone-900 font-medium">المنتج المطلوب غير مدرج.</div>;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !city) return alert('الرجاء تعبئة كافة بيانات التوصيل!');
    const normalizedPhone = normalizeTunisianPhone(phone);
    if (!normalizedPhone) return alert('يرجى إدخال رقم هاتف تونسي صحيح من 8 أرقام (مثال: 20123456 أو +216 20123456).');
    if (!quantity || quantity < 1) return alert('يجب اختيار كمية واحدة على الأقل!');

    setIsSubmitting(true);
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        productTitle: product.title,
        quantity,
        customerName: name,
        customerPhone: normalizedPhone,
        customerCountry: country,
        customerCity: city,
      }),
    });

    alert('تم استقبال طلبيتك بنجاح! يسعدنا التعامل معك وسيتواصل معك فريق الدعم قريباً.');
    router.push('/');
    router.refresh();
  };

  return (
    <div className="container mx-auto py-16 px-6 max-w-5xl">
      <Link href="/" className="inline-block text-xs font-medium tracking-widest text-stone-400 hover:text-stone-900 mb-10 transition">
        ← العودة للمجموعة الكاملة
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-start">
        <div className="overflow-hidden rounded-lg bg-stone-100 border border-stone-200/60">
          <motion.img
            src={product.image}
            alt={product.title}
            className="w-full h-[580px] object-cover"
            whileHover={{ scale: 1.03 }}
            transition={{ duration: 0.5 }}
          />
        </div>

        <div className="space-y-8">
          <div className="border-b border-stone-200/60 pb-5">
            <h1 className="text-2xl font-light text-stone-900 tracking-wide mb-2">{product.title}</h1>
            <span className="text-xl font-semibold text-stone-900">{product.price} ج.م</span>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">الوصف والمواصفات:</h3>
            <p className="text-stone-600 font-light text-sm leading-relaxed">{product.description || 'حجاب أنيق من تشكيلة خمار ملاك الفاخرة.'}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-stone-200/60 shadow-sm">
            <h2 className="text-sm font-bold tracking-wider text-stone-900 uppercase mb-4">إتمام الطلب السريع (الدفع عند الاستلام)</h2>

            {!product.available ? (
              <div className="text-center p-4 bg-stone-100 text-stone-600 text-sm font-light rounded-md">المنتج غير متوفر في المخازن حالياً.</div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-stone-400 mb-1">الاسم الكامل</label>
                  <input type="text" required placeholder="سارة أحمد" className="w-full p-3 bg-white border border-stone-200 rounded-md focus:border-stone-900 outline-none text-sm transition" value={name} onChange={e => setName(e.target.value)} />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-400 mb-1">رقم الموبايل</label>
                  <input type="tel" required inputMode="tel" placeholder="20123456 أو +216 20123456" className="w-full p-3 bg-white border border-stone-200 rounded-md focus:border-stone-900 outline-none text-sm text-left transition" value={phone} onChange={e => setPhone(e.target.value)} />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-400 mb-1">الكمية المطلوبة</label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQuantity(q => Math.max(1, q - 1))}
                      className="w-9 h-9 flex items-center justify-center border border-stone-200 rounded-md text-stone-600 hover:bg-stone-50 transition"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      required
                      className="w-16 p-2 text-center border border-stone-200 rounded-md outline-none focus:border-stone-900 text-sm"
                      value={quantity}
                      onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity(q => q + 1)}
                      className="w-9 h-9 flex items-center justify-center border border-stone-200 rounded-md text-stone-600 hover:bg-stone-50 transition"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-400 mb-1">الدولة</label>
                    <input type="text" className="w-full p-3 border border-stone-200 rounded-md text-sm text-stone-500 bg-stone-100" value={country} readOnly />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-stone-400 mb-1">المحافظة / المدينة</label>
                    <input type="text" required placeholder="القاهرة" className="w-full p-3 bg-white border border-stone-200 rounded-md focus:border-stone-900 outline-none text-sm transition" value={city} onChange={e => setCity(e.target.value)} />
                  </div>
                </div>

                <button type="submit" disabled={isSubmitting} className="w-full mt-2 bg-stone-900 hover:bg-stone-800 text-white font-medium text-sm py-4 rounded-md tracking-widest shadow-sm transition-all duration-300">
                  {isSubmitting ? 'جاري إرسال الطلبية...' : 'تأكيد الطلب وشحن المنتج'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}