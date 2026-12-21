'use client';

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestore-errors';
import {
  buildStepsForStatus,
  calculateShippingINR,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_SKIN_PROFILE,
  formatLocalDateParts,
  ORDER_STATUS_SEQUENCE,
  type AppNotification,
  type CartItem,
  type CategoryIconName,
  type CategoryRecord,
  type NotificationPrefs,
  type Order,
  type OrderStatus,
  type OrderTrackingDoc,
  type PaymentDoc,
  type PaymentMethodType,
  type Product,
  type PromoCode,
  type SavedAddress,
  type SavedPaymentMethods,
  type SkinProfile,
  type ThemeMode,
} from '@/lib/data';

function normalizeIcon(icon: unknown): CategoryIconName {
  if (icon === 'droplets' || icon === 'flower' || icon === 'leaf' || icon === 'sun') {
    return icon;
  }
  return 'leaf';
}

function normalizeProduct(id: string, raw: Record<string, unknown>): Product {
  const category = String(raw.categoryId ?? raw.category ?? 'Skincare');
  const sizesRaw = Array.isArray(raw.sizes) ? raw.sizes : [];
  const sizes = sizesRaw.map((s) => {
    const obj = (s ?? {}) as Record<string, unknown>;
    return {
      sku: typeof obj.sku === 'string' ? obj.sku : undefined,
      label: String(obj.label ?? ''),
      price: Number(obj.price ?? 0),
      stock: typeof obj.stock === 'number' ? obj.stock : undefined,
    };
  });
  const stock = Number(raw.stock ?? 0);
  const inStockFlag = typeof raw.inStock === 'boolean' ? raw.inStock : stock > 0;
  const defaultPrice = Number(raw.defaultPrice ?? sizes[0]?.price ?? 0);
  const defaultSize = String(raw.defaultSize ?? sizes[0]?.label ?? '');
  const image = String(raw.image ?? '/images/prod_glow_serum.jpg');
  const galleryRaw = Array.isArray(raw.galleryImages) ? raw.galleryImages : [];
  const galleryImages =
    galleryRaw.length > 0 ? galleryRaw.map((g) => String(g)) : [image];
  const activesRaw = Array.isArray(raw.actives) ? raw.actives : [];
  const actives = activesRaw.map((a) => {
    const obj = (a ?? {}) as Record<string, unknown>;
    return { name: String(obj.name ?? ''), benefit: String(obj.benefit ?? '') };
  });

  return {
    id,
    slug: String(raw.slug ?? id),
    name: String(raw.name ?? 'Product'),
    category,
    categoryId: category,
    tag: String(raw.tag ?? ''),
    tagFeatured: Boolean(raw.tagFeatured),
    shortDescription: String(raw.shortDescription ?? ''),
    mobileSummary: String(raw.mobileSummary ?? defaultSize),
    description: String(raw.description ?? ''),
    defaultSize,
    defaultPrice,
    currency: typeof raw.currency === 'string' ? raw.currency : 'INR',
    sizes: sizes.length > 0 ? sizes : [{ label: defaultSize, price: defaultPrice, stock }],
    rating: Number(raw.rating ?? 5),
    reviewCount: Number(raw.reviewCount ?? 0),
    phLabel: String(raw.phLabel ?? ''),
    claimLabel: String(raw.claimLabel ?? ''),
    image,
    galleryImages,
    actives,
    howToUse: String(raw.howToUse ?? ''),
    stock,
    inStock: inStockFlag && stock > 0,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

function formatDateLabels(isoString: string): { placedDate: string; shortDate: string; stepTime: string } {
  const parts = formatLocalDateParts(isoString) ?? formatLocalDateParts(new Date())!;
  return {
    placedDate: parts.placedDate,
    shortDate: parts.shortDate,
    stepTime: parts.stepTime,
  };
}

function todayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function generateOrderId(): string {
  const stamp = Date.now().toString().slice(-6);
  return `SKN-${stamp}`;
}

// =====================================================================
// PUBLIC CATALOG READS
// =====================================================================

export async function fetchCategories(): Promise<CategoryRecord[]> {
  try {
    const q = query(collection(db, 'categories'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id ?? d.id),
        title: String(data.title ?? d.id),
        subtitle: String(data.subtitle ?? ''),
        icon: normalizeIcon(data.icon),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export const PRODUCTS_PAGE_SIZE = 10;

export interface ProductsPageResult {
  items: Product[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

// Keep non-serializable Firestore cursor outside Redux state
let productsCursorDoc: QueryDocumentSnapshot | null = null;

export function getProductsCursor(): QueryDocumentSnapshot | null {
  return productsCursorDoc;
}

export function setProductsCursor(cursor: QueryDocumentSnapshot | null): void {
  productsCursorDoc = cursor;
}

export function resetProductsCursor(): void {
  productsCursorDoc = null;
}

export async function fetchProductsPage(
  pageSize = PRODUCTS_PAGE_SIZE,
  cursor: QueryDocumentSnapshot | null = null
): Promise<ProductsPageResult> {
  try {
    const constraints = cursor
      ? [orderBy(documentId()), startAfter(cursor), limit(pageSize + 1)]
      : [orderBy(documentId()), limit(pageSize + 1)];
    const q = query(collection(db, 'products'), ...constraints);
    const snap = await getDocs(q);
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) =>
      normalizeProduct(d.id, d.data() as Record<string, unknown>)
    );
    const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : cursor;
    return { items, lastDoc, hasMore };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchProductBySlugOrId(
  slugOrId: string
): Promise<Product | null> {
  const cleaned = slugOrId.trim();
  if (!cleaned) return null;
  try {
    const byIdSnap = await getDoc(doc(db, 'products', cleaned));
    if (byIdSnap.exists()) {
      return normalizeProduct(
        byIdSnap.id,
        byIdSnap.data() as Record<string, unknown>
      );
    }
    const bySlugQ = query(
      collection(db, 'products'),
      where('slug', '==', cleaned),
      limit(1)
    );
    const slugSnap = await getDocs(bySlugQ);
    if (!slugSnap.empty) {
      const d = slugSnap.docs[0];
      return normalizeProduct(d.id, d.data() as Record<string, unknown>);
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${cleaned}`);
  }
}

export function subscribeToProducts(
  onProducts: (products: Product[]) => void
): Unsubscribe {
  const q = query(collection(db, 'products'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) =>
        normalizeProduct(d.id, d.data() as Record<string, unknown>)
      );
      onProducts(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );
}

export async function fetchPromoCodes(): Promise<PromoCode[]> {
  try {
    const q = query(collection(db, 'promoCodes'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        code: String(data.code ?? d.id).toUpperCase(),
        label: String(data.label ?? ''),
        discountPercent: Number(data.discountPercent ?? 0),
        minOrderAmount: Number(data.minOrderAmount ?? 0),
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'promoCodes');
  }
}

// =====================================================================
// USER PROFILE (`users/{uid}`) — NEVER update `role` or `isActive`
// =====================================================================

export interface UserDocResult {
  uid: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  role: string;
  isActive: boolean;
  memberSince: string;
  savedPaymentMethods: SavedPaymentMethods;
  skinProfile: SkinProfile;
  notificationPrefs: NotificationPrefs;
  wishlistProductIds: string[];
  themePreference: ThemeMode;
}

export async function ensureUserDocument(fbUser: User): Promise<UserDocResult> {
  const userRef = doc(db, 'users', fbUser.uid);
  const path = `users/${fbUser.uid}`;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const d = snap.data() as Record<string, unknown>;
      const spm = (d.savedPaymentMethods ?? {}) as Record<string, unknown>;
      const sp = (d.skinProfile ?? {}) as Partial<SkinProfile>;
      const np = (d.notificationPrefs ?? {}) as Partial<NotificationPrefs>;
      return {
        uid: fbUser.uid,
        name: String(d.name ?? fbUser.displayName ?? 'Member'),
        email: String(d.email ?? fbUser.email ?? ''),
        phone: String(d.phone ?? fbUser.phoneNumber ?? ''),
        avatar: String(d.avatar ?? fbUser.photoURL ?? ''),
        role: String(d.role ?? 'customer'),
        isActive: d.isActive !== false,
        memberSince: String(d.memberSince ?? todayYMD()),
        savedPaymentMethods: {
          defaultUpiId: String(spm.defaultUpiId ?? ''),
          savedCardLast4: String(spm.savedCardLast4 ?? ''),
          savedCardBrand: typeof spm.savedCardBrand === 'string' ? spm.savedCardBrand : '',
        },
        skinProfile: {
          skinType: sp.skinType ?? DEFAULT_SKIN_PROFILE.skinType,
          primaryConcerns: Array.isArray(sp.primaryConcerns)
            ? sp.primaryConcerns
            : DEFAULT_SKIN_PROFILE.primaryConcerns,
          sensitivityLevel: sp.sensitivityLevel ?? DEFAULT_SKIN_PROFILE.sensitivityLevel,
          routineGoal: typeof sp.routineGoal === 'string' ? sp.routineGoal : '',
        },
        notificationPrefs: { ...DEFAULT_NOTIFICATION_PREFS, ...np },
        wishlistProductIds: Array.isArray(d.wishlistProductIds)
          ? d.wishlistProductIds.map((x) => String(x))
          : [],
        themePreference: d.themePreference === 'dark' ? 'dark' : 'light',
      };
    }

    const created: UserDocResult = {
      uid: fbUser.uid,
      name: (fbUser.displayName ?? 'VERDÉA Member').slice(0, 120),
      email: fbUser.email ?? '',
      phone: fbUser.phoneNumber ?? '',
      avatar: fbUser.photoURL ?? '',
      role: 'customer',
      isActive: true,
      memberSince: todayYMD(),
      savedPaymentMethods: {
        defaultUpiId: '',
        savedCardLast4: '',
        savedCardBrand: '',
      },
      skinProfile: DEFAULT_SKIN_PROFILE,
      notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
      wishlistProductIds: [],
      themePreference: 'light',
    };

    await setDoc(userRef, {
      id: created.uid,
      name: created.name,
      email: created.email,
      phone: created.phone,
      avatar: created.avatar,
      role: 'customer',
      isActive: true,
      memberSince: created.memberSince,
      savedPaymentMethods: created.savedPaymentMethods,
      skinProfile: created.skinProfile,
      notificationPrefs: created.notificationPrefs,
      wishlistProductIds: created.wishlistProductIds,
      themePreference: created.themePreference,
    });

    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export type AllowedUserUpdate = Partial<{
  name: string;
  phone: string;
  avatar: string;
  savedPaymentMethods: SavedPaymentMethods;
  skinProfile: SkinProfile;
  notificationPrefs: NotificationPrefs;
  wishlistProductIds: string[];
  themePreference: ThemeMode;
}>;

export async function updateUserFields(
  uid: string,
  updates: AllowedUserUpdate
): Promise<void> {
  const path = `users/${uid}`;
  // Strictly construct payload with allowlisted keys only (never role / isActive)
  const payload: Record<string, unknown> = {};
  if (updates.name !== undefined) payload.name = updates.name.slice(0, 120);
  if (updates.phone !== undefined) payload.phone = updates.phone.slice(0, 40);
  if (updates.avatar !== undefined) payload.avatar = updates.avatar.slice(0, 500);
  if (updates.savedPaymentMethods !== undefined) {
    payload.savedPaymentMethods = {
      defaultUpiId: updates.savedPaymentMethods.defaultUpiId.slice(0, 120),
      savedCardLast4: updates.savedPaymentMethods.savedCardLast4.replace(/\D/g, '').slice(-4),
      savedCardBrand: (updates.savedPaymentMethods.savedCardBrand ?? '').slice(0, 40),
    };
  }
  if (updates.skinProfile !== undefined) {
    payload.skinProfile = updates.skinProfile;
  }
  if (updates.notificationPrefs !== undefined) {
    payload.notificationPrefs = updates.notificationPrefs;
  }
  if (updates.wishlistProductIds !== undefined) {
    payload.wishlistProductIds = updates.wishlistProductIds.slice(0, 200);
  }
  if (updates.themePreference !== undefined) {
    payload.themePreference = updates.themePreference === 'dark' ? 'dark' : 'light';
  }

  if (Object.keys(payload).length === 0) return;
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =====================================================================
// ADDRESSES (`addresses` where `userId == uid`)
// =====================================================================

export async function fetchAddresses(uid: string): Promise<SavedAddress[]> {
  try {
    const q = query(
      collection(db, 'addresses'),
      where('userId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? d.id),
          userId: String(data.userId ?? uid),
          label: String(data.label ?? 'Address'),
          recipientName: String(data.recipientName ?? ''),
          phone: String(data.phone ?? ''),
          addressLine: String(data.addressLine ?? ''),
          cityStatePin: String(data.cityStatePin ?? ''),
          city: typeof data.city === 'string' ? data.city : undefined,
          state: typeof data.state === 'string' ? data.state : undefined,
          postalCode: typeof data.postalCode === 'string' ? data.postalCode : undefined,
          country: typeof data.country === 'string' ? data.country : 'IN',
          isDefault: Boolean(data.isDefault),
        };
      })
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'addresses');
  }
}

function parseCityStatePin(raw: string): {
  city: string;
  state: string;
  postalCode: string;
} {
  const cleaned = raw.trim();
  const pinMatch = cleaned.match(/\b(\d{5,6})\b/);
  const postalCode = pinMatch ? pinMatch[1] : '';
  const withoutPin = cleaned
    .replace(/\b\d{5,6}\b/, '')
    .replace(/[-,\s]+$/g, '')
    .trim();
  const parts = withoutPin
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const city =
    parts.length >= 2 ? parts[parts.length - 2] : parts[0] ?? cleaned;
  const state = parts.length >= 2 ? parts[parts.length - 1] : '';
  return {
    city: city.slice(0, 80),
    state: state.slice(0, 80),
    postalCode: postalCode.slice(0, 20),
  };
}

export async function createAddress(
  uid: string,
  input: Omit<SavedAddress, 'id' | 'userId'>,
  existing: SavedAddress[]
): Promise<SavedAddress> {
  const id = `addr-${Date.now()}`;
  const isDefault = input.isDefault || existing.length === 0;
  const cityStatePin = input.cityStatePin.trim().slice(0, 180);
  const parsed = parseCityStatePin(cityStatePin);

  const record: SavedAddress = {
    id,
    userId: uid,
    label: input.label.trim().slice(0, 60),
    recipientName: input.recipientName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 40),
    addressLine: input.addressLine.trim().slice(0, 240),
    cityStatePin,
    city: (input.city ?? parsed.city).trim().slice(0, 80),
    state: (input.state ?? parsed.state).trim().slice(0, 80),
    postalCode: (input.postalCode ?? parsed.postalCode).trim().slice(0, 20),
    country: (input.country ?? 'IN').trim().slice(0, 10),
    isDefault,
  };

  try {
    await setDoc(doc(db, 'addresses', id), record);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `addresses/${id}`);
  }

  if (isDefault) {
    const prevDefaults = existing.filter((addr) => addr.isDefault && addr.id !== id);
    if (prevDefaults.length > 0) {
      try {
        const batch = writeBatch(db);
        for (const addr of prevDefaults) {
          batch.update(doc(db, 'addresses', addr.id), { isDefault: false });
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `addresses/${id}`);
      }
    }
  }

  return record;
}

export async function setDefaultAddressInDb(
  addressId: string,
  existing: SavedAddress[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const addr of existing) {
      const next = addr.id === addressId;
      if (addr.isDefault !== next) {
        batch.update(doc(db, 'addresses', addr.id), { isDefault: next });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `addresses/${addressId}`);
  }
}

export async function removeAddressInDb(addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `addresses/${addressId}`);
  }
}

// =====================================================================
// CART (`carts/{uid}`)
// =====================================================================

export async function fetchCart(uid: string): Promise<CartItem[]> {
  try {
    const snap = await getDoc(doc(db, 'carts', uid));
    if (!snap.exists()) return [];
    const data = snap.data() as Record<string, unknown>;
    const items = Array.isArray(data.items) ? data.items : [];
    return items.map((i) => {
      const obj = (i ?? {}) as Record<string, unknown>;
      return {
        productId: String(obj.productId ?? ''),
        slug: String(obj.slug ?? obj.productId ?? ''),
        name: String(obj.name ?? ''),
        image: String(obj.image ?? ''),
        size: String(obj.size ?? ''),
        unitPrice: Number(obj.unitPrice ?? 0),
        quantity: Number(obj.quantity ?? 1),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `carts/${uid}`);
  }
}

export async function saveCart(uid: string, items: CartItem[]): Promise<void> {
  try {
    await setDoc(doc(db, 'carts', uid), {
      userId: uid,
      updatedAt: new Date().toISOString(),
      items: items.slice(0, 50),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `carts/${uid}`);
  }
}

// =====================================================================
// ORDERS, ORDER TRACKING, PAYMENTS & NOTIFICATIONS
// =====================================================================

export interface PlaceOrderInput {
  uid: string;
  items: CartItem[];
  address: SavedAddress;
  paymentMethod: PaymentMethodType;
  upiId: string;
  cardLast4: string;
  promoCode: string | null;
  discount: number;
}

export async function createOrderBundle(
  input: PlaceOrderInput
): Promise<{
  order: Order;
  tracking: OrderTrackingDoc;
  payment: PaymentDoc;
}> {
  const placedAt = new Date().toISOString();
  const { placedDate, shortDate, stepTime } = formatDateLabels(placedAt);
  const orderId = generateOrderId();
  const paymentId = `pay-${orderId.replace('SKN-', '')}`;

  const subtotal = input.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  // Enforce exact shipping rule: free >= 999 INR, otherwise 99 INR
  const shipping = calculateShippingINR(subtotal);
  const safeDiscount = Math.max(0, Math.min(subtotal, Math.round(input.discount)));
  const total = Math.max(0, subtotal - safeDiscount + shipping);

  const addressShort =
    input.address.cityStatePin.split(',')[0]?.trim() || input.address.cityStatePin;
  const fullAddress = `${input.address.addressLine}, ${input.address.cityStatePin}`;

  const order: Order = {
    id: orderId,
    userId: input.uid,
    addressId: input.address.id,
    paymentId,
    placedAt,
    placedDate,
    shortDate,
    status: 'Order placed',
    etaText: 'Estimated delivery in 2–3 days',
    customerName: input.address.recipientName,
    customerPhone: input.address.phone,
    addressShort,
    fullAddress,
    currency: 'INR',
    subtotal,
    discount: safeDiscount,
    promoCode: input.promoCode,
    shipping,
    total,
    items: input.items.map((item) => ({ ...item })),
  };

  const tracking: OrderTrackingDoc = {
    orderId,
    userId: input.uid,
    statusSequence: [...ORDER_STATUS_SEQUENCE],
    currentStatus: 'Order placed',
    etaText: order.etaText,
    carrier: 'BlueDart Express',
    trackingNumber: `BD-BLR-${orderId.replace('SKN-', '')}`,
    updatedAt: placedAt,
    steps: buildStepsForStatus('Order placed', {
      'Order placed': stepTime,
      'Packed & sealed': 'Pending',
      'Out for delivery': 'Pending',
      Delivered: 'Pending',
    }),
  };

  const isCod = input.paymentMethod === 'cod';
  const methodLabel =
    input.paymentMethod === 'upi'
      ? `Paid via UPI${input.upiId ? ` (${input.upiId})` : ''}`
      : input.paymentMethod === 'card'
        ? `Paid via Card${input.cardLast4 ? ` •••• ${input.cardLast4}` : ''}`
        : 'Cash on Delivery';

  const payment: PaymentDoc = {
    id: paymentId,
    orderId,
    userId: input.uid,
    method: input.paymentMethod,
    label: methodLabel,
    upiId: input.paymentMethod === 'upi' ? input.upiId || null : null,
    cardLast4: input.paymentMethod === 'card' ? input.cardLast4 || null : null,
    status: isCod ? 'pending' : 'paid',
    currency: 'INR',
    subtotal,
    discount: safeDiscount,
    promoCode: input.promoCode,
    shipping,
    amount: total,
    gatewayRef: isCod
      ? `COD-${orderId.replace('SKN-', '')}`
      : input.paymentMethod === 'upi'
        ? `UPI-${orderId.replace('SKN-', '')}`
        : `CRD-${orderId.replace('SKN-', '')}`,
    paidAt: isCod ? null : placedAt,
    refundStatus: 'none',
    refundAmount: 0,
  };

  try {
    await setDoc(doc(db, 'orders', orderId), order);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  try {
    await setDoc(doc(db, 'orderTracking', orderId), tracking);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `orderTracking/${orderId}`
    );
  }

  try {
    await setDoc(doc(db, 'payments', paymentId), payment);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${paymentId}`);
  }

  try {
    await setDoc(doc(db, 'carts', input.uid), {
      userId: input.uid,
      updatedAt: placedAt,
      items: [],
    });
  } catch {
    // Cart clear is non-blocking once order docs are persisted
  }

  return { order, tracking, payment };
}

export function subscribeToOrders(
  uid: string,
  onOrders: (orders: Order[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'orders'),
    where('userId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            ...(data as unknown as Order),
            id: String(data.id ?? d.id),
            userId: String(data.userId ?? uid),
            items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
            currency: 'INR' as const,
            status: (data.status as OrderStatus) ?? 'Order placed',
          };
        })
        .sort((a, b) => (b.placedAt || '').localeCompare(a.placedAt || ''));
      onOrders(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeToOrderTracking(
  uid: string,
  onTracking: (trackingMap: Record<string, OrderTrackingDoc>) => void
): Unsubscribe {
  const q = query(
    collection(db, 'orderTracking'),
    where('userId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, OrderTrackingDoc> = {};
      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>;
        const orderId = String(data.orderId ?? d.id);
        map[orderId] = {
          orderId,
          userId: String(data.userId ?? uid),
          statusSequence: Array.isArray(data.statusSequence)
            ? (data.statusSequence as OrderStatus[])
            : [...ORDER_STATUS_SEQUENCE],
          currentStatus: (data.currentStatus as OrderStatus) ?? 'Order placed',
          etaText: String(data.etaText ?? ''),
          carrier: String(data.carrier ?? 'BlueDart Express'),
          trackingNumber: String(data.trackingNumber ?? ''),
          updatedAt: String(data.updatedAt ?? ''),
          steps: Array.isArray(data.steps)
            ? (data.steps as OrderTrackingDoc['steps'])
            : buildStepsForStatus((data.currentStatus as OrderStatus) ?? 'Order placed'),
        };
      }
      onTracking(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orderTracking');
    }
  );
}

export function subscribeToPayments(
  uid: string,
  onPayments: (paymentMap: Record<string, PaymentDoc>) => void
): Unsubscribe {
  const q = query(
    collection(db, 'payments'),
    where('userId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, PaymentDoc> = {};
      for (const d of snap.docs) {
        const data = d.data() as Record<string, unknown>;
        const orderId = String(data.orderId ?? '');
        const payDoc: PaymentDoc = {
          id: String(data.id ?? d.id),
          orderId,
          userId: String(data.userId ?? uid),
          method: (data.method as PaymentMethodType) ?? 'upi',
          label: String(data.label ?? ''),
          upiId: typeof data.upiId === 'string' ? data.upiId : null,
          cardLast4: typeof data.cardLast4 === 'string' ? data.cardLast4 : null,
          status: (data.status as PaymentDoc['status']) ?? 'paid',
          currency: 'INR',
          subtotal: Number(data.subtotal ?? 0),
          discount: Number(data.discount ?? 0),
          promoCode: typeof data.promoCode === 'string' ? data.promoCode : null,
          shipping: Number(data.shipping ?? 0),
          amount: Number(data.amount ?? 0),
          gatewayRef: String(data.gatewayRef ?? ''),
          paidAt: typeof data.paidAt === 'string' ? data.paidAt : null,
          refundStatus: String(data.refundStatus ?? 'none'),
          refundAmount: Number(data.refundAmount ?? 0),
        };
        if (orderId) map[orderId] = payDoc;
        map[payDoc.id] = payDoc;
      }
      onPayments(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'payments');
    }
  );
}

export function subscribeToNotifications(
  uid: string,
  onNotifications: (notifications: AppNotification[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id ?? d.id),
          userId: String(data.userId ?? uid),
          orderId: typeof data.orderId === 'string' ? data.orderId : null,
          title: String(data.title ?? ''),
          message: String(data.message ?? ''),
          timestamp: String(data.timestamp ?? ''),
          category: (data.category as AppNotification['category']) ?? 'account',
          read: Boolean(data.read),
          href: typeof data.href === 'string' ? data.href : undefined,
        };
      });
      // Keep unread notifications first, then preserve order
      list.sort((a, b) => Number(a.read) - Number(b.read));
      onNotifications(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export async function markNotificationReadInDb(
  notifId: string,
  read = true
): Promise<void> {
  try {
    // Only update { read } as required by security rules
    await updateDoc(doc(db, 'notifications', notifId), { read });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export async function markAllNotificationsReadInDb(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of ids) {
      batch.update(doc(db, 'notifications', id), { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotificationInDb(notifId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', notifId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${notifId}`);
  }
}
