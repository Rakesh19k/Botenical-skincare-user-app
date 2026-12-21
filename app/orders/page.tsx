import { Suspense } from 'react';
import { OrdersClient } from '@/components/orders-client';

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-light-surface flex items-center justify-center font-body text-sm text-light-on-surface-variant">
          Loading orders...
        </div>
      }
    >
      <OrdersClient />
    </Suspense>
  );
}
