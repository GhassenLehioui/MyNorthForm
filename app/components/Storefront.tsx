'use client';

import Image from './SmartImage';
import Link from 'next/link';
import { Suspense, use, useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUpRight, MoveUpRight } from 'lucide-react';
import type { Product } from '../data';
import { useI18n } from '../lib/i18n';
import { useProductCache } from './ProductCacheProvider';

const categories = [
  { key: 'shirts', image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=85' },
  { key: 'casual', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=85' },
  { key: 'streetwear', image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85' },
  { key: 'formal', image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85' },
] as const;

function ProductCard({ product, index, locale, currency, addLabel, unavailableLabel }: {
  product: Product;
  index: number;
  locale: string;
  currency: string;
  addLabel: string;
  unavailableLabel: string;
}) {
  const title = locale === 'ar' ? (product.titleAr || product.title) : (product.titleFr || product.title);
  const description = locale === 'ar' ? (product.descriptionAr || product.description || '') : (product.descriptionFr || product.description || '');

  return <Link href={`/product/${product.id}`} className="product-card">
    <div className="product-photo">
      {product.image ? <Image src={product.image} alt={title} fill sizes="(max-width: 700px) 50vw, 25vw" /> : <div className="image-placeholder">N/F</div>}
      {!product.available && <span className="sold-out">{unavailableLabel}</span>}
      <span className="product-number">{String(index + 1).padStart(2, '0')}</span>
    </div>
    <div className="product-info"><div><h3>{title}</h3><p>{description.slice(0, 68)}</p></div><strong>{product.price} <small>{currency}</small></strong></div>
    <span className="product-cta">{addLabel}<ArrowUpRight size={15}/></span>
  </Link>;
}

function ProductSkeleton({ loadingLabel }: { loadingLabel: string }) {
  return <div className="product-card product-skeleton" role="status" aria-label={loadingLabel}>
    <div className="product-photo">
      <span className="product-loading-indicator" aria-hidden="true" />
    </div>
    <div className="product-info"><div><div className="skeleton-line" /><div className="skeleton-line short" /></div><div className="skeleton-price" /></div>
    <div className="skeleton-cta" />
  </div>;
}

function StreamedProduct({ promise, index, locale, currency, addLabel, unavailableLabel, emptyLabel, onResolved }: {
  promise: Promise<Product | null>;
  index: number;
  locale: string;
  currency: string;
  addLabel: string;
  unavailableLabel: string;
  emptyLabel: string;
  onResolved?: (exists: boolean) => void;
}) {
  const product = use(promise);
  const { rememberProducts } = useProductCache();
  useEffect(() => {
    if (product) rememberProducts([product]);
    if (index === 11) onResolved?.(!!product);
  }, [product, rememberProducts, index, onResolved]);
  if (!product) return index === 0 ? <div className="empty-state">{emptyLabel}</div> : null;
  return <ProductCard product={product} index={index} locale={locale} currency={currency} addLabel={addLabel} unavailableLabel={unavailableLabel} />;
}

export default function Storefront({ productPromises }: { productPromises: Promise<Product | null>[] }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [category, setCategory] = useState('');
  const [useInitialStream, setUseInitialStream] = useState(true);
  const { rememberProducts } = useProductCache();
  const { locale, t } = useI18n();
  const markInitialHasMore = useCallback((exists: boolean) => setHasMore(exists), []);

  async function load(nextCategory: string, nextPage: number) {
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/products?limit=12&page=${nextPage}${nextCategory && `&category=${nextCategory}`}`);
      if (!res.ok) return;
      const data = await res.json();
      rememberProducts(data.products as Product[]);
      setProducts(list => nextPage === 1 ? data.products : [...list, ...data.products.filter((p: Product) => !list.some(x => x.id === p.id))]);
      setUseInitialStream(false);
      setCategory(nextCategory);
      setPage(nextPage);
      setHasMore(data.hasMore);
    } finally {
      setLoadingMore(false);
    }
  }

  return <>
    <section className="hero">
      <div className="hero-image"><Image src="https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1920&q=80" alt="" fill priority sizes="100vw" className="object-cover object-[center_36%]" /></div>
      <div className="hero-shade" />
      <div className="shell hero-content">
        <span className="eyebrow">{t.eyebrow}</span>
        <h1>{t.heroTitle.split('\n').map((line, i) => <span key={i}>{line}</span>)}</h1>
        <p>{t.heroText}</p>
        <a href="#collection" className="primary-button">{t.shopNow}<ArrowUpRight size={17}/></a>
        <span className="hero-index">01 — 04 / NEW SEASON</span>
      </div>
      <a href="#categories" className="scroll-cue"><ArrowDown size={15}/><span>SCROLL TO EXPLORE</span></a>
    </section>
    <section id="categories" className="shell category-section">
      <div className="section-heading"><div><span className="eyebrow dark-eyebrow">THE EDIT</span><h2>{t.categories}</h2></div><span className="section-count">01 / 04</span></div>
      <div className="category-grid">{categories.map((cat, i) => <a href="#collection" className="category-card" key={cat.key} onClick={() => load(cat.key, 1)}>
        <Image src={cat.image} alt={t[cat.key]} fill sizes="(max-width: 700px) 50vw, 25vw" />
        <span className="category-number">0{i+1}</span><span className="category-label">{t[cat.key]}<MoveUpRight size={17}/></span>
      </a>)}</div>
    </section>
    <section id="collection" className="collection-section">
      <div className="shell">
        <div className="section-heading collection-heading"><div><span className="eyebrow dark-eyebrow">{t.newArrivals}</span><h2>{t.featured}</h2></div><span className="section-count">{String(useInitialStream ? 12 : products.length).padStart(2,'0')} PRODUCTS</span></div>
        {category && <button type="button" onClick={() => load('', 1)} className="language-button mb-6">{t.all} ✕</button>}
        {useInitialStream ? <div className="product-grid">{productPromises.map((promise, index) => <Suspense key={index} fallback={<ProductSkeleton loadingLabel={t.loading} />}><StreamedProduct promise={promise} index={index} locale={locale} currency={t.currency} addLabel={t.add} unavailableLabel={t.unavailable} emptyLabel={t.empty} onResolved={markInitialHasMore} /></Suspense>)}</div> : products.length ? <div className="product-grid">{products.map((product, index) => <ProductCard key={product.id} product={product} index={index} locale={locale} currency={t.currency} addLabel={t.add} unavailableLabel={t.unavailable} />)}</div> : <div className="empty-state">{t.empty}</div>}
        {hasMore && <button type="button" onClick={() => load(category, page + 1)} disabled={loadingMore} className="primary-button mt-10 border-0">{loadingMore ? t.loading : locale === 'ar' ? 'عرض المزيد' : 'Voir plus'}</button>}
      </div>
    </section>
  </>;
}
