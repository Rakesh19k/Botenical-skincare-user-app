'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Droplets,
  Flower2,
  Heart,
  Leaf,
  Loader2,
  Sun,
  Truck,
} from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileNav } from '@/components/mobile-nav';
import { ProductImage } from '@/components/product-image';
import {
  fetchProductsPage,
  getProductsCursor,
  PRODUCTS_PAGE_SIZE,
  setProductsCursor,
} from '@/lib/firebase-service';
import {
  selectActiveOrder,
  useAppDispatch,
  useAppSelector,
} from '@/lib/store/hooks';
import {
  addToCart,
  appendProductsPage,
  setCatalogLoadingMore,
  setSearchQuery,
  showToast,
} from '@/lib/store/store-slice';
import { useToggleWishlistSync } from '@/lib/use-wishlist-sync';
import { formatINR } from '@/lib/data';

const CATEGORY_ICONS = {
  droplets: Droplets,
  flower: Flower2,
  leaf: Leaf,
  sun: Sun,
};

export function StorefrontClient() {
  const dispatch = useAppDispatch();
  const toggleWishlistSync = useToggleWishlistSync();

  const categories = useAppSelector((s) => s.skinea.categories);
  const products = useAppSelector((s) => s.skinea.products);
  const catalogLoading = useAppSelector((s) => s.skinea.catalogLoading);
  const catalogLoadingMore = useAppSelector((s) => s.skinea.catalogLoadingMore);
  const catalogHasMore = useAppSelector((s) => s.skinea.catalogHasMore);
  const catalogError = useAppSelector((s) => s.skinea.catalogError);
  const wishlist = useAppSelector((s) => s.skinea.wishlist);
  const searchQuery = useAppSelector((s) => s.skinea.searchQuery);
  const activeOrder = useAppSelector(selectActiveOrder);
  const orderTracking = useAppSelector((s) => s.skinea.orderTracking);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isFetchingMoreRef = useRef(false);

  const loadMoreProducts = useCallback(async () => {
    if (isFetchingMoreRef.current || !catalogHasMore || catalogLoading) return;
    const cursor = getProductsCursor();
    if (!cursor) return;
    isFetchingMoreRef.current = true;
    dispatch(setCatalogLoadingMore(true));
    try {
      const page = await fetchProductsPage(PRODUCTS_PAGE_SIZE, cursor);
      setProductsCursor(page.lastDoc);
      dispatch(
        appendProductsPage({ items: page.items, hasMore: page.hasMore })
      );
    } catch {
      dispatch(setCatalogLoadingMore(false));
      dispatch(showToast('Could not load more products. Please try again.'));
    } finally {
      isFetchingMoreRef.current = false;
    }
  }, [catalogHasMore, catalogLoading, dispatch]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !catalogHasMore || catalogLoading || catalogLoadingMore) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMoreProducts();
        }
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [catalogHasMore, catalogLoading, catalogLoadingMore, loadMoreProducts]);

  const filterOptions = useMemo(
    () => [
      { value: 'all', label: 'All' },
      ...categories.map((c) => ({ value: c.id, label: c.title })),
    ],
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch =
        selectedCategory === 'all' ||
        p.category === selectedCategory ||
        p.categoryId === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.actives.some((a) => a.name.toLowerCase().includes(q))
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const handleCategoryPick = (cat: string) => {
    setSelectedCategory(cat);
    const el = document.getElementById('catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const subtitleText = useMemo(() => {
    if (catalogLoading) return 'Loading live botanical catalog...';
    const count = filteredProducts.length;
    const moreSuffix = catalogHasMore ? ' · scroll for more' : '';
    if (searchQuery.trim()) {
      return `Showing ${count} ${count === 1 ? 'result' : 'results'} for "${searchQuery.trim()}"${moreSuffix}`;
    }
    if (selectedCategory === 'all') {
      return catalogHasMore
        ? `Showing ${count} daily essentials · scroll for more`
        : `Showing all ${count} daily essentials`;
    }
    return `Showing ${count} ${count === 1 ? 'product' : 'products'} in ${selectedCategory}${moreSuffix}`;
  }, [catalogLoading, catalogHasMore, filteredProducts.length, selectedCategory, searchQuery]);

  const activeTracking = activeOrder ? orderTracking[activeOrder.id] : undefined;
  const activeOrderStatus = activeTracking?.currentStatus ?? activeOrder?.status;
  const activeOrderEta = activeTracking?.etaText ?? activeOrder?.etaText;

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
      <SiteHeader showSearch />

      <main className="flex-1">
        <div className="max-w-[1264px] mx-auto px-3.5 md:px-6 py-4 md:py-7 flex flex-col gap-8 md:gap-12">
          {/* Liquid Glass Hero Section */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 items-center rounded-3xl p-5 md:p-8"
          >
            <div className="lg:col-span-6 flex flex-col gap-4 md:gap-6">
              <div className="flex flex-col gap-2.5">
                <span className="font-label text-xs font-bold text-light-primary uppercase tracking-[0.12em]">
                  Botanical Skincare
                </span>
                <h1 className="font-display text-[34px] leading-[40px] md:text-[50px] md:leading-[56px] font-semibold tracking-[-0.02em] text-light-on-surface text-balance">
                  Good skin isn&apos;t a dream. It&apos;s a routine.
                </h1>
                <p className="font-body text-sm md:text-base leading-relaxed text-light-on-surface-variant max-w-prose text-pretty">
                  Thoughtfully formulated botanical actives for daily barrier
                  repair, calm hydration, and lasting clarity—crafted without
                  synthetic fragrance.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 md:gap-4">
                <a
                  href="#catalog"
                  className="glass-button-primary w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full font-label text-sm font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  Shop bestsellers
                </a>
                <a
                  href="#categories"
                  className="glass-subtle hidden sm:inline-flex items-center justify-center px-6 py-3 rounded-full text-light-on-surface font-label text-sm font-bold hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
                >
                  Explore categories
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl md:rounded-3xl overflow-hidden bg-light-surface-container border border-light-outline-variant aspect-[4/3] shadow-lg">
                <ProductImage
                  src="/images/hero_botanical_serum.jpg"
                  alt="VERDÉA botanical dropper serum on travertine stone with olive leaves"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                  className="object-cover"
                />
              </div>
            </div>
          </motion.section>

          {/* Shop by Category */}
          <section id="categories" className="flex flex-col gap-4 md:gap-6 scroll-mt-24">
            <div className="flex items-baseline justify-between gap-4 px-1">
              <h2 className="font-headline text-[26px] leading-[32px] md:text-[34px] md:leading-[40px] font-semibold text-light-on-surface">
                Shop by category
              </h2>
              <button
                type="button"
                onClick={() => handleCategoryPick('all')}
                className="font-label text-sm font-bold text-light-primary hover:underline whitespace-nowrap"
              >
                View all
              </button>
            </div>

            {/* Desktop Liquid Glass Category Cards */}
            {categories.length > 0 ? (
              <div className="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
                {categories.map((category) => {
                  const Icon = CATEGORY_ICONS[category.icon];
                  const isActive = selectedCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => handleCategoryPick(category.id)}
                      className={`glass-card h-full text-left rounded-2xl p-6 flex flex-col justify-between gap-2 hover:-translate-y-0.5 ${
                        isActive ? 'ring-2 ring-light-primary bg-light-secondary-container/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-title text-xl font-bold text-light-on-surface">
                          {category.title}
                        </h3>
                        <div className="glass-subtle w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                          <Icon
                            className="w-4 h-4 text-light-primary"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                      <p className="font-body text-sm text-light-on-surface-variant">
                        {category.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : catalogLoading ? (
              <div className="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-5">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="glass-subtle h-28 rounded-2xl animate-pulse"
                  />
                ))}
              </div>
            ) : null}

            {/* Mobile Scrollable Filter Row */}
            <div className="flex md:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {filterOptions.map((opt) => {
                const active = selectedCategory === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedCategory(opt.value)}
                    className={`shrink-0 px-4 py-2 rounded-full font-label text-xs font-bold transition-all whitespace-nowrap ${
                      active
                        ? 'glass-button-primary'
                        : 'glass-subtle text-light-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bestsellers Catalog */}
          <section id="catalog" className="flex flex-col gap-4 md:gap-6 scroll-mt-24">
            <div className="flex flex-wrap items-center justify-between gap-4 px-1">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[26px] leading-[32px] md:text-[34px] md:leading-[40px] font-semibold text-light-on-surface">
                  Bestsellers
                </h2>
                <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                  {subtitleText}
                </p>
              </div>

              {/* Desktop Filter Controls */}
              <div className="hidden md:flex flex-wrap items-center gap-1.5 glass-subtle rounded-full p-1">
                {filterOptions.map((opt) => {
                  const active = selectedCategory === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedCategory(opt.value)}
                      className={`px-4 py-1.5 rounded-full font-label text-xs font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'glass-button-primary'
                          : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest/70'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {catalogError && (
              <div className="glass-panel rounded-2xl p-6 text-center text-sm text-light-error">
                Unable to reach catalog: {catalogError}
              </div>
            )}

            {catalogLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="glass-subtle rounded-2xl h-80 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="glass-panel rounded-3xl p-10 text-center flex flex-col items-center gap-3">
                <Leaf className="w-6 h-6 text-light-primary opacity-75" />
                <p className="font-title text-base font-bold text-light-on-surface">
                  {products.length === 0
                    ? 'No products published yet'
                    : 'No botanical essentials match your search'}
                </p>
                <p className="font-body text-sm text-light-on-surface-variant">
                  {products.length === 0
                    ? 'Products added in the Admin Operations Console appear here automatically.'
                    : 'Try clearing your search or choosing a different category.'}
                </p>
                {products.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
                    {catalogHasMore && (
                      <button
                        type="button"
                        onClick={() => void loadMoreProducts()}
                        disabled={catalogLoadingMore}
                        className="glass-button-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-label text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity"
                      >
                        {catalogLoadingMore && (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        )}
                        <span>
                          {catalogLoadingMore ? 'Loading more...' : 'Load more products'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        dispatch(setSearchQuery(''));
                      }}
                      className="glass-subtle px-5 py-2.5 rounded-full font-label text-sm font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
                    >
                      Show all loaded
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 items-stretch">
                {filteredProducts.map((product) => {
                  const saved = wishlist.includes(product.id);
                  const outOfStock = !product.inStock || product.stock <= 0;
                  return (
                    <article
                      key={product.id}
                      className="glass-card group h-full rounded-2xl p-2.5 md:p-4 flex flex-col justify-between gap-3 md:gap-4 hover:-translate-y-0.5"
                    >
                      <div className="flex flex-col gap-2.5">
                        <div className="relative aspect-square w-full rounded-xl bg-light-surface-container-low overflow-hidden border border-light-outline-variant/40">
                          <Link
                            href={`/product/${product.slug}`}
                            className="block w-full h-full"
                          >
                            <ProductImage
                              src={product.image}
                              alt={product.name}
                              sizes="(max-width: 768px) 50vw, 25vw"
                              className={`object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                                outOfStock ? 'opacity-60 grayscale-[30%]' : ''
                              }`}
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleWishlistSync(product.id)}
                            aria-label={
                              saved
                                ? `Remove ${product.name} from wishlist`
                                : `Save ${product.name} to wishlist`
                            }
                            className="glass-nav absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface hover:text-light-primary transition-colors"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                saved
                                  ? 'fill-light-primary text-light-primary'
                                  : ''
                              }`}
                            />
                          </button>
                          {outOfStock && (
                            <span className="glass-nav absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full font-label text-[10px] font-bold text-light-error">
                              Out of stock
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <div className="hidden md:flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-label font-bold uppercase tracking-wide ${
                                product.tagFeatured
                                  ? 'text-light-primary'
                                  : 'text-light-on-surface-variant'
                              }`}
                            >
                              {product.tag}
                            </span>
                            <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                              {product.defaultSize}
                            </span>
                          </div>
                          <Link
                            href={`/product/${product.slug}`}
                            className="font-title text-sm md:text-lg font-bold text-light-on-surface hover:text-light-primary transition-colors leading-snug"
                          >
                            {product.name}
                          </Link>
                          <p className="md:hidden font-body text-xs text-light-on-surface-variant">
                            {product.mobileSummary}
                          </p>
                          <p className="hidden md:block font-body text-xs leading-relaxed text-light-on-surface-variant text-pretty">
                            {product.shortDescription}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                        <span className="font-title text-base md:text-xl font-bold text-light-on-surface tabular-nums">
                          {formatINR(product.defaultPrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => dispatch(addToCart({ product }))}
                          disabled={outOfStock}
                          className="glass-button-primary w-full sm:w-auto inline-flex items-center justify-center px-3 md:px-4 py-2 rounded-full font-label text-xs font-bold hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity whitespace-nowrap"
                        >
                          {outOfStock ? 'Out of stock' : 'Add to bag'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Server-side Infinite Scroll Loader & Sentinel */}
            {!catalogLoading && (catalogHasMore || catalogLoadingMore) && (
              <div className="flex flex-col items-center gap-4 pt-2">
                {catalogLoadingMore ? (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5 w-full">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={`more-skel-${idx}`}
                          className="glass-subtle rounded-2xl h-72 md:h-80 animate-pulse"
                        />
                      ))}
                    </div>
                    <div
                      role="status"
                      aria-live="polite"
                      className="glass-subtle inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full font-label text-xs md:text-sm font-bold text-light-on-surface"
                    >
                      <Loader2
                        className="w-4 h-4 text-light-primary animate-spin"
                        aria-hidden="true"
                      />
                      <span>Loading more essentials...</span>
                    </div>
                  </>
                ) : (
                  <div
                    ref={sentinelRef}
                    className="w-full flex flex-col items-center justify-center py-3"
                  >
                    <button
                      type="button"
                      onClick={() => void loadMoreProducts()}
                      className="glass-subtle inline-flex items-center gap-2 px-6 py-2.5 rounded-full font-label text-xs md:text-sm font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
                    >
                      <span>Load more products</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {!catalogLoading &&
              !catalogHasMore &&
              products.length > PRODUCTS_PAGE_SIZE &&
              filteredProducts.length > 0 && (
                <p className="text-center font-body text-xs text-light-on-surface-variant pt-2">
                  You&apos;ve viewed all {products.length} botanical essentials
                </p>
              )}
          </section>

          {/* Active Order Glass Strip (Signed-in live tracking) */}
          {activeOrder && (
            <section
              id="active-order"
              className="glass-panel rounded-2xl p-4 md:p-6 flex flex-wrap items-center justify-between gap-4 md:gap-6"
            >
              <div className="flex items-center gap-3 md:gap-4 min-w-0">
                <div className="hidden sm:flex w-12 h-12 rounded-full bg-success-container text-on-success-container items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs md:text-sm font-medium text-light-on-surface tabular-nums">
                      Order #{activeOrder.id}
                    </span>
                    <span className="hidden sm:inline text-light-on-surface-variant" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-label text-xs font-bold text-on-success-container">
                      {activeOrderStatus}
                    </span>
                  </div>
                  <p className="font-body text-xs md:text-sm text-light-on-surface-variant truncate">
                    {activeOrder.items.map((i) => i.name).join(' + ')} ·{' '}
                    {activeOrderEta}
                  </p>
                </div>
              </div>
              <Link
                href={`/orders?order=${activeOrder.id}`}
                className="glass-subtle inline-flex items-center justify-center px-4 py-2 md:py-2.5 rounded-full text-light-on-surface font-label text-xs md:text-sm font-bold hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap shrink-0"
              >
                <span className="sm:hidden">Track</span>
                <span className="hidden sm:inline">Track order</span>
              </Link>
            </section>
          )}
        </div>
      </main>

      <div className="hidden md:block">
        <SiteFooter />
      </div>
      <MobileNav variant="storefront" />
    </div>
  );
}
