import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_SKIN_PROFILE,
  EMPTY_USER,
  type AppNotification,
  type CartItem,
  type CategoryRecord,
  type NotificationPrefs,
  type Order,
  type OrderTrackingDoc,
  type PaymentDoc,
  type Product,
  type PromoCode,
  type SavedAddress,
  type SkinProfile,
  type ThemeMode,
  type UserProfile,
} from '@/lib/data';

export interface ToastState {
  message: string;
  id: number;
}

export interface SkineaState {
  categories: CategoryRecord[];
  products: Product[];
  promoCodes: PromoCode[];
  catalogLoading: boolean;
  catalogLoadingMore: boolean;
  catalogHasMore: boolean;
  catalogError: string | null;

  authReady: boolean;
  authUid: string | null;
  user: UserProfile;

  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  orderTracking: Record<string, OrderTrackingDoc>;
  payments: Record<string, PaymentDoc>;
  addresses: SavedAddress[];
  notifications: AppNotification[];
  notificationPrefs: NotificationPrefs;
  skinProfile: SkinProfile;

  theme: ThemeMode;
  searchQuery: string;
  isWishlistOpen: boolean;
  toast: ToastState | null;
}

export const initialSkineaState: SkineaState = {
  categories: [],
  products: [],
  promoCodes: [],
  catalogLoading: true,
  catalogLoadingMore: false,
  catalogHasMore: false,
  catalogError: null,

  authReady: false,
  authUid: null,
  user: EMPTY_USER,

  cart: [],
  wishlist: [],
  orders: [],
  orderTracking: {},
  payments: {},
  addresses: [],
  notifications: [],
  notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
  skinProfile: DEFAULT_SKIN_PROFILE,

  theme: 'light',
  searchQuery: '',
  isWishlistOpen: false,
  toast: null,
};

let toastSeq = 1;

function nextToast(message: string): ToastState {
  toastSeq += 1;
  return { message, id: toastSeq };
}

export const skineaSlice = createSlice({
  name: 'skinea',
  initialState: initialSkineaState,
  reducers: {
    setCategories(state, action: PayloadAction<CategoryRecord[]>) {
      state.categories = action.payload;
    },
    setProducts(state, action: PayloadAction<Product[]>) {
      state.products = action.payload;
      state.catalogLoading = false;
      state.catalogLoadingMore = false;
      state.catalogError = null;
    },
    setInitialProductsPage(
      state,
      action: PayloadAction<{ items: Product[]; hasMore: boolean }>
    ) {
      state.products = action.payload.items;
      state.catalogHasMore = action.payload.hasMore;
      state.catalogLoading = false;
      state.catalogLoadingMore = false;
      state.catalogError = null;
    },
    setCatalogLoadingMore(state, action: PayloadAction<boolean>) {
      state.catalogLoadingMore = action.payload;
    },
    appendProductsPage(
      state,
      action: PayloadAction<{ items: Product[]; hasMore: boolean }>
    ) {
      const existingIds = new Set(state.products.map((p) => p.id));
      for (const item of action.payload.items) {
        if (!existingIds.has(item.id)) {
          state.products.push(item);
          existingIds.add(item.id);
        }
      }
      state.catalogHasMore = action.payload.hasMore;
      state.catalogLoadingMore = false;
      state.catalogError = null;
    },
    upsertProduct(state, action: PayloadAction<Product>) {
      const idx = state.products.findIndex((p) => p.id === action.payload.id);
      if (idx >= 0) {
        state.products[idx] = action.payload;
      } else {
        state.products.push(action.payload);
      }
    },
    setPromoCodes(state, action: PayloadAction<PromoCode[]>) {
      state.promoCodes = action.payload;
    },
    setCatalogError(state, action: PayloadAction<string>) {
      state.catalogLoading = false;
      state.catalogLoadingMore = false;
      state.catalogError = action.payload;
    },
    setAuthReady(state, action: PayloadAction<boolean>) {
      state.authReady = action.payload;
    },
    setAuthenticatedUser(state, action: PayloadAction<UserProfile>) {
      state.authUid = action.payload.uid;
      state.user = action.payload;
      state.authReady = true;
    },
    clearUserSession(state) {
      state.authUid = null;
      state.authReady = true;
      state.user = EMPTY_USER;
      state.cart = [];
      state.wishlist = [];
      state.orders = [];
      state.orderTracking = {};
      state.payments = {};
      state.addresses = [];
      state.notifications = [];
      state.notificationPrefs = DEFAULT_NOTIFICATION_PREFS;
      state.skinProfile = DEFAULT_SKIN_PROFILE;
    },
    setCart(state, action: PayloadAction<CartItem[]>) {
      state.cart = action.payload;
    },
    setWishlist(state, action: PayloadAction<string[]>) {
      state.wishlist = action.payload;
    },
    setOrders(state, action: PayloadAction<Order[]>) {
      state.orders = action.payload;
    },
    setOrderTracking(state, action: PayloadAction<Record<string, OrderTrackingDoc>>) {
      state.orderTracking = action.payload;
    },
    setPayments(state, action: PayloadAction<Record<string, PaymentDoc>>) {
      state.payments = action.payload;
    },
    setAddresses(state, action: PayloadAction<SavedAddress[]>) {
      state.addresses = action.payload;
      const def = action.payload.find((a) => a.isDefault) ?? action.payload[0];
      if (def) {
        state.user.addressLine = def.addressLine;
        state.user.cityStatePin = def.cityStatePin;
      } else {
        state.user.addressLine = '';
        state.user.cityStatePin = '';
      }
    },
    setNotifications(state, action: PayloadAction<AppNotification[]>) {
      state.notifications = action.payload;
    },
    setNotificationPrefs(state, action: PayloadAction<NotificationPrefs>) {
      state.notificationPrefs = action.payload;
    },
    setSkinProfileState(state, action: PayloadAction<SkinProfile>) {
      state.skinProfile = action.payload;
    },
    setThemeSilent(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      state.toast = nextToast(
        action.payload === 'dark'
          ? 'Switched to Dark Glass theme'
          : 'Switched to Light Glass theme'
      );
    },
    toggleTheme(state) {
      const next: ThemeMode = state.theme === 'light' ? 'dark' : 'light';
      state.theme = next;
      state.toast = nextToast(
        next === 'dark' ? 'Switched to Dark Glass theme' : 'Switched to Light Glass theme'
      );
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setWishlistOpen(state, action: PayloadAction<boolean>) {
      state.isWishlistOpen = action.payload;
    },
    showToast(state, action: PayloadAction<string>) {
      state.toast = nextToast(action.payload);
    },
    clearToast(state, action: PayloadAction<number | undefined>) {
      if (action.payload === undefined || state.toast?.id === action.payload) {
        state.toast = null;
      }
    },
    addToCart(
      state,
      action: PayloadAction<{ product: Product; size?: string; quantity?: number }>
    ) {
      const { product, size, quantity = 1 } = action.payload;
      const chosenSize = size ?? product.defaultSize;
      const option =
        product.sizes.find((s) => s.label === chosenSize) ?? {
          label: product.defaultSize,
          price: product.defaultPrice,
          stock: product.stock,
        };
      const variantStock = typeof option.stock === 'number' ? option.stock : product.stock;
      if (!product.inStock || product.stock <= 0 || variantStock <= 0) {
        state.toast = nextToast(`${product.name} (${option.label}) is out of stock`);
        return;
      }
      const existing = state.cart.find(
        (item) => item.productId === product.id && item.size === option.label
      );
      if (existing) {
        existing.quantity = Math.min(10, Math.min(variantStock, existing.quantity + quantity));
      } else {
        state.cart.push({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.image,
          size: option.label,
          unitPrice: option.price,
          quantity: Math.min(variantStock, quantity),
        });
      }
      state.toast = nextToast(`Added ${product.name} (${option.label}) to bag`);
    },
    updateCartQty(
      state,
      action: PayloadAction<{ productId: string; size: string; delta: number }>
    ) {
      const { productId, size, delta } = action.payload;
      const idx = state.cart.findIndex(
        (item) => item.productId === productId && item.size === size
      );
      if (idx === -1) return;
      const nextQty = state.cart[idx].quantity + delta;
      if (nextQty <= 0) {
        state.cart.splice(idx, 1);
      } else {
        state.cart[idx].quantity = Math.min(10, nextQty);
      }
    },
    removeFromCart(
      state,
      action: PayloadAction<{ productId: string; size: string }>
    ) {
      const { productId, size } = action.payload;
      state.cart = state.cart.filter(
        (item) => !(item.productId === productId && item.size === size)
      );
      state.toast = nextToast('Item removed from bag');
    },
    clearCart(state) {
      state.cart = [];
    },
    toggleWishlist(state, action: PayloadAction<string>) {
      const productId = action.payload;
      const exists = state.wishlist.includes(productId);
      const product = state.products.find((p) => p.id === productId);
      if (exists) {
        state.wishlist = state.wishlist.filter((id) => id !== productId);
        state.toast = nextToast(
          product ? `Removed ${product.name} from saved` : 'Removed from saved'
        );
      } else {
        state.wishlist.push(productId);
        state.toast = nextToast(
          product ? `Saved ${product.name}` : 'Saved to wishlist'
        );
      }
    },
    updateProfileDetails(state, action: PayloadAction<Partial<UserProfile>>) {
      state.user = { ...state.user, ...action.payload };
      if (action.payload.savedPaymentMethods) {
        state.user.upiId = action.payload.savedPaymentMethods.defaultUpiId;
        state.user.cardLast4 = action.payload.savedPaymentMethods.savedCardLast4;
      }
      state.toast = nextToast('Profile updated');
    },
    reorderItems(state, action: PayloadAction<string>) {
      const order = state.orders.find((o) => o.id === action.payload);
      if (!order) return;
      for (const item of order.items) {
        const existing = state.cart.find(
          (c) => c.productId === item.productId && c.size === item.size
        );
        if (existing) {
          existing.quantity = Math.min(10, existing.quantity + item.quantity);
        } else {
          state.cart.push({ ...item });
        }
      }
      state.toast = nextToast(`Added items from #${order.id} to bag`);
    },
    updateNotificationPrefLocal(
      state,
      action: PayloadAction<{ key: keyof NotificationPrefs; value: boolean }>
    ) {
      state.notificationPrefs[action.payload.key] = action.payload.value;
    },
    updateSkinProfileLocal(state, action: PayloadAction<Partial<SkinProfile>>) {
      state.skinProfile = { ...state.skinProfile, ...action.payload };
      state.toast = nextToast('Skin profile saved');
    },
  },
});

export const {
  setCategories,
  setProducts,
  setInitialProductsPage,
  setCatalogLoadingMore,
  appendProductsPage,
  upsertProduct,
  setPromoCodes,
  setCatalogError,
  setAuthReady,
  setAuthenticatedUser,
  clearUserSession,
  setCart,
  setWishlist,
  setOrders,
  setOrderTracking,
  setPayments,
  setAddresses,
  setNotifications,
  setNotificationPrefs,
  setSkinProfileState,
  setThemeSilent,
  setTheme,
  toggleTheme,
  setSearchQuery,
  setWishlistOpen,
  showToast,
  clearToast,
  addToCart,
  updateCartQty,
  removeFromCart,
  clearCart,
  toggleWishlist,
  updateProfileDetails,
  reorderItems,
  updateNotificationPrefLocal,
  updateSkinProfileLocal,
} = skineaSlice.actions;

export default skineaSlice.reducer;
