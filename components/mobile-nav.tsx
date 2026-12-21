'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Home, LayoutGrid, ShoppingBag, Truck, User } from 'lucide-react';
import {
  selectCartCount,
  selectUnreadNotificationCount,
  useAppDispatch,
  useAppSelector,
} from '@/lib/store/hooks';
import { setWishlistOpen } from '@/lib/store/store-slice';

interface MobileNavProps {
  variant?: 'storefront' | 'orders';
}

export function MobileNav({ variant = 'storefront' }: MobileNavProps) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const cartCount = useAppSelector(selectCartCount);
  const unreadCount = useAppSelector(selectUnreadNotificationCount);

  const isHome = pathname === '/';
  const isOrders = pathname.startsWith('/orders');
  const isCart = pathname.startsWith('/cart');
  const isProfile = pathname.startsWith('/profile');

  const itemClass = (active: boolean) =>
    `relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-full transition-all whitespace-nowrap ${
      active
        ? 'bg-light-primary/14 text-light-primary'
        : 'text-light-on-surface-variant hover:text-light-primary'
    }`;

  if (variant === 'orders') {
    return (
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-3 inset-x-3 z-30 glass-dock rounded-full h-[60px] px-2 flex items-center justify-around"
      >
        <Link href="/" className={itemClass(isHome)}>
          <Home className="w-[18px] h-[18px]" />
          <span className="font-label text-[10px] font-bold">Home</span>
        </Link>
        <Link href="/#catalog" className={itemClass(false)}>
          <LayoutGrid className="w-[18px] h-[18px]" />
          <span className="font-label text-[10px] font-bold">Shop</span>
        </Link>
        <Link href="/orders" className={itemClass(isOrders)}>
          <Truck className="w-[18px] h-[18px]" />
          <span className="font-label text-[10px] font-bold">Orders</span>
        </Link>
        <Link href="/cart" className={itemClass(isCart)}>
          <ShoppingBag className="w-[18px] h-[18px]" />
          <span className="font-label text-[10px] font-bold tabular-nums">
            Bag{cartCount > 0 ? ` ${cartCount}` : ''}
          </span>
        </Link>
        <Link href="/profile" className={itemClass(isProfile)}>
          <div className="relative">
            <User className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-light-error" />
            )}
          </div>
          <span className="font-label text-[10px] font-bold">Profile</span>
        </Link>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-3 inset-x-3 z-30 glass-dock rounded-full h-[60px] px-2 flex items-center justify-around"
    >
      <Link href="/" className={itemClass(isHome)}>
        <Home className={`w-[18px] h-[18px] ${isHome ? 'fill-light-primary/20' : ''}`} />
        <span className="font-label text-[10px] font-bold">Home</span>
      </Link>
      <Link href="/#catalog" className={itemClass(false)}>
        <LayoutGrid className="w-[18px] h-[18px]" />
        <span className="font-label text-[10px] font-bold">Shop</span>
      </Link>
      <button
        type="button"
        onClick={() => dispatch(setWishlistOpen(true))}
        className={itemClass(false)}
      >
        <Heart className="w-[18px] h-[18px]" />
        <span className="font-label text-[10px] font-bold">Saved</span>
      </button>
      <Link href="/cart" className={itemClass(isCart)}>
        <ShoppingBag className="w-[18px] h-[18px]" />
        <span className="font-label text-[10px] font-bold tabular-nums">
          Bag{cartCount > 0 ? ` ${cartCount}` : ''}
        </span>
      </Link>
      <Link href="/profile" className={itemClass(isProfile)}>
        <div className="relative">
          <User className={`w-[18px] h-[18px] ${isProfile ? 'fill-light-primary/20' : ''}`} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-light-error" />
          )}
        </div>
        <span className="font-label text-[10px] font-bold">Profile</span>
      </Link>
    </nav>
  );
}
