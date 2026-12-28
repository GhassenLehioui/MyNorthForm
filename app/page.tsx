import { getCachedHomeProduct } from './lib/product-cache';
import Storefront from './components/Storefront';

export const revalidate = 300;

export default function HomePage() {
  // Each position has its own cached promise. Storefront renders each card
  // inside a Suspense boundary, allowing cards to stream independently.
  const productPromises = Array.from({ length: 12 }, (_, position) => getCachedHomeProduct(position));
  return <Storefront productPromises={productPromises} />;
}
