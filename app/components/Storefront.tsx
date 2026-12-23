'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowDown, ArrowUpRight, MoveUpRight } from 'lucide-react';
import { Product } from '../data';
import { useI18n } from '../lib/i18n';

const categories = [
  { key: 'shirts', image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=85' },
  { key: 'casual', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=85' },
  { key: 'streetwear', image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85' },
  { key: 'formal', image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85' },
] as const;

export default function Storefront({ products: initial }: { products: Product[] }) {
  const [products, setProducts] = useState(initial);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initial.length === 12);
  const [loadingMore, setLoadingMore] = useState(false);
  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/products?limit=12&page=${page + 1}`);
      if (!res.ok) return;
      const data = await res.json();
      setProducts(list => [...list, ...data.products.filter((p: Product) => !list.some(x => x.id === p.id))]);
      setPage(page + 1);
      setHasMore(data.hasMore);
    } finally { setLoadingMore(false); }
  }
  const { locale, t } = useI18n();
  const titleFor = (p: Product) => locale === 'ar' ? (p.titleAr || p.title) : (p.titleFr || p.title);
  const descriptionFor = (p: Product) => locale === 'ar' ? (p.descriptionAr || p.description || '') : (p.descriptionFr || p.description || '');
  return <>
    <section className="hero">
      <div className="hero-image" />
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
      <div className="category-grid">{categories.map((cat, i) => <a href="#collection" className="category-card" key={cat.key}>
        <Image src={cat.image} alt={t[cat.key]} fill unoptimized sizes="(max-width: 700px) 50vw, 25vw" />
        <span className="category-number">0{i+1}</span><span className="category-label">{t[cat.key]}<MoveUpRight size={17}/></span>
      </a>)}</div>
    </section>
    <section id="collection" className="collection-section">
      <div className="shell">
        <div className="section-heading collection-heading"><div><span className="eyebrow dark-eyebrow">{t.newArrivals}</span><h2>{t.featured}</h2></div><span className="section-count">{String(products.length).padStart(2,'0')} PRODUCTS</span></div>
        {products.length ? <div className="product-grid">{products.map((p, i) => <Link href={`/product/${p.id}`} className="product-card" key={p.id}>
          <div className="product-photo">{p.image ? <Image src={p.image} alt={titleFor(p)} fill sizes="(max-width: 700px) 50vw, 25vw" unoptimized /> : <div className="image-placeholder">N/F</div>}
            {!p.available && <span className="sold-out">{t.unavailable}</span>}
            <span className="product-number">{String(i+1).padStart(2,'0')}</span>
          </div>
          <div className="product-info"><div><h3>{titleFor(p)}</h3><p>{descriptionFor(p).slice(0,68)}</p></div><strong>{p.price} <small>{t.currency}</small></strong></div>
          <span className="product-cta">{t.add}<ArrowUpRight size={15}/></span>
        </Link>)}</div> : <div className="empty-state">{t.empty}</div>}
        {hasMore && <button type="button" onClick={loadMore} disabled={loadingMore} className="primary-button mt-10 border-0">{loadingMore ? t.loading : locale === 'ar' ? 'عرض المزيد' : 'Voir plus'}</button>}
      </div>
    </section>
  </>;
}
