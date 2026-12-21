'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Bell,
  Check,
  CheckCheck,
  CreditCard,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Moon,
  Package,
  Plus,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileNav } from '@/components/mobile-nav';
import { ProductImage } from '@/components/product-image';
import { auth } from '@/lib/firebase';
import {
  createAddress,
  deleteNotificationInDb,
  markAllNotificationsReadInDb,
  markNotificationReadInDb,
  removeAddressInDb,
  setDefaultAddressInDb,
  updateUserFields,
} from '@/lib/firebase-service';
import { useToggleWishlistSync } from '@/lib/use-wishlist-sync';
import {
  selectUnreadNotificationCount,
  useAppDispatch,
  useAppSelector,
} from '@/lib/store/hooks';
import {
  addToCart,
  clearUserSession,
  reorderItems,
  setAddresses,
  setTheme,
  showToast,
  toggleTheme,
  updateNotificationPrefLocal,
  updateProfileDetails,
  updateSkinProfileLocal,
} from '@/lib/store/store-slice';
import {
  formatINR,
  formatLocalDateParts,
  type NotificationCategory,
  type NotificationPrefs,
  type SkinProfile,
  type ThemeMode,
  type UserProfile,
} from '@/lib/data';

type ProfileTab =
  | 'orders'
  | 'notifications'
  | 'addresses'
  | 'wishlist'
  | 'skin'
  | 'settings';

const TAB_ITEMS: { id: ProfileTab; label: string; icon: typeof Package }[] = [
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'skin', label: 'Skin Profile', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const SKIN_TYPES: SkinProfile['skinType'][] = [
  'Normal',
  'Dry',
  'Combination',
  'Sensitive',
  'Oily',
];

const CONCERN_OPTIONS = [
  'Redness & Calm',
  'Barrier Support',
  'Daily SPF Shield',
  'Hydration',
  'Pore Balance',
  'Even Tone',
];

const SENSITIVITY_OPTIONS: SkinProfile['sensitivityLevel'][] = [
  'Low',
  'Moderate',
  'High',
];

const NOTIF_PREF_ROWS: {
  key: keyof NotificationPrefs;
  title: string;
  desc: string;
}[] = [
  {
    key: 'orderUpdates',
    title: 'Order status updates',
    desc: 'Alerts when your order is packed, dispatched, or delivered.',
  },
  {
    key: 'deliverySms',
    title: 'Delivery SMS alerts',
    desc: 'Same-day arrival window notifications on your mobile number.',
  },
  {
    key: 'ritualReminders',
    title: 'Daily ritual check-ins',
    desc: 'Gentle AM/PM layering tips matched to your active routine.',
  },
  {
    key: 'botanicalOffers',
    title: 'Member offers & refills',
    desc: 'Early access to seasonal botanical sets and promo codes.',
  },
  {
    key: 'restockAlerts',
    title: 'Restock notifications',
    desc: 'Be first to know when sold-out serums return to stock.',
  },
];

function categoryBadgeLabel(cat: NotificationCategory): string {
  switch (cat) {
    case 'orders':
      return 'Order';
    case 'offers':
      return 'Offer';
    case 'ritual':
      return 'Ritual';
    case 'account':
      return 'Account';
  }
}

function AccountDetailsForm({
  user,
  authUid,
}: {
  user: UserProfile;
  authUid: string;
}) {
  const dispatch = useAppDispatch();
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [editUpi, setEditUpi] = useState(user.upiId);
  const [editCard, setEditCard] = useState(user.cardLast4);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const nextName = editName.trim() || user.name;
    const nextPhone = editPhone.trim();
    const nextSavedPaymentMethods = {
      defaultUpiId: editUpi.trim(),
      savedCardLast4: editCard.replace(/\D/g, '').slice(-4),
      savedCardBrand: user.savedPaymentMethods.savedCardBrand ?? '',
    };
    try {
      await updateUserFields(authUid, {
        name: nextName,
        phone: nextPhone,
        savedPaymentMethods: nextSavedPaymentMethods,
      });
      dispatch(
        updateProfileDetails({
          name: nextName,
          phone: nextPhone,
          savedPaymentMethods: nextSavedPaymentMethods,
        })
      );
    } catch {
      dispatch(showToast('Could not save profile changes'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveAccount}
      className="glass-subtle rounded-2xl p-5 flex flex-col gap-4"
    >
      <h3 className="font-title text-base font-bold text-light-on-surface flex items-center gap-2">
        <CreditCard className="w-4 h-4 text-light-primary" />
        Account &amp; Payment Details
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="flex flex-col gap-1">
          <span className="font-label text-xs font-bold text-light-on-surface">
            Full name
          </span>
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            className="glass-input rounded-xl px-3.5 py-2 text-sm text-light-on-surface outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-xs font-bold text-light-on-surface">
            Email address (Google account)
          </span>
          <input
            type="email"
            value={user.email}
            readOnly
            className="glass-input rounded-xl px-3.5 py-2 text-sm text-light-on-surface-variant opacity-80 outline-none cursor-not-allowed"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-xs font-bold text-light-on-surface">
            Mobile number
          </span>
          <input
            type="tel"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="glass-input rounded-xl px-3.5 py-2 text-sm text-light-on-surface outline-none"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-xs font-bold text-light-on-surface">
            Default UPI ID
          </span>
          <input
            type="text"
            value={editUpi}
            onChange={(e) => setEditUpi(e.target.value)}
            placeholder="name@upi"
            className="glass-input rounded-xl px-3.5 py-2 font-mono text-sm text-light-on-surface outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2 sm:max-w-[220px]">
          <span className="font-label text-xs font-bold text-light-on-surface">
            Saved card (last 4 digits)
          </span>
          <input
            type="text"
            maxLength={4}
            value={editCard}
            onChange={(e) => setEditCard(e.target.value)}
            placeholder="4242"
            className="glass-input rounded-xl px-3.5 py-2 font-mono text-sm text-light-on-surface outline-none tabular-nums"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isSaving}
        className="glass-button-primary w-fit px-5 py-2.5 rounded-full font-label text-xs font-bold disabled:opacity-60"
      >
        {isSaving ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
}

function SkinGoalEditor({
  initialGoal,
  onSave,
}: {
  initialGoal: string;
  onSave: (goal: string) => void;
}) {
  const [goalDraft, setGoalDraft] = useState(initialGoal);

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-xs font-bold text-light-on-surface">
          Routine goal
        </span>
        <input
          type="text"
          value={goalDraft}
          onChange={(e) => setGoalDraft(e.target.value)}
          placeholder="e.g. Calm redness and build daily barrier resilience"
          className="glass-input rounded-xl px-4 py-2.5 font-body text-sm text-light-on-surface outline-none"
        />
      </label>
      <button
        type="button"
        onClick={() => onSave(goalDraft)}
        className="glass-button-primary w-fit px-5 py-2 rounded-full font-label text-xs font-bold"
      >
        Save routine goal
      </button>
    </div>
  );
}

export function ProfileClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const toggleWishlistSync = useToggleWishlistSync();

  const authReady = useAppSelector((s) => s.skinea.authReady);
  const authUid = useAppSelector((s) => s.skinea.authUid);
  const user = useAppSelector((s) => s.skinea.user);
  const orders = useAppSelector((s) => s.skinea.orders);
  const orderTracking = useAppSelector((s) => s.skinea.orderTracking);
  const addresses = useAppSelector((s) => s.skinea.addresses);
  const notifications = useAppSelector((s) => s.skinea.notifications);
  const notificationPrefs = useAppSelector((s) => s.skinea.notificationPrefs);
  const skinProfile = useAppSelector((s) => s.skinea.skinProfile);
  const wishlist = useAppSelector((s) => s.skinea.wishlist);
  const products = useAppSelector((s) => s.skinea.products);
  const theme = useAppSelector((s) => s.skinea.theme);
  const unreadCount = useAppSelector(selectUnreadNotificationCount);

  const tabParam = searchParams.get('tab') as ProfileTab | null;
  const validTab = TAB_ITEMS.some((t) => t.id === tabParam) ? tabParam : null;
  const [manualTab, setManualTab] = useState<ProfileTab | null>(null);
  const activeTab: ProfileTab = manualTab ?? validTab ?? 'orders';

  // Address creation state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newRecipient, setNewRecipient] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLine, setNewLine] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newIsDefault, setNewIsDefault] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  const handleSelectTab = (tab: ProfileTab) => {
    setManualTab(tab);
    router.replace(`/profile?tab=${tab}`, { scroll: false });
  };

  const handleThemeSelect = async (next: ThemeMode) => {
    dispatch(setTheme(next));
    if (authUid) {
      try {
        await updateUserFields(authUid, { themePreference: next });
      } catch {
        // Keep local preference active even if sync fails briefly
      }
    }
  };

  const handleThemeToggle = async () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    dispatch(toggleTheme());
    if (authUid) {
      try {
        await updateUserFields(authUid, { themePreference: next });
      } catch {
        // Keep local preference active even if sync fails briefly
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      dispatch(clearUserSession());
      dispatch(showToast('Signed out'));
    } catch {
      dispatch(showToast('Could not sign out right now'));
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUid || isSavingAddress) return;
    if (!newLabel.trim() || !newLine.trim() || !newCity.trim()) return;
    setIsSavingAddress(true);
    try {
      const created = await createAddress(
        authUid,
        {
          label: newLabel.trim(),
          recipientName: newRecipient.trim() || user.name,
          phone: newPhone.trim() || user.phone,
          addressLine: newLine.trim(),
          cityStatePin: newCity.trim(),
          isDefault: newIsDefault,
        },
        addresses
      );
      const next = created.isDefault
        ? [created, ...addresses.map((a) => ({ ...a, isDefault: false }))]
        : [...addresses, created];
      dispatch(setAddresses(next));
      setNewLabel('');
      setNewRecipient('');
      setNewPhone('');
      setNewLine('');
      setNewCity('');
      setNewIsDefault(false);
      setShowAddAddress(false);
      dispatch(showToast('Address saved'));
    } catch {
      dispatch(showToast('Could not save address'));
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    if (!authUid) return;
    try {
      await setDefaultAddressInDb(addressId, addresses);
      const next = addresses
        .map((a) => ({ ...a, isDefault: a.id === addressId }))
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
      dispatch(setAddresses(next));
      dispatch(showToast('Default address updated'));
    } catch {
      dispatch(showToast('Could not update default address'));
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!authUid) return;
    try {
      await removeAddressInDb(addressId);
      const next = addresses.filter((a) => a.id !== addressId);
      dispatch(setAddresses(next));
      dispatch(showToast('Address removed'));
    } catch {
      dispatch(showToast('Could not remove address'));
    }
  };

  const handleMarkNotifRead = async (notifId: string) => {
    try {
      await markNotificationReadInDb(notifId, true);
    } catch {
      dispatch(showToast('Could not update notification'));
    }
  };

  const handleMarkAllRead = async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    try {
      await markAllNotificationsReadInDb(unreadIds);
      dispatch(showToast('All notifications marked read'));
    } catch {
      dispatch(showToast('Could not update notifications'));
    }
  };

  const handleClearRead = async () => {
    const readIds = notifications.filter((n) => n.read).map((n) => n.id);
    if (readIds.length === 0) return;
    try {
      await Promise.all(readIds.map((id) => deleteNotificationInDb(id)));
      dispatch(showToast('Read notifications cleared'));
    } catch {
      dispatch(showToast('Could not clear read notifications'));
    }
  };

  const handleUpdateSkinProfile = async (patch: Partial<SkinProfile>) => {
    if (!authUid) return;
    const next: SkinProfile = { ...skinProfile, ...patch };
    dispatch(updateSkinProfileLocal(patch));
    try {
      await updateUserFields(authUid, { skinProfile: next });
    } catch {
      dispatch(showToast('Could not sync skin profile'));
    }
  };

  const handleToggleConcern = (concern: string) => {
    const exists = skinProfile.primaryConcerns.includes(concern);
    const nextConcerns = exists
      ? skinProfile.primaryConcerns.filter((c) => c !== concern)
      : [...skinProfile.primaryConcerns, concern];
    void handleUpdateSkinProfile({ primaryConcerns: nextConcerns });
  };

  const handleToggleNotifPref = async (key: keyof NotificationPrefs) => {
    if (!authUid) return;
    const nextValue = !notificationPrefs[key];
    const nextPrefs: NotificationPrefs = {
      ...notificationPrefs,
      [key]: nextValue,
    };
    dispatch(updateNotificationPrefLocal({ key, value: nextValue }));
    try {
      await updateUserFields(authUid, { notificationPrefs: nextPrefs });
    } catch {
      dispatch(showToast('Could not sync preference'));
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col pb-24 md:pb-0">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl p-10 text-center flex flex-col items-center gap-3 max-w-md w-full">
            <div className="w-10 h-10 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
            <p className="font-body text-sm text-light-on-surface-variant">
              Loading your VERDÉA profile...
            </p>
          </div>
        </main>
        <MobileNav variant="storefront" />
      </div>
    );
  }

  if (!user.isSignedIn || !authUid) {
    return (
      <div className="min-h-screen flex flex-col pb-24 md:pb-0">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl p-8 md:p-12 text-center flex flex-col items-center gap-5 max-w-lg w-full">
            <div className="glass-subtle w-16 h-16 rounded-full flex items-center justify-center text-light-primary">
              <UserIcon className="w-7 h-7" />
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-display text-3xl md:text-4xl font-semibold text-light-on-surface">
                Your VERDÉA profile
              </h1>
              <p className="font-body text-sm text-light-on-surface-variant">
                Sign in with Google to access your orders, live notifications, saved addresses, wishlist, and skin profile.
              </p>
            </div>
            <Link
              href="/login"
              className="glass-button-primary inline-flex items-center gap-2 px-7 py-3 rounded-full font-label text-sm font-bold"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </Link>

            <div className="pt-4 border-t border-light-outline-variant w-full flex flex-col items-center gap-2.5">
              <span className="font-label text-xs font-bold text-light-on-surface-variant">
                Appearance
              </span>
              <button
                type="button"
                onClick={() => void handleThemeToggle()}
                className="glass-subtle inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-xs font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-light-primary" />
                    <span>Switch to Dark Glass</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-warning" />
                    <span>Switch to Light Glass</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </main>
        <div className="hidden md:block">
          <SiteFooter />
        </div>
        <MobileNav variant="storefront" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
      <SiteHeader />

      <main className="flex-1">
        <div className="max-w-[1264px] mx-auto px-3.5 md:px-6 py-5 md:py-8 flex flex-col gap-6">
          {/* Liquid Glass Profile Hero Card */}
          <section className="glass-panel rounded-3xl p-5 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden border-2 border-light-primary shrink-0 shadow-md bg-light-secondary-container flex items-center justify-center">
                {user.avatar ? (
                  <Image
                    src={user.avatar}
                    alt={user.name}
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserIcon className="w-8 h-8 text-light-primary" />
                )}
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-[28px] leading-[32px] md:text-[36px] md:leading-[40px] font-semibold text-light-on-surface truncate">
                    {user.name}
                  </h1>
                  <span className="font-label text-[11px] font-bold text-light-primary bg-light-secondary-container px-2.5 py-0.5 rounded-full">
                    Member
                  </span>
                </div>
                <p className="font-body text-xs md:text-sm text-light-on-surface-variant truncate">
                  {user.email}
                  {user.memberSince ? ` · Since ${user.memberSince}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Quick Summary Metrics */}
              <div className="glass-subtle rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs">
                <span className="font-label font-bold text-light-on-surface tabular-nums">
                  {orders.length}
                </span>
                <span className="text-light-on-surface-variant">Orders</span>
              </div>
              <div className="glass-subtle rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs">
                <span className="font-label font-bold text-light-on-surface tabular-nums">
                  {wishlist.length}
                </span>
                <span className="text-light-on-surface-variant">Saved</span>
              </div>

              {/* Quick Theme Toggle */}
              <button
                type="button"
                onClick={() => void handleThemeToggle()}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                className="glass-subtle inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-xs font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-light-primary" />
                    <span>Dark mode</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-warning" />
                    <span>Light mode</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="glass-subtle inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-xs font-bold text-light-on-surface-variant hover:text-light-error transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </section>

          {/* Main Profile Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-start">
            {/* Navigation Rail */}
            <aside className="lg:col-span-3 lg:sticky lg:top-24">
              {/* Mobile horizontal scrollable tab strip */}
              <nav
                aria-label="Profile sections"
                className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1"
              >
                {TAB_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-xs font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'glass-button-primary'
                          : 'glass-subtle text-light-on-surface'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                      {item.id === 'notifications' && unreadCount > 0 && (
                        <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-light-error text-light-on-error text-[10px] font-bold tabular-nums">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Desktop vertical glass navigation panel */}
              <nav
                aria-label="Profile sections"
                className="hidden lg:flex glass-panel rounded-3xl p-3 flex-col gap-1.5"
              >
                {TAB_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl font-label text-sm font-bold transition-all text-left ${
                        active
                          ? 'glass-button-primary'
                          : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-lowest/60'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'notifications' && unreadCount > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/25 text-current'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Active Section Panel */}
            <section className="lg:col-span-9 glass-panel rounded-3xl p-5 md:p-7 flex flex-col gap-5">
              {/* TAB: MY ORDERS */}
              {activeTab === 'orders' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[28px] leading-[34px] font-semibold text-light-on-surface">
                        My Orders
                      </h2>
                      <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                        Track active botanical shipments or quickly reorder essentials.
                      </p>
                    </div>
                    <Link
                      href="/orders"
                      className="glass-subtle px-4 py-2 rounded-full font-label text-xs font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
                    >
                      Full tracker
                    </Link>
                  </div>

                  {orders.length === 0 ? (
                    <div className="glass-subtle rounded-2xl p-10 text-center flex flex-col items-center gap-3">
                      <Package className="w-6 h-6 text-light-primary opacity-75" />
                      <p className="font-title text-sm font-bold text-light-on-surface">
                        No orders yet
                      </p>
                      <p className="font-body text-xs text-light-on-surface-variant">
                        Your placed orders and live status updates will appear here.
                      </p>
                      <Link
                        href="/#catalog"
                        className="glass-button-primary px-5 py-2 rounded-full font-label text-xs font-bold"
                      >
                        Explore bestsellers
                      </Link>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3.5">
                      {orders.map((order) => {
                        const liveStatus =
                          orderTracking[order.id]?.currentStatus ?? order.status;
                        return (
                          <div
                            key={order.id}
                            className="glass-subtle rounded-2xl p-4 md:p-5 flex flex-col gap-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-mono text-sm font-medium text-light-on-surface tabular-nums">
                                  #{order.id}
                                </span>
                                <span
                                  className={`font-label text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                    liveStatus === 'Delivered'
                                      ? 'bg-success-container text-on-success-container'
                                      : 'bg-warning-container text-on-warning-container'
                                  }`}
                                >
                                  {liveStatus}
                                </span>
                                <span className="font-body text-xs text-light-on-surface-variant tabular-nums">
                                  {formatLocalDateParts(order.placedAt)?.fullDateTime ??
                                    order.placedDate}
                                </span>
                              </div>
                              <span className="font-title text-base font-bold text-light-on-surface tabular-nums">
                                {formatINR(order.total)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="flex -space-x-2 shrink-0">
                                  {order.items.slice(0, 3).map((item) => (
                                    <div
                                      key={`${order.id}-${item.productId}-${item.size}`}
                                      className="relative w-11 h-11 rounded-xl overflow-hidden border-2 border-light-surface bg-light-surface-container-low"
                                    >
                                      <ProductImage
                                        src={item.image}
                                        alt={item.name}
                                        sizes="44px"
                                      />
                                    </div>
                                  ))}
                                </div>
                                <p className="font-body text-xs md:text-sm text-light-on-surface-variant truncate">
                                  {order.items.map((i) => i.name).join(', ')}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => dispatch(reorderItems(order.id))}
                                  className="glass-subtle inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-label text-xs font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Reorder</span>
                                </button>
                                <Link
                                  href={`/orders?order=${order.id}`}
                                  className="glass-button-primary inline-flex items-center px-4 py-2 rounded-full font-label text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
                                >
                                  Track
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* TAB: NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[28px] leading-[34px] font-semibold text-light-on-surface">
                        Notifications
                      </h2>
                      <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                        {unreadCount > 0
                          ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'}`
                          : 'You are all caught up'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleMarkAllRead()}
                          className="glass-subtle inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-label text-xs font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
                        >
                          <CheckCheck className="w-3.5 h-3.5 text-light-primary" />
                          <span>Mark all read</span>
                        </button>
                      )}
                      {notifications.some((n) => n.read) && (
                        <button
                          type="button"
                          onClick={() => void handleClearRead()}
                          className="glass-subtle inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-label text-xs font-bold text-light-on-surface-variant hover:text-light-error transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear read</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="glass-subtle rounded-2xl p-10 text-center flex flex-col items-center gap-2">
                      <Bell className="w-6 h-6 text-light-primary opacity-75" />
                      <p className="font-title text-sm font-bold text-light-on-surface">
                        No notifications right now
                      </p>
                      <p className="font-body text-xs text-light-on-surface-variant">
                        Live delivery updates and ritual tips will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {notifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            if (!notif.read) {
                              void handleMarkNotifRead(notif.id);
                            }
                          }}
                          className={`glass-subtle rounded-2xl p-4 flex items-start justify-between gap-4 transition-all ${
                            !notif.read
                              ? 'ring-1 ring-light-primary/40 cursor-pointer'
                              : 'opacity-80'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                                !notif.read
                                  ? 'bg-light-primary'
                                  : 'bg-light-outline-variant'
                              }`}
                            />
                            <div className="flex flex-col gap-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-title text-sm font-bold text-light-on-surface">
                                  {notif.title}
                                </span>
                                <span className="font-label text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                                  {categoryBadgeLabel(notif.category)}
                                </span>
                              </div>
                              <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                                {notif.message}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 pt-1">
                                <span className="font-body text-[11px] text-light-on-surface-variant">
                                  {notif.timestamp}
                                </span>
                                {notif.href && (
                                  <Link
                                    href={notif.href}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!notif.read) {
                                        void handleMarkNotifRead(notif.id);
                                      }
                                    }}
                                    className="font-label text-xs font-bold text-light-primary hover:underline"
                                  >
                                    View details
                                  </Link>
                                )}
                              </div>
                            </div>
                          </div>

                          {!notif.read && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleMarkNotifRead(notif.id);
                              }}
                              aria-label="Mark as read"
                              className="glass-subtle w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:text-light-primary shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* TAB: ADDRESSES */}
              {activeTab === 'addresses' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[28px] leading-[34px] font-semibold text-light-on-surface">
                        Saved Addresses
                      </h2>
                      <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                        Choose your default doorstep address for faster checkout.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!showAddAddress) {
                          setNewRecipient(user.name);
                          setNewPhone(user.phone);
                        }
                        setShowAddAddress((v) => !v);
                      }}
                      className="glass-button-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-label text-xs font-bold whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddAddress ? 'Close form' : 'Add address'}</span>
                    </button>
                  </div>

                  {showAddAddress && (
                    <form
                      onSubmit={(e) => void handleCreateAddress(e)}
                      className="glass-subtle rounded-2xl p-4 md:p-5 flex flex-col gap-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs font-bold text-light-on-surface">
                            Label
                          </span>
                          <input
                            type="text"
                            required
                            value={newLabel}
                            onChange={(e) => setNewLabel(e.target.value)}
                            placeholder="Home, Office..."
                            className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs font-bold text-light-on-surface">
                            Recipient
                          </span>
                          <input
                            type="text"
                            required
                            value={newRecipient}
                            onChange={(e) => setNewRecipient(e.target.value)}
                            className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs font-bold text-light-on-surface">
                            Phone
                          </span>
                          <input
                            type="tel"
                            required
                            value={newPhone}
                            onChange={(e) => setNewPhone(e.target.value)}
                            className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface outline-none"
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
                          value={newLine}
                          onChange={(e) => setNewLine(e.target.value)}
                          placeholder="Apartment, street, landmark"
                          className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-xs font-bold text-light-on-surface">
                          Area, city &amp; PIN
                        </span>
                        <input
                          type="text"
                          required
                          value={newCity}
                          onChange={(e) => setNewCity(e.target.value)}
                          placeholder="Indiranagar, Bengaluru 560038"
                          className="glass-input rounded-xl px-3 py-2 text-sm text-light-on-surface outline-none"
                        />
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={newIsDefault}
                          onChange={(e) => setNewIsDefault(e.target.checked)}
                          className="accent-light-primary w-4 h-4 rounded"
                        />
                        <span className="font-body text-xs text-light-on-surface-variant">
                          Set as default delivery address
                        </span>
                      </label>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={isSavingAddress}
                          className="glass-button-primary px-5 py-2 rounded-full font-label text-xs font-bold disabled:opacity-60"
                        >
                          {isSavingAddress ? 'Saving...' : 'Save address'}
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="glass-subtle rounded-2xl p-10 text-center flex flex-col items-center gap-2">
                      <MapPin className="w-6 h-6 text-light-primary opacity-75" />
                      <p className="font-title text-sm font-bold text-light-on-surface">
                        No saved addresses yet
                      </p>
                      <p className="font-body text-xs text-light-on-surface-variant">
                        Add your delivery address for quick one-tap checkout.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className={`glass-subtle rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                            addr.isDefault ? 'ring-2 ring-light-primary' : ''
                          }`}
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-title text-base font-bold text-light-on-surface flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-light-primary" />
                                {addr.label}
                              </span>
                              {addr.isDefault && (
                                <span className="font-label text-[11px] font-bold bg-success-container text-on-success-container px-2.5 py-0.5 rounded-full">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="font-title text-xs font-bold text-light-on-surface">
                              {addr.recipientName}
                              {addr.phone ? ` · ${addr.phone}` : ''}
                            </p>
                            <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
                              {addr.addressLine}, {addr.cityStatePin}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
                            {!addr.isDefault ? (
                              <button
                                type="button"
                                onClick={() => void handleSetDefaultAddress(addr.id)}
                                className="font-label text-xs font-bold text-light-primary hover:underline"
                              >
                                Set as default
                              </button>
                            ) : (
                              <span className="font-body text-xs text-light-on-surface-variant">
                                Active at checkout
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteAddress(addr.id)}
                              aria-label={`Delete ${addr.label} address`}
                              className="p-1.5 text-light-on-surface-variant hover:text-light-error transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* TAB: WISHLIST */}
              {activeTab === 'wishlist' && (
                <>
                  <div>
                    <h2 className="font-display text-[28px] leading-[34px] font-semibold text-light-on-surface">
                      Saved Wishlist
                    </h2>
                    <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                      {savedProducts.length} botanical favourite
                      {savedProducts.length === 1 ? '' : 's'} ready when you are.
                    </p>
                  </div>

                  {savedProducts.length === 0 ? (
                    <div className="glass-subtle rounded-2xl p-10 text-center flex flex-col items-center gap-3">
                      <Heart className="w-6 h-6 text-light-primary opacity-75" />
                      <p className="font-title text-sm font-bold text-light-on-surface">
                        Your wishlist is empty
                      </p>
                      <Link
                        href="/#catalog"
                        className="glass-button-primary px-5 py-2.5 rounded-full font-label text-xs font-bold"
                      >
                        Explore bestsellers
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {savedProducts.map((product) => {
                        const outOfStock = !product.inStock || product.stock <= 0;
                        return (
                          <div
                            key={product.id}
                            className="glass-subtle rounded-2xl p-3.5 flex items-center justify-between gap-3"
                          >
                            <Link
                              href={`/product/${product.slug}`}
                              className="flex items-center gap-3 min-w-0 flex-1"
                            >
                              <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                                <ProductImage
                                  src={product.image}
                                  alt={product.name}
                                  sizes="64px"
                                />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-title text-sm font-bold text-light-on-surface truncate">
                                  {product.name}
                                </h3>
                                <p className="font-body text-xs text-light-on-surface-variant tabular-nums">
                                  {product.defaultSize} ·{' '}
                                  {formatINR(product.defaultPrice)}
                                </p>
                              </div>
                            </Link>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={outOfStock}
                                onClick={() => dispatch(addToCart({ product }))}
                                className="glass-button-primary inline-flex items-center gap-1 px-3 py-2 rounded-full font-label text-xs font-bold whitespace-nowrap disabled:opacity-50"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                <span>{outOfStock ? 'Sold out' : 'Add'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWishlistSync(product.id)}
                                aria-label={`Remove ${product.name}`}
                                className="glass-subtle w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:text-light-error"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* TAB: SKIN PROFILE */}
              {activeTab === 'skin' && (
                <>
                  <div>
                    <h2 className="font-display text-[28px] leading-[34px] font-semibold text-light-on-surface">
                      Skin Profile &amp; Ritual
                    </h2>
                    <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                      Tailor your daily VERDÉA botanical routine recommendations.
                    </p>
                  </div>

                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                      <span className="font-label text-xs font-bold text-light-on-surface">
                        Skin type
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {SKIN_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() =>
                              void handleUpdateSkinProfile({ skinType: type })
                            }
                            className={`px-4 py-2 rounded-full font-label text-xs font-bold transition-all ${
                              skinProfile.skinType === type
                                ? 'glass-button-primary'
                                : 'glass-subtle text-light-on-surface hover:bg-light-surface-container-lowest'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="font-label text-xs font-bold text-light-on-surface">
                        Primary concerns
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {CONCERN_OPTIONS.map((concern) => {
                          const selected =
                            skinProfile.primaryConcerns.includes(concern);
                          return (
                            <button
                              key={concern}
                              type="button"
                              onClick={() => handleToggleConcern(concern)}
                              className={`px-4 py-2 rounded-full font-label text-xs font-bold transition-all ${
                                selected
                                  ? 'glass-button-primary'
                                  : 'glass-subtle text-light-on-surface hover:bg-light-surface-container-lowest'
                              }`}
                            >
                              {concern}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="font-label text-xs font-bold text-light-on-surface">
                        Sensitivity level
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {SENSITIVITY_OPTIONS.map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() =>
                              void handleUpdateSkinProfile({ sensitivityLevel: lvl })
                            }
                            className={`px-4 py-2 rounded-full font-label text-xs font-bold transition-all ${
                              skinProfile.sensitivityLevel === lvl
                                ? 'glass-button-primary'
                                : 'glass-subtle text-light-on-surface hover:bg-light-surface-container-lowest'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <SkinGoalEditor
                      key={`${authUid}-${skinProfile.routineGoal}`}
                      initialGoal={skinProfile.routineGoal}
                      onSave={(goal) =>
                        void handleUpdateSkinProfile({ routineGoal: goal })
                      }
                    />
                  </div>
                </>
              )}

              {/* TAB: SETTINGS */}
              {activeTab === 'settings' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h2 className="font-display text-[28px] leading-[34px] font-semibold text-light-on-surface">
                      Settings
                    </h2>
                    <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                      Personalize your appearance theme, account details, and alerts.
                    </p>
                  </div>

                  {/* Appearance: Dark / Light Glass Theme Switcher */}
                  <div className="glass-subtle rounded-2xl p-5 flex flex-col gap-4">
                    <div>
                      <h3 className="font-title text-base font-bold text-light-on-surface">
                        Appearance &amp; Theme
                      </h3>
                      <p className="font-body text-xs text-light-on-surface-variant">
                        Choose between luminous Light Glass or serene Dark Glass across the whole store.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        onClick={() => void handleThemeSelect('light')}
                        className={`rounded-2xl p-4 text-left flex items-center justify-between gap-3 transition-all border ${
                          theme === 'light'
                            ? 'ring-2 ring-light-primary border-light-primary bg-[#FBF9F5] text-[#1B1C1A]'
                            : 'border-light-outline-variant bg-light-surface-container-lowest/60 text-light-on-surface hover:bg-light-surface-container-lowest'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#DAE2D3] text-[#33452E] flex items-center justify-center shrink-0">
                            <Sun className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-title text-sm font-bold block">
                              Light Glass
                            </span>
                            <span className="font-body text-xs opacity-75">
                              Warm alabaster frost
                            </span>
                          </div>
                        </div>
                        {theme === 'light' && (
                          <Check className="w-4 h-4 text-[#33452E] shrink-0" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleThemeSelect('dark')}
                        className={`rounded-2xl p-4 text-left flex items-center justify-between gap-3 transition-all border ${
                          theme === 'dark'
                            ? 'ring-2 ring-light-primary border-light-primary bg-[#151A14] text-[#ECEEE9]'
                            : 'border-light-outline-variant bg-[#1A2019]/85 text-[#ECEEE9] hover:opacity-95'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#394D33] text-[#B7CDAE] flex items-center justify-center shrink-0">
                            <Moon className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-title text-sm font-bold block">
                              Dark Glass
                            </span>
                            <span className="font-body text-xs opacity-75">
                              Deep botanical obsidian
                            </span>
                          </div>
                        </div>
                        {theme === 'dark' && (
                          <Check className="w-4 h-4 text-[#B7CDAE] shrink-0" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Account & Payment Methods Form */}
                  <AccountDetailsForm key={authUid} user={user} authUid={authUid} />

                  {/* Notification Preferences */}
                  <div className="glass-subtle rounded-2xl p-5 flex flex-col gap-4">
                    <h3 className="font-title text-base font-bold text-light-on-surface">
                      Notification Preferences
                    </h3>
                    <div className="flex flex-col divide-y divide-light-outline-variant">
                      {NOTIF_PREF_ROWS.map((row) => {
                        const enabled = notificationPrefs[row.key];
                        return (
                          <div
                            key={row.key}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <p className="font-title text-sm font-bold text-light-on-surface">
                                {row.title}
                              </p>
                              <p className="font-body text-xs text-light-on-surface-variant">
                                {row.desc}
                              </p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              aria-label={row.title}
                              onClick={() => void handleToggleNotifPref(row.key)}
                              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                                enabled
                                  ? 'bg-light-primary'
                                  : 'bg-light-outline-variant'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                                  enabled ? 'left-[22px]' : 'left-0.5'
                                }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <div className="hidden md:block">
        <SiteFooter />
      </div>
      <MobileNav variant="storefront" />
    </div>
  );
}
