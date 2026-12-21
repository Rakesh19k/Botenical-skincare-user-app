'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Leaf } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  className = 'object-cover',
  sizes = '(max-width: 768px) 50vw, 25vw',
  priority = false,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-light-surface-container-low to-light-secondary-container/50 text-light-primary p-4 text-center">
        <Leaf className="w-6 h-6 opacity-70" aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-light-on-surface line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
