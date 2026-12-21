import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/lib/store';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const selectCartCount = (state: RootState): number =>
  state.skinea.cart.reduce((sum, item) => sum + item.quantity, 0);

export const selectCartSubtotal = (state: RootState): number =>
  state.skinea.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

export const selectActiveOrder = (state: RootState) =>
  state.skinea.orders.find((o) => {
    const liveStatus = state.skinea.orderTracking[o.id]?.currentStatus ?? o.status;
    return liveStatus !== 'Delivered';
  }) ?? state.skinea.orders[0];

export const selectUnreadNotificationCount = (state: RootState): number =>
  state.skinea.notifications.filter((n) => !n.read).length;
