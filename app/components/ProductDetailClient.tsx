'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import SmartImage from './SmartImage';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useProductCache } from './ProductCacheProvider';
import type { Product } from '../data';

export default function ProductDetailClient({ id }: { id: string }) {
  const { locale, t, dir } = useI18n();
  const { getProduct, isFresh, markViewed, rememberProducts } = useProductCache();
  const [product, setProduct] = useState<Product | null>(() => getProduct(id));
  const [loading, setLoading] = useState(() => !getProduct(id));
  const [imageLoaded, setImageLoaded] = useState(false);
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
    const cachedProduct = getProduct(id);
    if (cachedProduct) {
      markViewed(id);
      if (isFresh(id)) return;
    }

    let active = true;
    fetch(`/api/products/${id}`)
      .then((response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('Unable to refresh product details.');
        return response.json();
      })
      .then((data: Product | null) => {
        if (!active) return;
        if (data) {
          rememberProducts([data], true);
          setProduct(data);
        } else {
          setProduct(null);
        }
      })
      .catch(() => {
        if (active && !cachedProduct) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [id, getProduct, isFresh, markViewed, rememberProducts]);

  useEffect(() => { setImageLoaded(false); }, [product?.image]);

  if (loading) return <main className="product-page shell" dir={dir} aria-busy="true">
    <div className="product-layout mt-8 product-detail-loading">
      <div className="product-detail-image-frame">
        <div className="product-detail-image product-detail-image-skeleton">
          <span className="product-detail-spinner" role="status" aria-label={t.loading} />
        </div>
      </div>
      <div className="product-copy product-copy-skeleton">
        <div className="detail-skeleton-line eyebrow-line" />
        <div className="detail-skeleton-line title-line" />
        <div className="detail-skeleton-line price-line" />
        <div className="detail-skeleton-line section-line" />
        <div className="detail-skeleton-line description-line" />
        <div className="detail-skeleton-line description-line short" />
        <div className="detail-skeleton-line section-line" />
        <div className="detail-skeleton-chips"><i /><i /><i /><i /></div>
        <div className="detail-skeleton-line order-line" />
        <div className="detail-skeleton-line order-line" />
        <div className="detail-skeleton-button" />
      </div>
    </div>
  </main>;
  if (!product) return <div className="product-page shell">Product not found.</div>;

  const title = locale === 'ar' ? product.titleAr || product.title : product.titleFr || product.title;
  const description = locale === 'ar' ? product.descriptionAr || product.description : product.descriptionFr || product.description;
  const sizes = product.sizes?.length ? product.sizes : ['S', 'M', 'L', 'XL', 'XXL'];

  async function checkout(event: React.FormEvent) {
    event.preventDefault();
    const requestedSize = size === '__custom__' ? customSize.trim() : size;
    if (!requestedSize) return setError(locale === 'ar' ? 'اختر المقاس أو اكتب المقاس المطلوب.' : 'Choisissez ou saisissez une taille.');
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId, productId: product!.id, quantity, size: requestedSize,
          customerName: name, customerPhone: phone, customerCity: city,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to place order.');
      setSuccess(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An error occurred.');
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="product-page shell" dir={dir}>
    <Link href="/" className="back-link inline-flex items-center gap-2"><ArrowLeft size={15}/>{t.home}</Link>
    <div className="product-layout mt-8">
      <div className="product-detail-image-frame"><div className="product-detail-image">{product.image ? <>
        <SmartImage src={product.image} alt={title} fill priority sizes="(max-width: 800px) 100vw, 55vw" onLoad={() => setImageLoaded(true)} onError={() => setImageLoaded(true)} />
        {!imageLoaded && <span className="product-detail-spinner" role="status" aria-label={t.loading} />}
      </> : <div className="image-placeholder">N/F</div>}</div></div>
      <div className="product-copy">
        <span className="eyebrow dark-eyebrow">NORTHFORM / COLLECTION</span>
        <h1>{title}</h1>
        <div className="product-price">{product.price} <small>{t.currency}</small></div>
        <h3 className="text-xs uppercase tracking-widest">{t.description}</h3>
        <p>{description}</p>
        <h3 className="text-xs uppercase tracking-widest mt-8">{t.sizes}</h3>
        <div className="size-list">{sizes.map((item) => <button type="button" key={item} aria-pressed={size === item} onClick={() => { setSize(item); setError(''); }} className="size-chip" style={{ background: size === item ? '#20251f' : 'transparent', color: size === item ? 'white' : 'inherit' }}>{item}</button>)}</div>
        <button type="button" className="size-chip" aria-pressed={size === '__custom__'} onClick={() => { setSize('__custom__'); setError(''); }} style={{ background: size === '__custom__' ? '#20251f' : 'transparent', color: size === '__custom__' ? 'white' : 'inherit' }}>{locale === 'ar' ? 'مقاس آخر' : 'Autre taille'}</button>
        {size === '__custom__' && <input value={customSize} onChange={(event) => setCustomSize(event.target.value)} placeholder={locale === 'ar' ? 'اكتب المقاس المطلوب' : 'Saisissez la taille souhaitée'} aria-label={locale === 'ar' ? 'المقاس المطلوب' : 'Taille souhaitée'} />}
        {!product.available ? <p>{t.unavailable}</p> : success ? <div className="border border-green-700 p-5 mt-8">✓ {locale === 'ar' ? 'تم تسجيل طلبك بنجاح. سنتواصل معك قريباً.' : 'Commande reçue. Nous vous contacterons bientôt.'}</div> :
        <form className="order-form" onSubmit={checkout}>
          <h3 className="text-xs uppercase tracking-widest">{t.order}</h3>
          <input required value={name} onChange={(event) => setName(event.target.value)} placeholder={t.name} aria-label={t.name} autoComplete="name"/>
          <input required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t.phone} aria-label={t.phone} autoComplete="tel" inputMode="tel"/>
          <input required value={city} onChange={(event) => setCity(event.target.value)} placeholder={t.city} aria-label={t.city} autoComplete="address-level2"/>
          <div className="flex items-center justify-between"><label>{t.quantity}</label><div className="flex items-center gap-4"><button type="button" aria-label="-1" onClick={() => setQuantity((current) => Math.max(1, current - 1))}>−</button><span>{quantity}</span><button type="button" aria-label="+1" onClick={() => setQuantity((current) => Math.min(10, current + 1))}>+</button></div></div>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button disabled={submitting} type="submit">{submitting ? t.loading : t.placeOrder}<ArrowUpRight className="inline ms-2" size={15}/></button>
        </form>}
      </div>
    </div>
  </main>;
}
