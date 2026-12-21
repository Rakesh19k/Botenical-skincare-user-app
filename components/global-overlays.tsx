'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { addToCart, setWishlistOpen } from '@/lib/store/store-slice';
import { useToggleWishlistSync } from '@/lib/use-wishlist-sync';
import { ProductImage } from '@/components/product-image';
import { formatINR } from '@/lib/data';

export function GlobalOverlays() {
  const dispatch = useAppDispatch();
  const toggleWishlistSync = useToggleWishlistSync();
  const toast = useAppSelector((s) => s.skinea.toast);
  const wishlistOpen = useAppSelector((s) => s.skinea.isWishlistOpen);
  const wishlist = useAppSelector((s) => s.skinea.wishlist);
  const products = useAppSelector((s) => s.skinea.products);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <>
      {/* Liquid Glass Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="glass-nav fixed bottom-24 md:bottom-6 right-4 md:right-6 z-50 rounded-full px-5 py-3 flex items-center gap-2.5 max-w-[calc(100vw-2rem)]"
          >
            <CheckCircle2
              className="w-4 h-4 text-success shrink-0"
              aria-hidden="true"
            />
            <span className="font-body text-sm font-bold text-light-on-surface">
              {toast.message}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Wishlist Slide-Over Glass Drawer */}
      <AnimatePresence>
        {wishlistOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Saved wishlist"
          >
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => dispatch(setWishlistOpen(false))}
              aria-label="Close wishlist"
              className="absolute inset-0 bg-black/30 backdrop-blur-[3px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
              className="glass-panel relative w-full max-w-md h-full md:m-3 md:h-[calc(100%-1.5rem)] md:rounded-3xl flex flex-col justify-between overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-light-outline-variant flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-light-primary fill-light-primary/20" />
                  <h2 className="font-display text-2xl font-semibold text-light-on-surface">
                    Saved Wishlist
                  </h2>
                  <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                    ({savedProducts.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch(setWishlistOpen(false))}
                  aria-label="Close wishlist drawer"
                  className="glass-subtle w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5">
                {savedProducts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-12">
                    <div className="glass-subtle w-12 h-12 rounded-full flex items-center justify-center text-light-on-surface-variant">
                      <Heart className="w-5 h-5" />
                    </div>
                    <p className="font-title text-base font-bold text-light-on-surface">
                      Your wishlist is empty
                    </p>
                    <p className="font-body text-sm text-light-on-surface-variant max-w-xs">
                      Save your favourite botanical serums, creams, and mineral
                      SPF for later.
                    </p>
                    <Link
                      href="/#catalog"
                      onClick={() => dispatch(setWishlistOpen(false))}
                      className="glass-button-primary mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-full font-label text-sm font-bold hover:opacity-95 transition-opacity"
                    >
                      Explore bestsellers
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {savedProducts.map((product) => (
                      <div
                        key={product.id}
                        className="glass-subtle rounded-2xl p-3 flex items-center justify-between gap-3"
                      >
                        <Link
                          href={`/product/${product.slug}`}
                          onClick={() => dispatch(setWishlistOpen(false))}
                          className="flex items-center gap-3 min-w-0 flex-1"
                        >
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-light-surface-container-low border border-light-outline-variant shrink-0">
                            <ProductImage
                              src={product.image}
                              alt={product.name}
                              sizes="56px"
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-title text-sm font-bold text-light-on-surface truncate">
                              {product.name}
                            </h3>
                            <p className="font-body text-xs text-light-on-surface-variant">
                              {product.defaultSize} ·{' '}
                              <span className="tabular-nums">
                                {formatINR(product.defaultPrice)}
                              </span>
                            </p>
                          </div>
                        </Link>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!product.inStock || product.stock <= 0}
                            onClick={() => dispatch(addToCart({ product }))}
                            className="glass-button-primary inline-flex items-center gap-1 px-3 py-2 rounded-full font-label text-xs font-bold hover:opacity-95 disabled:opacity-50 transition-opacity whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{product.inStock && product.stock > 0 ? 'Add' : 'Out'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlistSync(product.id)}
                            aria-label={`Remove ${product.name} from wishlist`}
                            className="glass-subtle w-8 h-8 rounded-full text-light-on-surface-variant hover:text-light-error flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-6 py-4 border-t border-light-outline-variant flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => dispatch(setWishlistOpen(false))}
                  className="font-label text-sm font-bold text-light-on-surface-variant hover:text-light-on-surface"
                >
                  Continue shopping
                </button>
                <Link
                  href="/cart"
                  onClick={() => dispatch(setWishlistOpen(false))}
                  className="glass-button-primary inline-flex items-center justify-center px-5 py-2.5 rounded-full font-label text-sm font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  Go to bag
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
