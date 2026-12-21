'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Heart,
  Minus,
  Plus,
  Star,
} from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ProductImage } from '@/components/product-image';
import { fetchProductBySlugOrId } from '@/lib/firebase-service';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { addToCart, upsertProduct } from '@/lib/store/store-slice';
import { useToggleWishlistSync } from '@/lib/use-wishlist-sync';
import { formatINR } from '@/lib/data';

interface ProductDetailClientProps {
  slug: string;
}

export function ProductDetailClient({ slug }: ProductDetailClientProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const toggleWishlistSync = useToggleWishlistSync();
  const products = useAppSelector((s) => s.skinea.products);
  const catalogLoading = useAppSelector((s) => s.skinea.catalogLoading);
  const wishlist = useAppSelector((s) => s.skinea.wishlist);

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [checkedSlug, setCheckedSlug] = useState<string | null>(null);

  useEffect(() => {
    if (product || catalogLoading || checkedSlug === slug) return;
    let active = true;
    fetchProductBySlugOrId(slug)
      .then((found) => {
        if (!active) return;
        if (found) {
          dispatch(upsertProduct(found));
        }
        setCheckedSlug(slug);
      })
      .catch(() => {
        if (active) setCheckedSlug(slug);
      });
    return () => {
      active = false;
    };
  }, [product, catalogLoading, checkedSlug, slug, dispatch]);

  const isFetchingSingle = !product && !catalogLoading && checkedSlug !== slug;

  if ((catalogLoading || isFetchingSingle) && !product) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="glass-panel rounded-3xl px-8 py-6 font-body text-sm text-light-on-surface-variant">
            Loading product details...
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="glass-panel rounded-3xl p-10 text-center flex flex-col items-center gap-3">
            <h1 className="font-display text-3xl font-semibold text-light-on-surface">
              Product not found
            </h1>
            <Link
              href="/"
              className="glass-button-primary px-6 py-2.5 rounded-full font-label text-sm font-bold"
            >
              Back to storefront
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const chosenSize = product.sizes[selectedSizeIdx] ?? product.sizes[0];
  const variantStock =
    typeof chosenSize?.stock === 'number' ? chosenSize.stock : product.stock;
  const outOfStock = !product.inStock || product.stock <= 0 || variantStock <= 0;
  const saved = wishlist.includes(product.id);
  const gallery = product.galleryImages;
  const activeImage = gallery[activeImageIdx] ?? product.image;

  const handleAddAndCheckout = () => {
    if (outOfStock) return;
    dispatch(addToCart({ product, size: chosenSize.label, quantity }));
    router.push('/cart');
  };

  const handleAddOnly = () => {
    if (outOfStock) return;
    dispatch(addToCart({ product, size: chosenSize.label, quantity }));
  };

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
      {/* Desktop Header */}
      <div className="hidden md:block">
        <SiteHeader />
      </div>

      {/* Mobile Floating Glass Contextual Header */}
      <header className="md:hidden fixed top-0 inset-x-0 z-40 pt-2.5 px-3 pointer-events-none">
        <div className="glass-nav rounded-full h-12 px-2 flex items-center justify-between gap-2 pointer-events-auto">
          <Link
            href="/"
            aria-label="Back to shop"
            className="glass-subtle inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <span className="font-title text-sm font-bold text-light-on-surface">
            Product Details
          </span>
          <button
            type="button"
            onClick={() => toggleWishlistSync(product.id)}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="glass-subtle inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface"
          >
            <Heart
              className={`w-4 h-4 ${
                saved ? 'fill-light-primary text-light-primary' : ''
              }`}
            />
          </button>
        </div>
      </header>
      <div aria-hidden="true" className="md:hidden h-[58px] shrink-0" />

      <main className="flex-1">
        <div className="max-w-[1264px] mx-auto px-3.5 md:px-6 py-4 md:py-7 flex flex-col gap-6 md:gap-8">
          {/* Desktop Breadcrumb */}
          <div className="hidden md:flex items-center gap-2 text-sm px-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-light-on-surface-variant hover:text-light-on-surface transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Shop</span>
            </Link>
            <span className="text-light-on-surface-variant">/</span>
            <span className="font-body text-xs text-light-on-surface-variant">
              {product.category}
            </span>
          </div>

          {/* 2-Column Glass Product Layout */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start">
            {/* Left Gallery */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              <motion.div
                key={activeImage}
                initial={{ opacity: 0.65 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="glass-panel p-2 rounded-3xl"
              >
                <div className="relative rounded-2xl overflow-hidden bg-light-surface-container-low aspect-square">
                  <ProductImage
                    src={activeImage}
                    alt={`${product.name} ${chosenSize.label}`}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority
                  />
                </div>
              </motion.div>

              <div className="grid grid-cols-3 gap-3 md:gap-4">
                {gallery.slice(0, 2).map((imgUrl, idx) => (
                  <button
                    key={imgUrl + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={
                      idx === 0 ? 'Bottle front view' : 'Botanical texture view'
                    }
                    className={`glass-card relative rounded-2xl overflow-hidden aspect-square p-1 ${
                      activeImageIdx === idx ? 'ring-2 ring-light-primary' : ''
                    }`}
                  >
                    <div className="relative w-full h-full rounded-xl overflow-hidden">
                      <ProductImage
                        src={imgUrl}
                        alt={
                          idx === 0
                            ? `${product.name} front`
                            : `${product.name} botanical texture`
                        }
                        sizes="180px"
                      />
                    </div>
                  </button>
                ))}
                <div className="glass-panel rounded-2xl aspect-square flex flex-col items-center justify-center p-2 text-center gap-0.5">
                  <span className="font-label text-sm font-bold text-light-primary">
                    {product.phLabel}
                  </span>
                  <span className="font-body text-xs text-light-on-surface-variant">
                    {product.claimLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Details & Purchase Controls */}
            <div className="lg:col-span-6 glass-panel rounded-3xl p-5 md:p-8 flex flex-col gap-5 md:gap-6">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs font-bold uppercase tracking-wider text-light-primary">
                    {product.tag}
                  </span>
                  <div className="flex items-center gap-1 text-light-primary">
                    <Star
                      className="w-4 h-4 fill-light-primary"
                      aria-hidden="true"
                    />
                    <span className="font-label text-xs font-bold text-light-on-surface tabular-nums">
                      {product.rating.toFixed(1)}
                    </span>
                    <span className="font-body text-xs text-light-on-surface-variant tabular-nums">
                      ({product.reviewCount} reviews)
                    </span>
                  </div>
                </div>

                <h1 className="font-display text-[32px] leading-[38px] md:text-[42px] md:leading-[48px] font-semibold text-light-on-surface">
                  {product.name}
                </h1>
                <p className="font-body text-sm md:text-base leading-relaxed text-light-on-surface-variant text-pretty">
                  {product.description}
                </p>
              </div>

              {/* Price & Size */}
              <div className="flex flex-col gap-4 pt-4 border-t border-light-outline-variant">
                <div className="flex items-baseline gap-3">
                  <span className="font-headline text-[28px] md:text-[34px] font-semibold text-light-on-surface tabular-nums">
                    {formatINR(chosenSize.price)}
                  </span>
                  <span className="font-body text-xs text-light-on-surface-variant">
                    {outOfStock
                      ? 'Out of stock'
                      : `${variantStock} left in stock · Incl. taxes`}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-xs font-bold text-light-on-surface">
                    Select size {chosenSize.sku ? `· SKU ${chosenSize.sku}` : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {product.sizes.map((option, idx) => {
                      const active = idx === selectedSizeIdx;
                      const sizeOut =
                        typeof option.stock === 'number' && option.stock <= 0;
                      return (
                        <button
                          key={option.label}
                          type="button"
                          onClick={() => {
                            setSelectedSizeIdx(idx);
                            setQuantity(1);
                          }}
                          className={`px-4 py-2 rounded-full font-label text-xs font-bold tabular-nums transition-all ${
                            active
                              ? 'glass-button-primary'
                              : 'glass-subtle text-light-on-surface hover:bg-light-surface-container-lowest'
                          } ${sizeOut ? 'opacity-60 line-through' : ''}`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Desktop Quantity & Add to Bag */}
              <div className="hidden md:flex flex-wrap items-center gap-3">
                <div className="glass-subtle inline-flex items-center rounded-full">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-11 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest/70 rounded-l-full transition-colors disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-label text-sm font-bold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.min(10, variantStock), q + 1))
                    }
                    aria-label="Increase quantity"
                    className="w-10 h-11 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest/70 rounded-r-full transition-colors disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddAndCheckout}
                  disabled={outOfStock}
                  className="glass-button-primary flex-1 min-w-[200px] inline-flex items-center justify-center px-6 py-3 rounded-full font-label text-sm font-bold hover:opacity-95 disabled:opacity-50 transition-opacity whitespace-nowrap"
                >
                  {outOfStock ? 'Out of stock' : 'Add to bag & checkout'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlistSync(product.id)}
                  aria-label={
                    saved ? 'Remove from wishlist' : 'Save to wishlist'
                  }
                  className="glass-subtle inline-flex items-center justify-center w-11 h-11 rounded-full text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      saved ? 'fill-light-primary text-light-primary' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Key Botanical Actives */}
              <div className="glass-subtle rounded-2xl p-4 md:p-5 flex flex-col gap-3 md:gap-4">
                <h2 className="font-title text-sm md:text-base font-bold text-light-on-surface">
                  Key Botanical Actives
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {product.actives.map((active) => (
                    <div key={active.name} className="flex flex-col gap-1">
                      <span className="font-label text-xs font-bold text-light-primary">
                        {active.name}
                      </span>
                      <p className="font-body text-xs leading-relaxed text-light-on-surface-variant">
                        {active.benefit}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* How to Use */}
              <div className="flex flex-col gap-1.5">
                <h2 className="font-title text-sm md:text-base font-bold text-light-on-surface">
                  How to use
                </h2>
                <p className="font-body text-sm leading-relaxed text-light-on-surface-variant text-pretty">
                  {product.howToUse}
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <div className="hidden md:block">
        <SiteFooter />
      </div>

      {/* Mobile Floating Glass Buy Dock */}
      <div className="md:hidden fixed bottom-3 inset-x-3 z-30 glass-dock rounded-full px-5 py-2.5 flex items-center gap-4">
        <div className="flex flex-col shrink-0">
          <span className="font-label text-[10px] font-bold text-light-on-surface-variant">
            Total
          </span>
          <span className="font-title text-base font-bold text-light-on-surface tabular-nums">
            {formatINR(chosenSize.price * quantity)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddOnly}
          disabled={outOfStock}
          className="glass-button-primary flex-1 inline-flex items-center justify-center px-5 py-2.5 rounded-full font-label text-sm font-bold disabled:opacity-50"
        >
          {outOfStock ? 'Out of stock' : 'Add to bag'}
        </button>
      </div>
    </div>
  );
}
