'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { Leaf } from 'lucide-react';
import {
  fetchAndFitRemoteSvg,
  getFittedSvgDataUri,
  isRemoteSvgUrl,
  isSvgDataUri,
} from '@/lib/svg-label-fit';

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
  const [remoteFittedSrc, setRemoteFittedSrc] = useState<string | null>(null);

  const inlineFittedSrc = useMemo(
    () => (isSvgDataUri(src) ? getFittedSvgDataUri(src) : null),
    [src]
  );

  useEffect(() => {
    if (!isRemoteSvgUrl(src)) return;
    let active = true;
    fetchAndFitRemoteSvg(src).then((out) => {
      if (active && out !== src) {
        setRemoteFittedSrc(out);
      }
    });
    return () => {
      active = false;
    };
  }, [src]);

  const resolvedSrc = inlineFittedSrc ?? remoteFittedSrc ?? src;
  const isDataUri = resolvedSrc.startsWith('data:');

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
      src={resolvedSrc}
      alt={alt}
      fill
      unoptimized={isDataUri}
      sizes={sizes}
      priority={priority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
