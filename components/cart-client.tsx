'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Lock,
  LogIn,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { ProductImage } from '@/components/product-image';
import { BrandLogo } from '@/components/brand-logo';
import { auth, googleProvider } from '@/lib/firebase';
import {
  createAddress,
  createOrderBundle,
  ensureUserDocument,
} from '@/lib/firebase-service';
import {
  selectCartCount,
  selectCartSubtotal,
  useAppDispatch,
  useAppSelector,
} from '@/lib/store/hooks';
import {
  clearCart,
  removeFromCart,
  setAddresses,
  setAuthenticatedUser,
  setNotificationPrefs,
  setSkinProfileState,
  setThemeSilent,
  setWishlist,
  showToast,
  updateCartQty,
} from '@/lib/store/store-slice';
import {
  calculateShippingINR,
  formatINR,
  type PaymentMethodType,
  type SavedAddress,
} from '@/lib/data';

export function CartClient() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const cart = useAppSelector((s) => s.skinea.cart);
  const cartCount = useAppSelector(selectCartCount);
  const cartSubtotal = useAppSelector(selectCartSubtotal);
  const promoCodes = useAppSelector((s) => s.skinea.promoCodes);
  const addresses = useAppSelector((s) => s.skinea.addresses);
  const products = useAppSelector((s) => s.skinea.products);
  const user = useAppSelector((s) => s.skinea.user);
  const authUid = useAppSelector((s) => s.skinea.authUid);
  const authReady = useAppSelector((s) => s.skinea.authReady);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('upi');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const chosenAddress: SavedAddress | undefined =
    addresses.find((a) => a.id === selectedAddressId) ??
    addresses.find((a) => a.isDefault) ??
    addresses[0];

  const promoDef = appliedPromo
    ? promoCodes.find((p) => p.code.toUpperCase() === appliedPromo.toUpperCase())
    : undefined;
  const promoActiveAndEligible = Boolean(
    promoDef && promoDef.active && cartSubtotal >= promoDef.minOrderAmount
  );
  const discount =
    promoDef && promoActiveAndEligible
      ? Math.round(cartSubtotal * (promoDef.discountPercent / 100))
      : 0;
  const shipping = calculateShippingINR(cartSubtotal);
  const total = Math.max(0, cartSubtotal - discount + shipping);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Enter a promo code to apply.');
      return;
    }
    const found = promoCodes.find((p) => p.code.toUpperCase() === code);
    if (!found || !found.active) {
      setPromoError('Promo code is invalid or no longer active.');
      return;
    }
    if (cartSubtotal < found.minOrderAmount) {
      setPromoError(
        `Add ${formatINR(found.minOrderAmount - cartSubtotal)} more to use ${found.code} (min ${formatINR(found.minOrderAmount)}).`
      );
      return;
    }
    setAppliedPromo(found.code);
    setPromoError(null);
    setPromoInput('');
    dispatch(showToast(`Code ${found.code} applied`));
  };

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setCheckoutError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserDocument(cred.user);
      dispatch(
        setAuthenticatedUser({
          uid: profile.uid,
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          avatar: profile.avatar,
          role: profile.role,
          isActive: profile.isActive,
          memberSince: profile.memberSince,
          savedPaymentMethods: profile.savedPaymentMethods,
          addressLine: '',
          cityStatePin: '',
          upiId: profile.savedPaymentMethods.defaultUpiId,
          cardLast4: profile.savedPaymentMethods.savedCardLast4,
          isSignedIn: true,
        })
      );
      dispatch(setNotificationPrefs(profile.notificationPrefs));
      dispatch(setSkinProfileState(profile.skinProfile));
      dispatch(setWishlist(profile.wishlistProductIds));
      dispatch(setThemeSilent(profile.themePreference));
      dispatch(showToast(`Signed in as ${profile.name}`));
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setCheckoutError(
          `This domain (${host}) is not authorized in Firebase Auth. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setCheckoutError('Google sign-in was cancelled or failed. Please try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleOpenAddAddress = () => {
    setAddrLabel(addresses.length === 0 ? 'Home' : 'Office');
    setAddrName(user.name !== 'Guest' ? user.name : '');
    setAddrPhone(user.phone);
    setAddrLine('');
    setAddrCity('');
    setIsAddingAddress(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUid || isSavingAddress) return;
    if (!addrLine.trim() || !addrCity.trim() || !addrName.trim()) return;
    setIsSavingAddress(true);
    setCheckoutError(null);
    try {
      const created = await createAddress(
        authUid,
        {
          label: addrLabel.trim() || 'Home',
          recipientName: addrName.trim(),
          phone: addrPhone.trim(),
          addressLine: addrLine.trim(),
          cityStatePin: addrCity.trim(),
          isDefault: addresses.length === 0,
        },
        addresses
      );
      const next = created.isDefault
        ? [created, ...addresses.map((a) => ({ ...a, isDefault: false }))]
        : [...addresses, created];
      dispatch(setAddresses(next));
      setSelectedAddressId(created.id);
      setIsAddingAddress(false);
      dispatch(showToast('Delivery address saved'));
    } catch {
      setCheckoutError('Could not save your address. Please try again.');
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handlePay = async () => {
    if (cart.length === 0 || isProcessing) return;
    setCheckoutError(null);

    if (!user.isSignedIn || !authUid) {
      setCheckoutError('Please sign in with Google to place your order.');
      return;
    }

    if (!chosenAddress) {
      handleOpenAddAddress();
      dispatch(showToast('Add a delivery address to continue'));
      return;
    }

    // Check live product stock before placing order
    for (const item of cart) {
      const liveProd = products.find((p) => p.id === item.productId);
      if (liveProd) {
        const sizeOpt = liveProd.sizes.find((s) => s.label === item.size);
        const variantStock =
          typeof sizeOpt?.stock === 'number' ? sizeOpt.stock : liveProd.stock;
        if (!liveProd.inStock || liveProd.stock <= 0 || variantStock <= 0) {
          setCheckoutError(
            `${item.name} (${item.size}) is currently out of stock. Please remove it from your bag.`
          );
          return;
        }
      }
    }

    setIsProcessing(true);
    try {
      const result = await createOrderBundle({
        uid: authUid,
        items: cart,
        address: chosenAddress,
        paymentMethod,
        upiId: user.upiId,
        cardLast4: user.cardLast4,
        promoCode: promoActiveAndEligible && promoDef ? promoDef.code : null,
        discount,
      });
      dispatch(clearCart());
      dispatch(showToast(`Order #${result.order.id} placed`));
      router.push(`/orders?order=${result.order.id}`);
    } catch {
      setCheckoutError(
        'Unable to confirm your order right now. Please check your connection and try again.'
      );
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-8">
      {/* Floating Glass Task-Flow Header */}
      <header className="fixed top-0 inset-x-0 z-40 pt-2.5 md:pt-3.5 px-3 md:px-6 pointer-events-none">
        <div className="max-w-[1264px] mx-auto pointer-events-auto">
          <div className="glass-nav rounded-2xl md:rounded-full h-14 md:h-[68px] px-4 md:px-6 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-sm font-bold text-light-on-surface-variant hover:text-light-on-surface transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Back to shop</span>
            </Link>

            <Link
              href="/"
              className="whitespace-nowrap"
              aria-label="VERDÉA home"
            >
              <span className="md:hidden font-title text-base tracking-normal font-bold text-light-on-surface">
                Your Bag ({cartCount})
              </span>
              <span className="hidden md:inline-flex">
                <BrandLogo size="md" />
              </span>
            </Link>

            <div className="flex items-center gap-1.5 text-light-primary whitespace-nowrap">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline font-label text-xs font-bold">
                Secure checkout
              </span>
            </div>
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="h-[66px] md:h-[82px] shrink-0" />

      {/* Main Checkout Workspace */}
      <main className="flex-1">
        <div className="max-w-[1264px] mx-auto px-3.5 md:px-6 py-5 md:py-8 flex flex-col gap-6 md:gap-8">
          <div className="hidden md:flex flex-col gap-1 px-1">
            <h1 className="font-display text-[40px] leading-[46px] font-semibold text-light-on-surface">
              Your bag &amp; payment
            </h1>
            <p className="font-body text-sm text-light-on-surface-variant">
              {cartCount} {cartCount === 1 ? 'botanical essential' : 'botanical essentials'} ready for dispatch
            </p>
          </div>

          {cart.length === 0 ? (
            <section className="glass-panel rounded-3xl p-10 md:p-16 text-center flex flex-col items-center gap-4">
              <div className="glass-subtle w-14 h-14 rounded-full flex items-center justify-center text-light-primary">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h2 className="font-display text-3xl font-semibold text-light-on-surface">
                Your bag is empty
              </h2>
              <p className="font-body text-sm text-light-on-surface-variant max-w-sm">
                Explore our dermatologist-tested botanical essentials to build
                your daily routine.
              </p>
              <Link
                href="/"
                className="glass-button-primary mt-2 inline-flex items-center justify-center px-6 py-3 rounded-full font-label text-sm font-bold hover:opacity-95 transition-opacity"
              >
                Shop bestsellers
              </Link>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-7 items-start">
              {/* Left Column */}
              <div className="lg:col-span-7 flex flex-col gap-4 md:gap-6">
                {/* Bag Items */}
                <section className="glass-panel rounded-3xl p-4 md:p-6 flex flex-col gap-3 md:gap-4">
                  <h2 className="hidden md:block font-title text-xl font-bold text-light-on-surface">
                    Items in bag
                  </h2>

                  <div className="flex flex-col divide-y divide-light-outline-variant">
                    {cart.map((item) => {
                      const liveProd = products.find((p) => p.id === item.productId);
                      const sizeOpt = liveProd?.sizes.find((s) => s.label === item.size);
                      const variantStock =
                        typeof sizeOpt?.stock === 'number'
                          ? sizeOpt.stock
                          : liveProd?.stock;
                      const outOfStock = liveProd
                        ? !liveProd.inStock || liveProd.stock <= 0 || (variantStock ?? 0) <= 0
                        : false;

                      return (
                        <div
                          key={`${item.productId}-${item.size}`}
                          className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 md:gap-4"
                        >
                          <div className="flex items-center gap-3 md:gap-4 min-w-0">
                            <Link
                              href={`/product/${item.slug}`}
                              className="relative w-14 h-14 md:w-16 md:h-16 rounded-2xl overflow-hidden bg-light-surface-container-low border border-light-outline-variant shrink-0"
                            >
                              <ProductImage
                                src={item.image}
                                alt={item.name}
                                sizes="64px"
                              />
                            </Link>
                            <div className="flex flex-col gap-1 min-w-0">
                              <Link
                                href={`/product/${item.slug}`}
                                className="font-title text-sm md:text-base font-bold text-light-on-surface hover:text-light-primary transition-colors truncate"
                              >
                                {item.name}
                              </Link>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-body text-xs text-light-on-surface-variant">
                                  {item.size} · Qty {item.quantity}
                                </span>
                                {outOfStock && (
                                  <span className="font-label text-[10px] font-bold text-light-on-error-container bg-light-error-container px-2 py-0.5 rounded-full">
                                    Out of stock
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 pt-0.5">
                                <div className="glass-subtle inline-flex items-center rounded-full">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      dispatch(
                                        updateCartQty({
                                          productId: item.productId,
                                          size: item.size,
                                          delta: -1,
                                        })
                                      )
                                    }
                                    aria-label={`Decrease quantity of ${item.name}`}
                                    className="w-7 h-7 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest/70 rounded-l-full"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-6 text-center font-label text-xs font-bold tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      dispatch(
                                        updateCartQty({
                                          productId: item.productId,
                                          size: item.size,
                                          delta: 1,
                                        })
                                      )
                                    }
                                    aria-label={`Increase quantity of ${item.name}`}
                                    className="w-7 h-7 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest/70 rounded-r-full"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    dispatch(
                                      removeFromCart({
                                        productId: item.productId,
                                        size: item.size,
                                      })
                                    )
                                  }
                                  aria-label={`Remove ${item.name}`}
                                  className="p-1.5 text-light-on-surface-variant hover:text-light-error transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>

                          <span className="font-title text-sm md:text-base font-bold text-light-on-surface tabular-nums shrink-0">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Delivery Address */}
                <section className="glass-panel rounded-3xl p-4 md:p-6 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-title text-sm md:text-xl font-bold text-light-on-surface">
                      Delivery address
                    </h2>
                    {user.isSignedIn && !isAddingAddress && (
                      <button
                        type="button"
                        onClick={handleOpenAddAddress}
                        className="inline-flex items-center gap-1 font-label text-xs font-bold text-light-primary hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add new
                      </button>
                    )}
                  </div>

                  {!authReady ? (
                    <p className="font-body text-xs text-light-on-surface-variant">
                      Checking your account...
                    </p>
                  ) : !user.isSignedIn ? (
                    <div className="glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-title text-sm font-bold text-light-on-surface">
                          Sign in to continue checkout
                        </span>
                        <span className="font-body text-xs text-light-on-surface-variant">
                          Your saved addresses and live order tracking sync with your Google account.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isSigningIn}
                        className="glass-button-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-label text-xs font-bold whitespace-nowrap disabled:opacity-60"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                      </button>
                    </div>
                  ) : isAddingAddress ? (
                    <form
                      onSubmit={handleSaveAddress}
                      className="flex flex-col gap-3 pt-1"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs font-bold text-light-on-surface">
                            Label
                          </span>
                          <input
                            type="text"
                            required
                            value={addrLabel}
                            onChange={(e) => setAddrLabel(e.target.value)}
                            placeholder="Home, Office..."
                            className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface focus:border-light-primary outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs font-bold text-light-on-surface">
                            Full name
                          </span>
                          <input
                            type="text"
                            required
                            value={addrName}
                            onChange={(e) => setAddrName(e.target.value)}
                            className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface focus:border-light-primary outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs font-bold text-light-on-surface">
                            Phone number
                          </span>
                          <input
                            type="tel"
                            required
                            value={addrPhone}
                            onChange={(e) => setAddrPhone(e.target.value)}
                            className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface focus:border-light-primary outline-none"
                          />
                        </label>
                      </div>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-xs font-bold text-light-on-surface">
                          Street address
                        </span>
                        <input
                          type="text"
                          required
                          value={addrLine}
                          onChange={(e) => setAddrLine(e.target.value)}
                          placeholder="Apartment, street, landmark"
                          className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface focus:border-light-primary outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-xs font-bold text-light-on-surface">
                          Area, city &amp; PIN
                        </span>
                        <input
                          type="text"
                          required
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="Indiranagar, Bengaluru 560038"
                          className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface focus:border-light-primary outline-none"
                        />
                      </label>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={isSavingAddress}
                          className="glass-button-primary px-4 py-2 rounded-full font-label text-xs font-bold hover:opacity-95 disabled:opacity-60 transition-opacity"
                        >
                          {isSavingAddress ? 'Saving...' : 'Save address'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAddingAddress(false)}
                          className="glass-subtle px-4 py-2 rounded-full text-light-on-surface font-label text-xs font-bold hover:bg-light-surface-container-lowest transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : addresses.length === 0 ? (
                    <div className="glass-subtle rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-light-on-surface-variant">
                        <MapPin className="w-4 h-4 text-light-primary shrink-0" />
                        <span className="font-body text-xs md:text-sm">
                          No saved addresses yet. Add your doorstep address to place this order.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenAddAddress}
                        className="glass-button-primary px-4 py-2 rounded-full font-label text-xs font-bold whitespace-nowrap"
                      >
                        Add address
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {addresses.map((addr) => {
                        const isSelected = chosenAddress?.id === addr.id;
                        return (
                          <label
                            key={addr.id}
                            className={`glass-subtle rounded-2xl p-3.5 md:p-4 flex items-start justify-between gap-3 cursor-pointer transition-all ${
                              isSelected
                                ? 'ring-2 ring-light-primary bg-light-secondary-container/25'
                                : 'hover:bg-light-surface-container-lowest/70'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <input
                                type="radio"
                                name="delivery-address"
                                checked={isSelected}
                                onChange={() => setSelectedAddressId(addr.id)}
                                className="accent-light-primary w-4 h-4 mt-0.5 shrink-0"
                              />
                              <div className="flex flex-col gap-0.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-title text-sm font-bold text-light-on-surface">
                                    {addr.label} · {addr.recipientName}
                                  </span>
                                  {addr.isDefault && (
                                    <span className="font-label text-[10px] font-bold bg-success-container text-on-success-container px-2 py-0.5 rounded-full">
                                      Default
                                    </span>
                                  )}
                                </div>
                                <span className="font-body text-xs text-light-on-surface-variant">
                                  {addr.addressLine}, {addr.cityStatePin}
                                </span>
                                {addr.phone && (
                                  <span className="font-body text-xs text-light-on-surface-variant">
                                    {addr.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
                            )}
                          </label>
                        );
                      })}
                      <Link
                        href="/profile?tab=addresses"
                        className="font-label text-xs font-bold text-light-primary hover:underline w-fit mt-0.5"
                      >
                        Manage saved addresses
                      </Link>
                    </div>
                  )}
                </section>

                {/* Payment Method */}
                <section className="glass-panel rounded-3xl p-4 md:p-6 flex flex-col gap-3 md:gap-4">
                  <h2 className="font-title text-sm md:text-xl font-bold text-light-on-surface">
                    Payment method
                  </h2>

                  <div className="flex flex-col gap-2.5">
                    <label
                      className={`glass-subtle flex items-center justify-between gap-3 p-3.5 md:p-4 rounded-2xl cursor-pointer transition-all ${
                        paymentMethod === 'upi'
                          ? 'ring-2 ring-light-primary bg-light-secondary-container/30'
                          : 'hover:bg-light-surface-container-lowest/70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment-method"
                          checked={paymentMethod === 'upi'}
                          onChange={() => setPaymentMethod('upi')}
                          className="accent-light-primary w-4 h-4"
                        />
                        <span className="font-title text-sm font-bold text-light-on-surface">
                          UPI / Instant QR
                        </span>
                      </div>
                      <span className="font-mono text-xs text-light-primary truncate max-w-[160px]">
                        {user.upiId || 'Pay via UPI app'}
                      </span>
                    </label>

                    <label
                      className={`glass-subtle flex items-center justify-between gap-3 p-3.5 md:p-4 rounded-2xl cursor-pointer transition-all ${
                        paymentMethod === 'card'
                          ? 'ring-2 ring-light-primary bg-light-secondary-container/30'
                          : 'hover:bg-light-surface-container-lowest/70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment-method"
                          checked={paymentMethod === 'card'}
                          onChange={() => setPaymentMethod('card')}
                          className="accent-light-primary w-4 h-4"
                        />
                        <span className="font-title text-sm font-bold text-light-on-surface">
                          Credit or Debit Card
                        </span>
                      </div>
                      <span className="font-mono text-xs text-light-on-surface-variant tabular-nums">
                        {user.cardLast4 ? `•••• ${user.cardLast4}` : 'Visa / Mastercard'}
                      </span>
                    </label>

                    <label
                      className={`glass-subtle flex items-center justify-between gap-3 p-3.5 md:p-4 rounded-2xl cursor-pointer transition-all ${
                        paymentMethod === 'cod'
                          ? 'ring-2 ring-light-primary bg-light-secondary-container/30'
                          : 'hover:bg-light-surface-container-lowest/70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment-method"
                          checked={paymentMethod === 'cod'}
                          onChange={() => setPaymentMethod('cod')}
                          className="accent-light-primary w-4 h-4"
                        />
                        <span className="font-title text-sm font-bold text-light-on-surface">
                          Cash on Delivery
                        </span>
                      </div>
                      <span className="font-body text-xs text-light-on-surface-variant">
                        Pay at doorstep
                      </span>
                    </label>
                  </div>
                </section>
              </div>

              {/* Right Column: Order Summary */}
              <aside className="lg:col-span-5 glass-panel rounded-3xl p-4 md:p-6 flex flex-col gap-5 md:gap-6 lg:sticky lg:top-24">
                <h2 className="hidden md:block font-title text-xl font-bold text-light-on-surface">
                  Order summary
                </h2>

                {/* Promo Code */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <label className="flex-1">
                      <span className="sr-only">Promo code</span>
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value);
                          setPromoError(null);
                        }}
                        placeholder="Promo code (e.g. SKIN10)"
                        className="glass-input w-full rounded-full px-4 py-2 font-body text-sm text-light-on-surface focus:border-light-primary outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="glass-subtle px-4 py-2 rounded-full font-label text-xs font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && (
                    <p className="font-body text-xs text-light-error px-1">
                      {promoError}
                    </p>
                  )}
                  {appliedPromo && promoDef && (
                    <div
                      className={`flex items-center justify-between text-xs rounded-full px-3.5 py-1.5 ${
                        promoActiveAndEligible
                          ? 'text-on-success-container bg-success-container'
                          : 'text-on-warning-container bg-warning-container'
                      }`}
                    >
                      <span className="font-label font-bold">
                        {promoDef.code} ·{' '}
                        {promoActiveAndEligible
                          ? promoDef.label || `${promoDef.discountPercent}% off`
                          : `Min order ${formatINR(promoDef.minOrderAmount)} required`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppliedPromo(null)}
                        aria-label="Remove promo code"
                        className="hover:opacity-75"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Price Breakdown */}
                <div className="flex flex-col gap-2.5 pt-4 border-t border-light-outline-variant">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-sm text-light-on-surface-variant">
                      Subtotal
                    </span>
                    <span className="font-body text-sm text-light-on-surface tabular-nums">
                      {formatINR(cartSubtotal)}
                    </span>
                  </div>
                  {discount > 0 && promoDef && (
                    <div className="flex items-center justify-between">
                      <span className="font-body text-sm text-success">
                        Promo discount ({promoDef.code})
                      </span>
                      <span className="font-label text-xs font-bold text-success tabular-nums">
                        −{formatINR(discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="font-body text-sm text-light-on-surface-variant">
                      Standard shipping
                    </span>
                    <span
                      className={`font-label text-xs font-bold tabular-nums ${
                        shipping === 0
                          ? 'text-success'
                          : 'text-light-on-surface'
                      }`}
                    >
                      {shipping === 0 ? 'Free' : formatINR(shipping)}
                    </span>
                  </div>
                  <div className="hidden md:flex items-center justify-between pt-3 border-t border-light-outline-variant">
                    <span className="font-title text-xl font-bold text-light-on-surface">
                      Total
                    </span>
                    <span className="font-headline text-[34px] font-semibold text-light-on-surface tabular-nums">
                      {formatINR(total)}
                    </span>
                  </div>
                </div>

                {checkoutError && (
                  <p className="font-body text-xs text-light-on-error-container bg-light-error-container rounded-2xl px-3.5 py-2.5">
                    {checkoutError}
                  </p>
                )}

                {user.isSignedIn ? (
                  <button
                    type="button"
                    onClick={handlePay}
                    disabled={isProcessing}
                    className="glass-button-primary hidden md:inline-flex w-full items-center justify-center px-6 py-3.5 rounded-full font-label text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity"
                  >
                    {isProcessing ? 'Confirming order...' : `Pay ${formatINR(total)}`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isSigningIn}
                    className="glass-button-primary hidden md:inline-flex w-full items-center justify-center gap-2 px-6 py-3.5 rounded-full font-label text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity"
                  >
                    <LogIn className="w-4 h-4" />
                    {isSigningIn ? 'Signing in...' : 'Sign in with Google to pay'}
                  </button>
                )}

                <p className="hidden md:block font-body text-xs text-light-on-surface-variant text-center">
                  Free shipping on orders of ₹999 or more · Easy 14-day returns
                </p>
              </aside>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Floating Glass Checkout Dock */}
      {cart.length > 0 && (
        <div className="md:hidden fixed bottom-3 inset-x-3 z-30 glass-dock rounded-full px-5 py-2.5 flex items-center gap-4">
          <div className="flex flex-col shrink-0">
            <span className="font-label text-[10px] font-bold text-light-on-surface-variant">
              Total
            </span>
            <span className="font-title text-base font-bold text-light-on-surface tabular-nums">
              {formatINR(total)}
            </span>
          </div>
          {user.isSignedIn ? (
            <button
              type="button"
              onClick={handlePay}
              disabled={isProcessing}
              className="glass-button-primary flex-1 inline-flex items-center justify-center px-5 py-2.5 rounded-full font-label text-sm font-bold disabled:opacity-60"
            >
              {isProcessing ? 'Confirming...' : `Pay ${formatINR(total)}`}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="glass-button-primary flex-1 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full font-label text-sm font-bold disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              {isSigningIn ? 'Signing in...' : 'Sign in to pay'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
