'use client';

import { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import type { Product } from '../data';

const MAX_CACHED_PRODUCTS = 48;
const PRODUCT_CACHE_TTL_MS = 30_000;

type CacheEntry = {
  product: Product;
  lastViewedAt: number;
  cachedAt: number;
};

type ProductCacheValue = {
  rememberProducts: (products: Product[], force?: boolean) => void;
  removeProduct: (id: string) => void;
  getProduct: (id: string) => Product | null;
  isFresh: (id: string) => boolean;
  markViewed: (id: string) => void;
};

const ProductCacheContext = createContext<ProductCacheValue | null>(null);

export function ProductCacheProvider({ children }: { children: React.ReactNode }) {
  const cache = useRef(new Map<string, CacheEntry>());

  const rememberProducts = useCallback((products: Product[], force = false) => {
    const now = Date.now();

    for (const product of products) {
      const current = cache.current.get(product.id);
      // Do not overwrite a recently cached detail with an older list response.
      if (!force && current && now - current.cachedAt < PRODUCT_CACHE_TTL_MS) continue;

      cache.current.set(product.id, {
        product,
        lastViewedAt: current?.lastViewedAt ?? 0,
        cachedAt: now,
      });
    }

    while (cache.current.size > MAX_CACHED_PRODUCTS) {
      let leastRecentlyViewedId: string | null = null;
      let leastRecentTime = Number.POSITIVE_INFINITY;

      for (const [id, entry] of cache.current) {
        const recency = entry.lastViewedAt;
        if (recency < leastRecentTime) {
          leastRecentTime = recency;
          leastRecentlyViewedId = id;
        }
      }

      if (!leastRecentlyViewedId) break;
      cache.current.delete(leastRecentlyViewedId);
    }
  }, []);

  const removeProduct = useCallback((id: string) => {
    cache.current.delete(id);
  }, []);

  const getProduct = useCallback((id: string) => cache.current.get(id)?.product ?? null, []);

  const isFresh = useCallback((id: string) => {
    const entry = cache.current.get(id);
    return !!entry && Date.now() - entry.cachedAt < PRODUCT_CACHE_TTL_MS;
  }, []);

  const markViewed = useCallback((id: string) => {
    const entry = cache.current.get(id);
    if (!entry) return;
    entry.lastViewedAt = Date.now();
    cache.current.delete(id);
    cache.current.set(id, entry);
  }, []);

  const value = useMemo(() => ({ rememberProducts, getProduct, isFresh, markViewed, removeProduct }), [rememberProducts, getProduct, isFresh, markViewed, removeProduct]);

  return <ProductCacheContext.Provider value={value}>{children}</ProductCacheContext.Provider>;
}

export function useProductCache() {
  const value = useContext(ProductCacheContext);
  if (!value) throw new Error('useProductCache must be used inside ProductCacheProvider');
  return value;
}
