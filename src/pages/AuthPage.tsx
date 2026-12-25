import { useEffect, useState } from 'react';
import { PublicLayout } from '../components/Layout.tsx';
import { useApp } from '../context/AppContext.tsx';
import { Logo } from '../components/Logo.tsx';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { signIn, firebaseUser, navigate, authReady } = useApp();
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && firebaseUser) {
      navigate('/dashboard', { replace: true });
    }
  }, [authReady, firebaseUser, navigate]);

  const handleGoogle = async () => {
    if (mode === 'signup' && !accepted) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await signIn();
      navigate('/dashboard', { replace: true });
    } catch {
      setError('Google Sign-In could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-16 lg:py-24">
        <div className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151520] p-7 sm:p-8 shadow-xl">
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="mt-6 text-center font-display text-2xl font-bold tracking-tight">
            {mode === 'signup' ? 'Create your free account' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {mode === 'signup'
              ? 'New accounts start on the Free plan with 5 monthly content packages.'
              : 'Sign in to access your scripts, scenes, brand voices, and credits.'}
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#DC2626] dark:text-[#F87171]">
              {error}
            </div>
          )}

          {mode === 'signup' && (
            <label className="mt-6 flex items-start gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA] cursor-pointer">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 rounded border-black/20 dark:border-white/20 accent-[#8B5CF6]"
              />
              <span>
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() => navigate('/terms')}
                  className="underline text-[#111118] dark:text-white cursor-pointer"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="underline text-[#111118] dark:text-white cursor-pointer"
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="mt-6 w-full inline-flex items-center justify-center gap-3 rounded-2xl border border-black/15 dark:border-white/15 bg-[#111118] dark:bg-white text-white dark:text-[#111118] px-5 py-3 text-sm font-semibold hover:opacity-92 transition-opacity disabled:opacity-60 cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <p className="mt-5 text-center text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
            Google Sign-In is securely enabled via Firebase Authentication. Passwords are never stored by ncreate.
          </p>

          <div className="mt-6 pt-5 border-t border-black/8 dark:border-white/8 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="font-medium text-[#8B5CF6] hover:underline cursor-pointer"
                >
                  Log in
                </button>
              </>
            ) : (
              <>
                New to ncreate?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="font-medium text-[#8B5CF6] hover:underline cursor-pointer"
                >
                  Start free
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
