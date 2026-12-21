'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Check, Home, LogIn, Package, RotateCcw, Truck } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MobileNav } from '@/components/mobile-nav';
import { ProductImage } from '@/components/product-image';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { reorderItems } from '@/lib/store/store-slice';
import {
  buildStepsForStatus,
  formatINR,
  formatLocalDateParts,
  formatStepTimestamp,
  type OrderStatus,
  type PaymentStatusType,
} from '@/lib/data';

function getStepIcon(status: OrderStatus) {
  if (status === 'Out for delivery') return Truck;
  if (status === 'Delivered') return Home;
  return Check;
}

function getPaymentStatusBadge(status: PaymentStatusType): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'paid':
      return {
        label: 'Paid',
        className: 'bg-success-container text-on-success-container',
      };
    case 'pending':
      return {
        label: 'Pending',
        className: 'bg-warning-container text-on-warning-container',
      };
    case 'failed':
      return {
        label: 'Failed',
        className: 'bg-light-error-container text-light-on-error-container',
      };
    case 'refunded':
      return {
        label: 'Refunded',
        className: 'bg-light-secondary-container text-light-on-secondary-container',
      };
  }
}

export function OrdersClient() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const orders = useAppSelector((s) => s.skinea.orders);
  const orderTracking = useAppSelector((s) => s.skinea.orderTracking);
  const payments = useAppSelector((s) => s.skinea.payments);
  const authReady = useAppSelector((s) => s.skinea.authReady);
  const user = useAppSelector((s) => s.skinea.user);

  const requestedId = searchParams.get('order');
  const [manualOrderId, setManualOrderId] = useState<string | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col pb-24 md:pb-0">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl p-10 text-center flex flex-col items-center gap-3 max-w-md w-full">
            <div className="w-10 h-10 rounded-full border-2 border-light-primary border-t-transparent animate-spin" />
            <p className="font-body text-sm text-light-on-surface-variant">
              Loading your orders...
            </p>
          </div>
        </main>
        <MobileNav variant="orders" />
      </div>
    );
  }

  if (!user.isSignedIn) {
    return (
      <div className="min-h-screen flex flex-col pb-24 md:pb-0">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl p-10 text-center flex flex-col items-center gap-4 max-w-md w-full">
            <div className="glass-subtle w-14 h-14 rounded-full flex items-center justify-center text-light-primary">
              <Package className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-light-on-surface">
              Track your orders
            </h1>
            <p className="font-body text-sm text-light-on-surface-variant">
              Sign in with Google to view live shipment updates and payment receipts.
            </p>
            <Link
              href="/login"
              className="glass-button-primary inline-flex items-center gap-2 px-6 py-3 rounded-full font-label text-sm font-bold"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </Link>
          </div>
        </main>
        <div className="hidden md:block">
          <SiteFooter />
        </div>
        <MobileNav variant="orders" />
      </div>
    );
  }

  const selectedOrder =
    orders.find((o) => o.id === manualOrderId) ??
    orders.find((o) => o.id === requestedId) ??
    orders[0];
  const otherOrders = orders.filter((o) => o.id !== selectedOrder?.id);

  if (!selectedOrder) {
    return (
      <div className="min-h-screen flex flex-col pb-24 md:pb-0">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl p-10 text-center flex flex-col items-center gap-3 max-w-md w-full">
            <div className="glass-subtle w-14 h-14 rounded-full flex items-center justify-center text-light-primary">
              <Package className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-light-on-surface">
              No orders yet
            </h1>
            <p className="font-body text-sm text-light-on-surface-variant">
              Once you place an order, live dispatch tracking will appear here.
            </p>
            <Link
              href="/"
              className="glass-button-primary mt-1 px-6 py-2.5 rounded-full font-label text-sm font-bold"
            >
              Start shopping
            </Link>
          </div>
        </main>
        <div className="hidden md:block">
          <SiteFooter />
        </div>
        <MobileNav variant="orders" />
      </div>
    );
  }

  const tracking = orderTracking[selectedOrder.id];
  const liveStatus: OrderStatus = tracking?.currentStatus ?? selectedOrder.status;
  const liveEta = tracking?.etaText || selectedOrder.etaText;
  const liveSteps = tracking?.steps?.length
    ? tracking.steps
    : buildStepsForStatus(liveStatus);
  const payment =
    payments[selectedOrder.id] ?? payments[selectedOrder.paymentId] ?? null;
  const paymentBadge = payment ? getPaymentStatusBadge(payment.status) : null;

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0">
      <SiteHeader />

      <main className="flex-1">
        <div className="max-w-[1264px] mx-auto px-3.5 md:px-6 py-5 md:py-8 flex flex-col gap-6 md:gap-8">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-1">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-[30px] leading-[36px] md:text-[40px] md:leading-[46px] font-semibold text-light-on-surface">
                  <span className="md:hidden">My Orders</span>
                  <span className="hidden md:inline">
                    Track Order #{selectedOrder.id}
                  </span>
                </h1>
                <span
                  className={`font-label text-xs font-bold px-3 py-1 rounded-full ${
                    liveStatus === 'Delivered'
                      ? 'text-on-success-container bg-success-container'
                      : 'text-on-warning-container bg-warning-container'
                  }`}
                >
                  {liveStatus}
                </span>
              </div>
              <p className="font-body text-xs md:text-sm text-light-on-surface-variant">
                {liveEta} · {selectedOrder.addressShort}
                {tracking?.carrier && tracking?.trackingNumber
                  ? ` · ${tracking.carrier} (${tracking.trackingNumber})`
                  : ''}
              </p>
            </div>
            <Link
              href="/"
              className="glass-subtle hidden md:inline-flex items-center justify-center px-5 py-2.5 rounded-full font-label text-sm font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
            >
              Continue shopping
            </Link>
          </div>

          {/* 4-Step Live Fulfillment Stepper */}
          <section className="glass-panel rounded-3xl p-5 md:p-8">
            <div className="flex md:hidden items-center justify-between mb-4 pb-3 border-b border-light-outline-variant gap-2">
              <span className="font-mono text-xs font-medium text-light-on-surface tabular-nums">
                #{selectedOrder.id}
              </span>
              <span className="font-body text-xs text-light-on-surface-variant truncate">
                {liveEta}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 md:gap-6">
              {liveSteps.map((step) => {
                const Icon = getStepIcon(step.status);
                const filled = step.completed || step.current;
                return (
                  <div key={step.status} className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          filled
                            ? 'glass-button-primary'
                            : 'glass-subtle text-light-on-surface-variant'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span
                        className={`font-title text-sm font-bold ${
                          step.current
                            ? 'text-light-primary'
                            : filled
                              ? 'text-light-on-surface'
                              : 'text-light-on-surface-variant'
                        }`}
                      >
                        {step.status}
                      </span>
                    </div>
                    <span className="font-body text-xs text-light-on-surface-variant tabular-nums pl-[46px]">
                      {formatStepTimestamp(
                        step,
                        selectedOrder.placedAt,
                        tracking?.updatedAt
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Shipment Contents + Past Orders */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
            <section className="lg:col-span-7 glass-panel rounded-3xl p-5 md:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-title text-base md:text-xl font-bold text-light-on-surface">
                  Shipment contents
                </h2>
                <button
                  type="button"
                  onClick={() => dispatch(reorderItems(selectedOrder.id))}
                  className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-light-primary hover:underline whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reorder</span>
                </button>
              </div>

              <div className="flex flex-col divide-y divide-light-outline-variant">
                {selectedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      className="flex items-center gap-3 min-w-0"
                    >
                      <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-light-surface-container-low border border-light-outline-variant shrink-0">
                        <ProductImage
                          src={item.image}
                          alt={item.name}
                          sizes="56px"
                        />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-sm font-bold text-light-on-surface truncate">
                          {item.name}
                        </span>
                        <span className="font-body text-xs text-light-on-surface-variant">
                          {item.size} · Qty {item.quantity}
                        </span>
                      </div>
                    </Link>
                    <span className="font-title text-sm font-bold text-light-on-surface tabular-nums shrink-0">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Payment & Address Breakdown */}
              <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-3">
                <div className="flex flex-col gap-1.5 text-xs md:text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-light-on-surface-variant">
                      Subtotal
                    </span>
                    <span className="font-body text-light-on-surface tabular-nums">
                      {formatINR(payment?.subtotal ?? selectedOrder.subtotal)}
                    </span>
                  </div>
                  {(payment?.discount ?? selectedOrder.discount) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="font-body text-success">
                        Promo discount
                        {payment?.promoCode || selectedOrder.promoCode
                          ? ` (${payment?.promoCode ?? selectedOrder.promoCode})`
                          : ''}
                      </span>
                      <span className="font-label text-xs font-bold text-success tabular-nums">
                        −{formatINR(payment?.discount ?? selectedOrder.discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="font-body text-light-on-surface-variant">
                      Shipping
                    </span>
                    <span className="font-label text-xs font-bold text-light-on-surface tabular-nums">
                      {(payment?.shipping ?? selectedOrder.shipping) === 0
                        ? 'Free'
                        : formatINR(payment?.shipping ?? selectedOrder.shipping)}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-light-outline-variant flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-xs font-bold text-light-on-surface">
                        {payment?.label || 'Payment record pending'}
                      </span>
                      {paymentBadge && (
                        <span
                          className={`font-label text-[10px] font-bold px-2 py-0.5 rounded-full ${paymentBadge.className}`}
                        >
                          {paymentBadge.label}
                        </span>
                      )}
                    </div>
                    {payment?.gatewayRef && (
                      <span className="font-mono text-[11px] text-light-on-surface-variant">
                        Ref: {payment.gatewayRef}
                      </span>
                    )}
                    <span className="font-body text-xs text-light-on-surface-variant">
                      {selectedOrder.fullAddress}
                    </span>
                  </div>
                  <span className="font-title text-lg md:text-xl font-bold text-light-on-surface tabular-nums shrink-0">
                    {formatINR(payment?.amount ?? selectedOrder.total)}
                  </span>
                </div>
              </div>
            </section>

            {/* Past Orders */}
            <section className="lg:col-span-5 glass-panel rounded-3xl p-5 md:p-6 flex flex-col gap-3 md:gap-4">
              <h2 className="font-title text-base md:text-xl font-bold text-light-on-surface">
                {otherOrders.length > 0 ? 'Other orders' : 'Order summary'}
              </h2>
              {otherOrders.length === 0 ? (
                <div className="glass-subtle rounded-2xl p-4 flex flex-col gap-1">
                  <span className="font-mono text-xs font-medium text-light-on-surface tabular-nums">
                    #{selectedOrder.id} · {liveStatus}
                  </span>
                  <span className="font-body text-xs text-light-on-surface-variant">
                    Placed on{' '}
                    {formatLocalDateParts(selectedOrder.placedAt)?.fullDateTime ??
                      selectedOrder.placedDate}
                  </span>
                  <span className="font-body text-xs text-light-on-surface-variant">
                    Recipient: {selectedOrder.customerName}
                    {selectedOrder.customerPhone
                      ? ` · ${selectedOrder.customerPhone}`
                      : ''}
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {otherOrders.map((order) => {
                    const oStatus =
                      orderTracking[order.id]?.currentStatus ?? order.status;
                    const oDate =
                      formatLocalDateParts(order.placedAt)?.fullDateTime ??
                      order.placedDate;
                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => setManualOrderId(order.id)}
                        className="glass-card w-full text-left rounded-2xl p-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-mono text-xs md:text-sm font-medium text-light-on-surface tabular-nums">
                            #{order.id} · {oStatus}
                          </span>
                          <span className="font-body text-xs text-light-on-surface-variant truncate">
                            {oDate} ·{' '}
                            {order.items.map((i) => i.name).join(', ')}
                          </span>
                        </div>
                        <span className="font-title text-sm font-bold text-light-on-surface tabular-nums shrink-0">
                          {formatINR(order.total)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <div className="hidden md:block">
        <SiteFooter />
      </div>
      <MobileNav variant="orders" />
    </div>
  );
}
