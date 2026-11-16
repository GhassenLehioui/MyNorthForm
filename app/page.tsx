import { getProducts } from './data';
import Storefront from './components/Storefront';

export const revalidate = 60;

export default async function HomePage() {
  const products = await getProducts({ limit: 12 });
  return <Storefront products={products} />;
}
