'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import SmartImage from '../../components/SmartImage';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { Product } from '../../data';

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { locale, t, dir } = useI18n();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState('');
  const [customSize, setCustomSize] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [requestId] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    fetch(`/api/products/${id}`).then(r => r.ok ? r.json() : null).then(setProduct).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="product-page shell">{t.loading}</div>;
  if (!product) return <div className="product-page shell">Product not found.</div>;

  const title = locale === 'ar' ? product.titleAr || product.title : product.titleFr || product.title;
  const description = locale === 'ar' ? product.descriptionAr || product.description : product.descriptionFr || product.description;
  const sizes = product.sizes?.length ? product.sizes : ['S','M','L','XL','XXL'];

  async function checkout(event: React.FormEvent) {
    event.preventDefault();
    const requestedSize = size === '__custom__' ? customSize.trim() : size;
    if (!requestedSize) return setError(locale === 'ar' ? 'اختر المقاس أو اكتب المقاس المطلوب.' : 'Choisissez ou saisissez une taille.');
    setSubmitting(true); setError('');
    try {
      const response = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        requestId, productId: product!.id, quantity, size: requestedSize, customerName: name, customerPhone: phone, customerCity: city,
      }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to place order.');
      setSuccess(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'An error occurred.'); }
    finally { setSubmitting(false); }
  }

  return <main className="product-page shell" dir={dir}>
    <Link href="/" className="back-link inline-flex items-center gap-2"><ArrowLeft size={15}/>{t.home}</Link>
    <div className="product-layout mt-8">
      <div className="product-detail-image">{product.image ? <SmartImage src={product.image} alt={title} fill priority sizes="(max-width: 800px) 100vw, 55vw" /> : <div className="image-placeholder">N/F</div>}</div>
      <div className="product-copy">
        <span className="eyebrow dark-eyebrow">NORTHFORM / COLLECTION</span>
        <h1>{title}</h1>
        <div className="product-price">{product.price} <small>{t.currency}</small></div>
        <h3 className="text-xs uppercase tracking-widest">{t.description}</h3>
        <p>{description}</p>
        <h3 className="text-xs uppercase tracking-widest mt-8">{t.sizes}</h3>
        <div className="size-list">{sizes.map(s => <button type="button" key={s} aria-pressed={size===s} onClick={() => { setSize(s); setError(''); }} className="size-chip" style={{background:size===s?'#20251f':'transparent',color:size===s?'white':'inherit'}}>{s}</button>)}</div>
        <button type="button" className="size-chip" aria-pressed={size === '__custom__'} onClick={() => { setSize('__custom__'); setError(''); }} style={{background:size==='__custom__'?'#20251f':'transparent',color:size==='__custom__'?'white':'inherit'}}>{locale === 'ar' ? 'مقاس آخر' : 'Autre taille'}</button>
        {size === '__custom__' && <input value={customSize} onChange={e => setCustomSize(e.target.value)} placeholder={locale === 'ar' ? 'اكتب المقاس المطلوب' : 'Saisissez la taille souhaitée'} aria-label={locale === 'ar' ? 'المقاس المطلوب' : 'Taille souhaitée'} />}
        {!product.available ? <p>{t.unavailable}</p> : success ? <div className="border border-green-700 p-5 mt-8">✓ {locale === 'ar' ? 'تم تسجيل طلبك بنجاح. سنتواصل معك قريباً.' : 'Commande reçue. Nous vous contacterons bientôt.'}</div> :
        <form className="order-form" onSubmit={checkout}>
          <h3 className="text-xs uppercase tracking-widest">{t.order}</h3>
          <input required value={name} onChange={e=>setName(e.target.value)} placeholder={t.name} aria-label={t.name} autoComplete="name"/>
          <input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder={t.phone} aria-label={t.phone} autoComplete="tel" inputMode="tel"/>
          <input required value={city} onChange={e=>setCity(e.target.value)} placeholder={t.city} aria-label={t.city} autoComplete="address-level2"/>
          <div className="flex items-center justify-between"><label>{t.quantity}</label><div className="flex items-center gap-4"><button type="button" aria-label="-1" onClick={()=>setQuantity(q=>Math.max(1,q-1))}>−</button><span>{quantity}</span><button type="button" aria-label="+1" onClick={()=>setQuantity(q=>Math.min(10,q+1))}>+</button></div></div>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button disabled={submitting} type="submit">{submitting ? t.loading : t.placeOrder}<ArrowUpRight className="inline ms-2" size={15}/></button>
        </form>}
      </div>
    </div>
  </main>;
}
