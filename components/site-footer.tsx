import Link from 'next/link';
import { BrandLogo } from '@/components/brand-logo';

export function SiteFooter() {
  return (
    <footer className="px-3 md:px-6 pb-24 md:pb-8 pt-4">
      <div className="max-w-[1264px] mx-auto glass-panel-soft rounded-2xl px-5 md:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <BrandLogo size="sm" />
          <span className="font-body text-xs text-light-on-surface-variant">
            Botanical Skincare · Dermatologist Tested
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 md:gap-6">
          <Link
            href="/profile"
            className="font-body text-xs text-light-on-surface-variant hover:text-light-on-surface transition-colors whitespace-nowrap"
          >
            Profile
          </Link>
          <Link
            href="/orders"
            className="font-body text-xs text-light-on-surface-variant hover:text-light-on-surface transition-colors whitespace-nowrap"
          >
            Order Support
          </Link>
          <Link
            href="/#catalog"
            className="font-body text-xs text-light-on-surface-variant hover:text-light-on-surface transition-colors whitespace-nowrap"
          >
            Shipping &amp; Returns
          </Link>
        </div>
      </div>
    </footer>
  );
}
