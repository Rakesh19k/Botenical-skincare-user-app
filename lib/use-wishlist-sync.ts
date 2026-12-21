'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { showToast, toggleWishlist } from '@/lib/store/store-slice';
import { updateUserFields } from '@/lib/firebase-service';

export function useToggleWishlistSync() {
  const dispatch = useAppDispatch();
  const authUid = useAppSelector((s) => s.skinea.authUid);
  const wishlist = useAppSelector((s) => s.skinea.wishlist);

  return useCallback(
    (productId: string) => {
      const exists = wishlist.includes(productId);
      const nextList = exists
        ? wishlist.filter((id) => id !== productId)
        : [...wishlist, productId];

      dispatch(toggleWishlist(productId));

      if (authUid) {
        updateUserFields(authUid, { wishlistProductIds: nextList }).catch(() => {
          dispatch(showToast('Could not sync wishlist right now'));
        });
      }
    },
    [authUid, dispatch, wishlist]
  );
}
