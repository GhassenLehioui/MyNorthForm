'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="product-page shell"><button onClick={reset}>Réessayer / أعد المحاولة</button></div>;
}
