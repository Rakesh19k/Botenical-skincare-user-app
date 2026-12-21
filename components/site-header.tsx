'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Heart, Search, ShoppingBag, User, X } from 'lucide-react';
import {
  selectCartCount,
  selectUnreadNotificationCount,
  useAppDispatch,
  useAppSelector,
} from '@/lib/store/hooks';
import { setSearchQuery, setWishlistOpen } from '@/lib/store/store-slice';
import { ProductImage } from '@/components/product-image';
import { BrandLogo } from '@/components/brand-logo';

interface SiteHeaderProps {
  showSearch?: boolean;
}

export function SiteHeader({ showSearch = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();

  const cartCount = useAppSelector(selectCartCount);
  const unreadCount = useAppSelector(selectUnreadNotificationCount);
  const wishlist = useAppSelector((s) => s.skinea.wishlist);
  const user = useAppSelector((s) => s.skinea.user);
  const searchQuery = useAppSelector((s) => s.skinea.searchQuery);

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const isProfile = pathname.startsWith('/profile');

  const handleSearchChange = (val: string) => {
    dispatch(setSearchQuery(val));
    if (pathname !== '/' && val.trim().length > 0) {
      router.push('/#catalog');
    }
  };

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 pt-2.5 md:pt-3.5 px-3 md:px-6 pointer-events-none">
        <div className="max-w-[1264px] mx-auto pointer-events-auto">
          <div className="glass-nav rounded-2xl md:rounded-full px-3.5 md:px-6 h-14 md:h-[68px] flex items-center justify-between gap-3 md:gap-5">
            {/* Brand Mark */}
            <Link href="/" className="shrink-0" aria-label="VERDÉA home">
              <BrandLogo size="md" />
            </Link>

            {/* Search & User Actions */}
            <div className="flex items-center gap-2 md:gap-2.5 shrink-0">
              {showSearch && (
                <div className="hidden lg:block w-56 xl:w-64">
                  <label className="relative flex items-center">
                    <span className="sr-only">Search skincare</span>
                    <Search
                      className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="desktop-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Search serums, SPF..."
                      className="glass-input w-full rounded-full pl-10 pr-4 py-2 font-body text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary outline-none transition-colors"
                    />
                  </label>
                </div>
              )}

              {/* Mobile Search Toggle */}
              {showSearch && (
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((v) => !v)}
                  aria-label="Search products"
                  className="lg:hidden glass-subtle inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
                >
                  {mobileSearchOpen ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </button>
              )}

              {/* Saved Wishlist Button (Desktop & Tablet) */}
              <button
                type="button"
                onClick={() => dispatch(setWishlistOpen(true))}
                aria-label={`Saved wishlist (${wishlist.length})`}
                className="hidden sm:inline-flex glass-subtle relative items-center justify-center w-10 h-10 rounded-full text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlist.length > 0 ? 'fill-light-primary text-light-primary' : ''
                  }`}
                />
                {wishlist.length > 0 && (
                  <span className="sr-only">{wishlist.length} saved items</span>
                )}
              </button>

              {/* Shopping Bag Pill Button */}
              <Link
                href="/cart"
                aria-label={`Shopping bag with ${cartCount} items`}
                className="glass-button-primary inline-flex items-center justify-center gap-1.5 px-3 md:px-4 h-9 md:h-10 rounded-full hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-xs font-bold tabular-nums">
                  {cartCount}
                </span>
              </Link>

              {/* User Profile Avatar / Sign In */}
              <Link
                href={user.isSignedIn ? '/profile' : '/login'}
                aria-label={user.isSignedIn ? `${user.name} profile` : 'Sign in'}
                className="relative w-9 h-9 md:w-10 md:h-10 rounded-full overflow-visible shrink-0 transition-transform hover:scale-[1.03]"
              >
                {user.isSignedIn && user.avatar ? (
                  <div
                    className={`relative w-full h-full rounded-full overflow-hidden border-2 transition-colors ${
                      isProfile
                        ? 'border-light-primary'
                        : 'border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    <ProductImage
                      src={user.avatar}
                      alt={user.name}
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div
                    className={`glass-subtle w-full h-full rounded-full flex items-center justify-center text-light-on-surface border transition-colors ${
                      isProfile
                        ? 'border-light-primary text-light-primary'
                        : 'border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    <User className="w-4 h-4" />
                  </div>
                )}
                {user.isSignedIn && unreadCount > 0 && (
                  <span
                    aria-label={`${unreadCount} unread notifications`}
                    className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-light-error border-2 border-light-surface"
                  />
                )}
              </Link>
            </div>
          </div>

          {/* Expandable Mobile Search Bar */}
          {showSearch && mobileSearchOpen && (
            <div className="lg:hidden mt-2 glass-nav rounded-2xl px-3.5 py-2.5">
              <label className="relative flex items-center">
                <span className="sr-only">Search skincare</span>
                <Search
                  className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search serums, SPF, cleansers..."
                  className="glass-input w-full rounded-full pl-10 pr-4 py-2 font-body text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary outline-none"
                />
              </label>
            </div>
          )}
        </div>
      </header>
      <div aria-hidden="true" className="h-[66px] md:h-[82px] shrink-0" />
    </>
  );
}
