import { Suspense } from 'react';
import { ProfileClient } from '@/components/profile-client';

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-8">
          <div className="glass-panel rounded-3xl px-8 py-6 font-body text-sm text-light-on-surface-variant">
            Loading profile...
          </div>
        </div>
      }
    >
      <ProfileClient />
    </Suspense>
  );
}
