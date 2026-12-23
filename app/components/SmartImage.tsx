'use client';

import Image, { type ImageProps } from 'next/image';

const cloudinary = ({ src, width, quality }: { src: string; width: number; quality?: number }) =>
  src.replace('/upload/', `/upload/f_auto,q_${quality ?? 'auto'},c_limit,w_${width}/`);

// Cloudinary is resized by Cloudinary, Unsplash by Next; unknown hosts are served as they are.
export default function SmartImage(props: ImageProps) {
  const src = String(props.src);
  const isCloudinary = src.startsWith('https://res.cloudinary.com/');
  return <Image {...props} alt={props.alt} loader={isCloudinary ? cloudinary : undefined}
    unoptimized={!isCloudinary && !src.startsWith('https://images.unsplash.com/')} />;
}
