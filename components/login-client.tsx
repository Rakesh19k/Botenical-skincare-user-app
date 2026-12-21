'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { LogOut, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import { ensureUserDocument } from '@/lib/firebase-service';
import { ProductImage } from '@/components/product-image';
import { BrandLogo } from '@/components/brand-logo';
import { useAppDispatch, useAppSelector } from '@/lib/store/hooks';
import { showToast } from '@/lib/store/store-slice';

export function LoginClient() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.skinea.user);
  const authReady = useAppSelector((s) => s.skinea.authReady);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserDocument(cred.user);
      dispatch(
        showToast(
          `Welcome, ${(cred.user.displayName ?? 'Member').split(' ')[0]}`
        )
      );
      router.push('/profile');
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in popup was closed before completing.');
      } else if (code === 'auth/unauthorized-domain') {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setErrorMsg(
          `This domain (${host}) is not authorized in Firebase Auth. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setErrorMsg(
          error instanceof Error
            ? error.message
            : 'Google Sign-In failed. Please try again.'
        );
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg(null);
    setIsBusy(true);
    try {
      await firebaseSignOut(auth);
      dispatch(showToast('Signed out of VERDÉA'));
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Unable to sign out right now.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 p-3 md:p-6 gap-6">
      {/* Left Editorial Glass Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-6 glass-panel rounded-3xl p-8 flex-col justify-between">
        <Link href="/" className="w-fit" aria-label="VERDÉA home">
          <BrandLogo size="lg" />
        </Link>

        <div className="max-w-lg mx-auto w-full flex flex-col gap-6">
          <div className="relative rounded-3xl overflow-hidden border border-light-outline-variant aspect-[4/3] bg-light-surface-container shadow-lg">
            <ProductImage
              src="/images/hero_botanical_serum.jpg"
              alt="VERDÉA botanical dropper serum on travertine stone"
              sizes="50vw"
              priority
            />
          </div>
          <div className="flex flex-col gap-1.5 text-center">
            <span className="font-label text-xs font-bold text-light-primary uppercase tracking-[0.12em]">
              Skincare For A Brighter You
            </span>
            <p className="font-display text-[34px] leading-[40px] font-semibold text-light-on-surface text-balance">
              Good skin isn&apos;t a dream. It&apos;s a routine.
            </p>
          </div>
        </div>

        <p className="font-body text-xs text-light-on-surface-variant">
          Botanical Skincare · Dermatologist Tested
        </p>
      </aside>

      {/* Right Google Auth Panel */}
      <main className="lg:col-span-6 flex flex-col justify-between lg:justify-center items-center px-2 py-6 lg:p-10">
        <div className="lg:hidden flex flex-col items-center gap-2 text-center mb-4">
          <Link href="/" className="glass-nav rounded-full px-4 py-2" aria-label="VERDÉA home">
            <BrandLogo size="sm" />
          </Link>
        </div>

        <div className="glass-panel rounded-3xl w-full max-w-md p-6 md:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1.5 text-center lg:text-left">
            <span className="hidden lg:inline font-label text-xs font-bold text-light-primary uppercase tracking-[0.12em]">
              Account Access
            </span>
            <h1 className="font-display text-[30px] leading-[36px] md:text-[38px] md:leading-[44px] font-semibold text-light-on-surface">
              Welcome to VERDÉA
            </h1>
            <p className="font-body text-sm text-light-on-surface-variant">
              Sign in with Google to save your bag, track live orders, and manage addresses.
            </p>
          </div>

          {!authReady ? (
            <div className="glass-subtle rounded-2xl p-5 text-center font-body text-sm text-light-on-surface-variant">
              Checking account session...
            </div>
          ) : user.isSignedIn ? (
            <div className="flex flex-col gap-4">
              <div className="glass-subtle rounded-2xl p-4 flex items-center gap-3.5">
                {user.avatar && (
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border border-light-primary shrink-0">
                    <ProductImage
                      src={user.avatar}
                      alt={user.name}
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-title text-sm font-bold text-light-on-surface truncate">
                    {user.name}
                  </p>
                  <p className="font-body text-xs text-light-on-surface-variant truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <Link
                  href="/profile"
                  className="glass-button-primary w-full inline-flex items-center justify-center px-6 py-3 rounded-full font-label text-sm font-bold hover:opacity-95 transition-opacity"
                >
                  Open my profile
                </Link>
                <Link
                  href="/"
                  className="glass-subtle w-full inline-flex items-center justify-center px-6 py-2.5 rounded-full font-label text-sm font-bold text-light-on-surface hover:bg-light-surface-container-lowest transition-colors"
                >
                  Continue shopping
                </Link>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleSignOut}
                  className="mt-1 inline-flex items-center justify-center gap-1.5 font-body text-xs text-light-on-surface-variant hover:text-light-error transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleGoogleSignIn}
                className="glass-button-primary w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-full font-label text-sm font-bold hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isBusy ? 'Connecting Google...' : 'Continue with Google'}</span>
              </button>

              {errorMsg && (
                <p className="font-body text-xs text-light-on-error-container bg-light-error-container rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </p>
              )}

              <p className="font-body text-xs text-light-on-surface-variant text-center leading-relaxed">
                Your profile, wishlist, addresses, orders, and notifications sync securely across devices.
              </p>

              <Link
                href="/"
                className="glass-subtle w-full inline-flex items-center justify-center px-4 py-2.5 rounded-full text-light-on-surface font-label text-xs font-bold hover:bg-light-surface-container-lowest transition-colors"
              >
                Browse storefront as guest
              </Link>
            </div>
          )}
        </div>

        <footer className="lg:hidden mt-6 text-center">
          <p className="font-body text-xs text-light-on-surface-variant">
            Botanical Skincare · Pure &amp; Effective
          </p>
        </footer>
      </main>
    </div>
  );
}
