'use client';

import { useEffect, useRef, useState } from 'react';
import { Provider } from 'react-redux';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  ensureUserDocument,
  fetchAddresses,
  fetchCart,
  fetchCategories,
  fetchProductsPage,
  fetchPromoCodes,
  PRODUCTS_PAGE_SIZE,
  resetProductsCursor,
  saveCart,
  setProductsCursor,
  subscribeToNotifications,
  subscribeToOrders,
  subscribeToOrderTracking,
  subscribeToPayments,
} from '@/lib/firebase-service';
import { makeStore, type AppStore } from '@/lib/store';
import {
  clearToast,
  clearUserSession,
  setAddresses,
  setAuthenticatedUser,
  setCart,
  setCatalogError,
  setCategories,
  setInitialProductsPage,
  setNotificationPrefs,
  setNotifications,
  setOrders,
  setOrderTracking,
  setPayments,
  setPromoCodes,
  setSkinProfileState,
  setThemeSilent,
  setWishlist,
} from '@/lib/store/store-slice';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';

const THEME_STORAGE_KEY = 'verdea_theme_mode';

function StoreEffects({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.skinea.theme);
  const toast = useAppSelector((s) => s.skinea.toast);
  const authUid = useAppSelector((s) => s.skinea.authUid);
  const cart = useAppSelector((s) => s.skinea.cart);
  const cartReadyRef = useRef<string | null>(null);
  const skipNextCartSaveRef = useRef(false);

  // Restore theme preference safely after initial hydration
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'dark' || saved === 'light') {
          dispatch(setThemeSilent(saved));
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [dispatch]);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Public catalog bootstrap: categories, promoCodes, and live products snapshot
  useEffect(() => {
    let active = true;

    fetchCategories()
      .then((cats) => {
        if (active) dispatch(setCategories(cats));
      })
      .catch((err) => {
        if (active) {
          dispatch(
            setCatalogError(
              err instanceof Error ? err.message : 'Unable to load categories'
            )
          );
        }
      });

    fetchPromoCodes()
      .then((codes) => {
        if (active) dispatch(setPromoCodes(codes));
      })
      .catch(() => {
        // Promo codes optional fallback
      });

    resetProductsCursor();
    fetchProductsPage(PRODUCTS_PAGE_SIZE, null)
      .then((page) => {
        if (!active) return;
        setProductsCursor(page.lastDoc);
        dispatch(
          setInitialProductsPage({ items: page.items, hasMore: page.hasMore })
        );
      })
      .catch((err) => {
        if (active) {
          dispatch(
            setCatalogError(
              err instanceof Error ? err.message : 'Unable to load products'
            )
          );
        }
      });

    return () => {
      active = false;
    };
  }, [dispatch]);

  // Auth readiness gate & authenticated real-time Firestore listeners
  useEffect(() => {
    let unsubOrders: (() => void) | undefined;
    let unsubTracking: (() => void) | undefined;
    let unsubPayments: (() => void) | undefined;
    let unsubNotifications: (() => void) | undefined;

    const cleanupUserListeners = () => {
      unsubOrders?.();
      unsubTracking?.();
      unsubPayments?.();
      unsubNotifications?.();
      unsubOrders = undefined;
      unsubTracking = undefined;
      unsubPayments = undefined;
      unsubNotifications = undefined;
    };

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      cleanupUserListeners();
      cartReadyRef.current = null;

      if (!fbUser) {
        dispatch(clearUserSession());
        return;
      }

      try {
        const [profileDoc, userAddresses, remoteCart] = await Promise.all([
          ensureUserDocument(fbUser),
          fetchAddresses(fbUser.uid),
          fetchCart(fbUser.uid),
        ]);

        const defaultAddr =
          userAddresses.find((a) => a.isDefault) ?? userAddresses[0];

        dispatch(
          setAuthenticatedUser({
            uid: profileDoc.uid,
            name: profileDoc.name,
            email: profileDoc.email,
            phone: profileDoc.phone,
            avatar: profileDoc.avatar || '/images/avatar_ananya.jpg',
            role: profileDoc.role,
            isActive: profileDoc.isActive,
            memberSince: profileDoc.memberSince,
            savedPaymentMethods: profileDoc.savedPaymentMethods,
            upiId: profileDoc.savedPaymentMethods.defaultUpiId,
            cardLast4: profileDoc.savedPaymentMethods.savedCardLast4,
            addressLine: defaultAddr?.addressLine ?? '',
            cityStatePin: defaultAddr?.cityStatePin ?? '',
            isSignedIn: true,
          })
        );
        dispatch(setWishlist(profileDoc.wishlistProductIds));
        dispatch(setNotificationPrefs(profileDoc.notificationPrefs));
        dispatch(setSkinProfileState(profileDoc.skinProfile));
        dispatch(setThemeSilent(profileDoc.themePreference));
        dispatch(setAddresses(userAddresses));

        skipNextCartSaveRef.current = true;
        dispatch(setCart(remoteCart));
        cartReadyRef.current = fbUser.uid;

        unsubOrders = subscribeToOrders(fbUser.uid, (orders) => {
          dispatch(setOrders(orders));
        });
        unsubTracking = subscribeToOrderTracking(fbUser.uid, (trackingMap) => {
          dispatch(setOrderTracking(trackingMap));
        });
        unsubPayments = subscribeToPayments(fbUser.uid, (paymentMap) => {
          dispatch(setPayments(paymentMap));
        });
        unsubNotifications = subscribeToNotifications(fbUser.uid, (notifs) => {
          dispatch(setNotifications(notifs));
        });
      } catch (err) {
        console.error('Failed to initialize user session:', err);
        dispatch(clearUserSession());
      }
    });

    return () => {
      cleanupUserListeners();
      unsubAuth();
    };
  }, [dispatch]);

  // Persist authenticated user's cart changes to carts/{uid} (debounced)
  useEffect(() => {
    if (!authUid || cartReadyRef.current !== authUid) return;
    if (skipNextCartSaveRef.current) {
      skipNextCartSaveRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void saveCart(authUid, cart).catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
  }, [authUid, cart]);

  // Auto-dismiss transient toast notifications
  useEffect(() => {
    if (!toast) return;
    const id = toast.id;
    const timer = window.setTimeout(() => {
      dispatch(clearToast(id));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, dispatch]);

  return <>{children}</>;
}

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());

  return (
    <Provider store={store}>
      <StoreEffects>{children}</StoreEffects>
    </Provider>
  );
}
