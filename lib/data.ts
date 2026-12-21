export type ProductCategory = string;

export type CategoryIconName = 'droplets' | 'flower' | 'leaf' | 'sun';

export interface CategoryRecord {
  id: string;
  title: string;
  subtitle: string;
  icon: CategoryIconName;
}

export interface ProductSizeOption {
  sku?: string;
  label: string;
  price: number;
  stock?: number;
}

export interface ProductActive {
  name: string;
  benefit: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  categoryId?: string;
  tag: string;
  tagFeatured?: boolean;
  shortDescription: string;
  mobileSummary: string;
  description: string;
  defaultSize: string;
  defaultPrice: number;
  currency?: string;
  sizes: ProductSizeOption[];
  rating: number;
  reviewCount: number;
  phLabel: string;
  claimLabel: string;
  image: string;
  galleryImages: string[];
  actives: ProductActive[];
  howToUse: string;
  stock: number;
  inStock: boolean;
  updatedAt?: string;
}

export interface PromoCode {
  code: string;
  label: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus =
  | 'Order placed'
  | 'Packed & sealed'
  | 'Out for delivery'
  | 'Delivered';

export type PaymentMethodType = 'upi' | 'card' | 'cod';
export type PaymentStatusType = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderStep {
  status: OrderStatus;
  timestamp: string;
  completed: boolean;
  current: boolean;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: string;
  addressId: string;
  paymentId: string;
  placedAt: string;
  placedDate: string;
  shortDate: string;
  status: OrderStatus;
  etaText: string;
  customerName: string;
  customerPhone: string;
  addressShort: string;
  fullAddress: string;
  currency: 'INR';
  subtotal: number;
  discount: number;
  promoCode: string | null;
  shipping: number;
  total: number;
  items: OrderItem[];
}

export interface OrderTrackingDoc {
  orderId: string;
  userId: string;
  statusSequence: OrderStatus[];
  currentStatus: OrderStatus;
  etaText: string;
  carrier: string;
  trackingNumber: string;
  updatedAt: string;
  steps: OrderStep[];
}

export interface PaymentDoc {
  id: string;
  orderId: string;
  userId: string;
  method: PaymentMethodType;
  label: string;
  upiId: string | null;
  cardLast4: string | null;
  status: PaymentStatusType;
  currency: 'INR';
  subtotal: number;
  discount: number;
  promoCode: string | null;
  shipping: number;
  amount: number;
  gatewayRef: string;
  paidAt: string | null;
  refundStatus: string;
  refundAmount: number;
}

export type ThemeMode = 'light' | 'dark';

export interface SavedAddress {
  id: string;
  userId?: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  cityStatePin: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  isDefault: boolean;
}

export type NotificationCategory = 'orders' | 'offers' | 'ritual' | 'account';

export interface AppNotification {
  id: string;
  userId?: string;
  orderId?: string | null;
  title: string;
  message: string;
  timestamp: string;
  category: NotificationCategory;
  read: boolean;
  href?: string;
}

export interface NotificationPrefs {
  orderUpdates: boolean;
  deliverySms: boolean;
  ritualReminders: boolean;
  botanicalOffers: boolean;
  restockAlerts: boolean;
}

export interface SkinProfile {
  skinType: 'Normal' | 'Dry' | 'Combination' | 'Sensitive' | 'Oily';
  primaryConcerns: string[];
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  routineGoal: string;
}

export interface SavedPaymentMethods {
  defaultUpiId: string;
  savedCardLast4: string;
  savedCardBrand?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  role?: string;
  isActive?: boolean;
  memberSince: string;
  savedPaymentMethods: SavedPaymentMethods;
  addressLine: string;
  cityStatePin: string;
  upiId: string;
  cardLast4: string;
  isSignedIn: boolean;
}

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'Order placed',
  'Packed & sealed',
  'Out for delivery',
  'Delivered',
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  orderUpdates: true,
  deliverySms: true,
  ritualReminders: true,
  botanicalOffers: true,
  restockAlerts: false,
};

export const DEFAULT_SKIN_PROFILE: SkinProfile = {
  skinType: 'Combination',
  primaryConcerns: ['Barrier Support'],
  sensitivityLevel: 'Moderate',
  routineGoal: '',
};

export const EMPTY_USER: UserProfile = {
  uid: '',
  name: 'Guest',
  email: '',
  phone: '',
  avatar: '',
  memberSince: '',
  savedPaymentMethods: {
    defaultUpiId: '',
    savedCardLast4: '',
    savedCardBrand: '',
  },
  addressLine: '',
  cityStatePin: '',
  upiId: '',
  cardLast4: '',
  isSignedIn: false,
};

export function buildStepsForStatus(
  status: OrderStatus,
  timestamps?: Partial<Record<OrderStatus, string>>
): OrderStep[] {
  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(status);
  return ORDER_STATUS_SEQUENCE.map((stepStatus, idx) => ({
    status: stepStatus,
    timestamp:
      timestamps?.[stepStatus] ??
      (idx <= currentIdx ? 'Updated' : 'Pending'),
    completed: idx < currentIdx || status === 'Delivered',
    current: idx === currentIdx && status !== 'Delivered',
  }));
}

export function calculateShippingINR(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= 999 ? 0 : 99;
}

export function formatINR(amount: number): string {
  const negative = amount < 0;
  const rounded = Math.round(Math.abs(amount));
  const raw = String(rounded);
  let formatted: string;
  if (raw.length <= 3) {
    formatted = raw;
  } else {
    const lastThree = raw.slice(-3);
    const rest = raw.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formatted = `${rest},${lastThree}`;
  }
  return `${negative ? '-' : ''}₹${formatted}`;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatLocalDateParts(isoOrDate: string | Date): {
  placedDate: string;
  shortDate: string;
  timeText: string;
  stepTime: string;
  fullDateTime: string;
} | null {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return null;
  const day = d.getDate();
  const mon = SHORT_MONTHS[d.getMonth()] ?? 'Jan';
  const year = d.getFullYear();
  const hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  const timeText = `${h12}:${mins} ${ampm}`;
  return {
    placedDate: `${day} ${mon} ${year}`,
    shortDate: `${day} ${mon}`,
    timeText,
    stepTime: `${day} ${mon}, ${timeText}`,
    fullDateTime: `${day} ${mon} ${year}, ${timeText}`,
  };
}

export function formatStepTimestamp(
  step: OrderStep,
  placedAt?: string,
  trackingUpdatedAt?: string
): string {
  if (
    step.timestamp &&
    /\d{4}-\d{2}-\d{2}T/.test(step.timestamp) &&
    !Number.isNaN(Date.parse(step.timestamp))
  ) {
    const parsed = formatLocalDateParts(step.timestamp);
    if (parsed) return parsed.stepTime;
  }

  if (step.status === 'Order placed' && placedAt) {
    const placed = formatLocalDateParts(placedAt);
    if (placed) return placed.stepTime;
  }

  if (
    trackingUpdatedAt &&
    (step.current || (step.status === 'Delivered' && step.completed))
  ) {
    const updated = formatLocalDateParts(trackingUpdatedAt);
    if (updated) return updated.stepTime;
  }

  if (
    step.timestamp &&
    step.timestamp !== 'Pending' &&
    step.timestamp !== 'Updated'
  ) {
    return step.timestamp;
  }

  if (step.completed || step.current) {
    const fallback = trackingUpdatedAt
      ? formatLocalDateParts(trackingUpdatedAt)
      : null;
    if (fallback) return fallback.stepTime;
  }

  return step.timestamp || 'Pending';
}

